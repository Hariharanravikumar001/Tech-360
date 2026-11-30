'use strict';

const express = require('express');
const { ROLES, INTERNAL_ROLES } = require('../config/constants');
const { requireAuth, requireRoles, assertOrgAccess } = require('../middleware/auth');
const { evaluateTicketSlaStatus, runSlaSweep } = require('../services/slaEngine');
const { rankTechniciansForTicket } = require('../services/assignmentEngine');
const { suggestKnowledgeAndKedb } = require('../services/intelligenceService');
const { createAssistSession } = require('../adapters/zohoAdapters');
const auditService = require('../services/auditService');

function createOperationsRouter(repo) {
  const router = express.Router();

  // --- SLA Management ---
  router.get('/sla/policies', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('slaPolicies'), meta: { correlationId: req.correlationId } });
  });

  router.post('/sla/policies', requireAuth, requireRoles(ROLES.SUPER_ADMIN), (req, res) => {
    const { policyName, organizationId = null, priority, firstResponseMins, resolutionMins, is24x7 = false } = req.body || {};
    if (!policyName || !priority || !firstResponseMins || !resolutionMins) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'policyName, priority, firstResponseMins, and resolutionMins are required.' }
      });
    }
    const policy = {
      id: `sla-pol-${Date.now()}`,
      policyName,
      organizationId,
      priority,
      firstResponseMins: Number(firstResponseMins),
      resolutionMins: Number(resolutionMins),
      businessHours: { timezone: 'Asia/Kolkata', startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: Boolean(is24x7) },
      holidays: ['2026-01-26', '2026-08-15', '2026-10-02'],
      isActive: true
    };
    repo.getCollection('slaPolicies').unshift(policy);
    auditService.recordAudit(repo, {
      actorUser: req.authUser,
      action: 'SLA_POLICY_CREATED',
      entityType: 'SLA_POLICY',
      entityId: policy.id,
      details: `${policyName} (${priority}: FRT ${firstResponseMins}m / Res ${resolutionMins}m)`
    });
    return res.status(201).json({ success: true, data: policy, meta: { correlationId: req.correlationId } });
  });

  router.patch('/sla/policies/:policyId', requireAuth, requireRoles(ROLES.SUPER_ADMIN), (req, res) => {
    const policy = repo.getCollection('slaPolicies').find((p) => p.id === req.params.policyId);
    if (!policy) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'SLA policy not found.' }
      });
    }
    const { isActive, firstResponseMins, resolutionMins } = req.body || {};
    if (typeof isActive === 'boolean') policy.isActive = isActive;
    if (firstResponseMins) policy.firstResponseMins = Number(firstResponseMins);
    if (resolutionMins) policy.resolutionMins = Number(resolutionMins);
    repo.persist();
    return res.json({ success: true, data: policy, meta: { correlationId: req.correlationId } });
  });

  router.get('/sla/dashboard', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const tickets = repo.getCollection('tickets');
    const tracked = tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      subject: t.subject,
      priority: t.priority,
      status: t.status,
      organizationId: t.organizationId,
      assignedUserId: t.assignedUserId,
      responseDueAt: t.responseDueAt,
      resolutionDueAt: t.resolutionDueAt,
      breached: t.breached,
      sla: evaluateTicketSlaStatus(t)
    }));
    const breachedCount = tracked.filter((t) => t.sla.state === 'BREACHED').length;
    const atRiskCount = tracked.filter((t) => t.sla.state === 'CRITICAL_85' || t.sla.state === 'WARNING_70').length;
    const complianceRate =
      tracked.length > 0 ? Math.round(((tracked.length - breachedCount) / tracked.length) * 100) : 100;

    res.json({
      success: true,
      data: {
        summary: { totalTracked: tracked.length, breachedCount, atRiskCount, complianceRate },
        items: tracked
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/sla/sweep', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const triggered = runSlaSweep(repo, auditService);
    res.json({ success: true, data: { triggeredEvents: triggered }, meta: { correlationId: req.correlationId } });
  });

  // --- Escalations ---
  router.get('/escalations', requireAuth, (req, res) => {
    let items = repo.getCollection('escalations');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      items = items.filter((e) => e.organizationId === req.authUser.organizationId);
    }
    res.json({ success: true, data: items, meta: { total: items.length, correlationId: req.correlationId } });
  });

  router.patch('/escalations/:escalationId/decision', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const esc = repo.getCollection('escalations').find((e) => e.id === req.params.escalationId);
    if (!esc) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Escalation not found.' }
      });
    }
    const { decision } = req.body || {};
    if (!['Approved', 'Rejected', 'Resolved'].includes(decision)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'decision must be Approved, Rejected, or Resolved.' }
      });
    }
    esc.status = decision;
    esc.approvedByUserId = req.authUser.id;
    auditService.recordAudit(repo, {
      actorUser: req.authUser,
      action: `ESCALATION_${decision.toUpperCase()}`,
      entityType: 'ESCALATION',
      entityId: esc.id,
      details: `${decision} escalation for ${esc.ticketNumber}`
    });
    return res.json({ success: true, data: esc, meta: { correlationId: req.correlationId } });
  });

  // --- Technicians & Auto-Assignment ---
  router.get('/technicians/workload', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const users = repo.getCollection('users');
    const departments = repo.getCollection('departments');
    const data = repo.getCollection('technicians').map((tech) => {
      const user = users.find((u) => u.id === tech.userId);
      const dept = departments.find((d) => d.id === tech.departmentId);
      const utilizationPercent = tech.maxCapacity > 0 ? Math.round((tech.activeTicketCount / tech.maxCapacity) * 100) : 0;
      return {
        ...tech,
        fullName: user ? user.fullName : tech.userId,
        email: user ? user.email : '',
        departmentName: dept ? dept.name : 'General',
        utilizationPercent
      };
    });
    res.json({ success: true, data, meta: { correlationId: req.correlationId } });
  });

  router.post('/technicians/recommend', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const ranked = rankTechniciansForTicket(repo, req.body || {});
    res.json({ success: true, data: ranked, meta: { correlationId: req.correlationId } });
  });

  router.patch('/technicians/:techId/availability', requireAuth, (req, res) => {
    const tech = repo.getCollection('technicians').find((t) => t.id === req.params.techId || t.userId === req.params.techId);
    if (!tech) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Technician profile not found.' }
      });
    }
    const isAdminOrMgr = [ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER].includes(req.authUser.roleKey);
    if (!isAdminOrMgr && tech.userId !== req.authUser.id) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN_ROLE', message: 'You can only update your own availability.' }
      });
    }
    const { availability } = req.body || {};
    if (!['Online', 'Busy', 'Offline', 'On Leave'].includes(availability)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid availability value.' }
      });
    }
    tech.availability = availability;
    repo.persist();
    return res.json({ success: true, data: tech, meta: { correlationId: req.correlationId } });
  });

  // --- Knowledge Base & Deflection ---
  router.get('/knowledge/suggest', requireAuth, (req, res) => {
    const { q = '', category = '' } = req.query;
    const result = suggestKnowledgeAndKedb(repo, String(q), String(category));
    res.json({ success: true, data: result, meta: { correlationId: req.correlationId } });
  });

  router.get('/knowledge/articles', requireAuth, (req, res) => {
    let articles = repo.getCollection('knowledgeArticles');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      articles = articles.filter((a) => a.visibility === 'Public' && a.approvalStatus === 'Published');
    }
    const q = String(req.query.q || '').toLowerCase();
    if (q) {
      articles = articles.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.tags.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
      );
    }
    res.json({ success: true, data: articles, meta: { total: articles.length, correlationId: req.correlationId } });
  });

  router.post(
    '/knowledge/articles',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.SUPPORT_AGENT, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { title, category = 'General', tags = '', summary = '', contentMarkdown, visibility = 'Public' } = req.body || {};
      if (!title || !contentMarkdown) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'title and contentMarkdown are required.' }
        });
      }
      const articles = repo.getCollection('knowledgeArticles');
      const article = {
        id: `kb-${Date.now()}`,
        articleCode: `KB-${110 + articles.length}`,
        title,
        category,
        tags,
        summary: summary || contentMarkdown.slice(0, 120),
        contentMarkdown,
        visibility,
        approvalStatus: req.authUser.roleKey === ROLES.SUPPORT_MANAGER || req.authUser.roleKey === ROLES.SUPER_ADMIN ? 'Published' : 'Pending Approval',
        version: 1,
        helpfulYes: 0,
        helpfulNo: 0,
        authorUserId: req.authUser.id,
        updatedAt: new Date().toISOString()
      };
      articles.unshift(article);
      repo.persist();
      return res.status(201).json({ success: true, data: article, meta: { correlationId: req.correlationId } });
    }
  );

  router.post('/knowledge/articles/:articleId/vote', requireAuth, (req, res) => {
    const article = repo.getCollection('knowledgeArticles').find((a) => a.id === req.params.articleId);
    if (!article) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Article not found.' }
      });
    }
    const { helpful } = req.body || {};
    if (helpful) article.helpfulYes += 1;
    else article.helpfulNo += 1;
    repo.persist();
    return res.json({ success: true, data: article, meta: { correlationId: req.correlationId } });
  });

  router.patch(
    '/knowledge/articles/:articleId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const article = repo.getCollection('knowledgeArticles').find((a) => a.id === req.params.articleId);
      if (!article) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Article not found.' }
        });
      }
      const { approvalStatus, title, contentMarkdown } = req.body || {};
      if (approvalStatus) article.approvalStatus = approvalStatus;
      if (title) article.title = title;
      if (contentMarkdown) {
        article.contentMarkdown = contentMarkdown;
        article.version += 1;
      }
      article.updatedAt = new Date().toISOString();
      repo.persist();
      return res.json({ success: true, data: article, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Remote Support (Zoho Assist with Customer Consent) ---
  router.get('/remote-support/sessions', requireAuth, (req, res) => {
    let sessions = repo.getCollection('remoteSessions');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      sessions = sessions.filter((s) => s.organizationId === req.authUser.organizationId);
    }
    res.json({ success: true, data: sessions, meta: { correlationId: req.correlationId } });
  });

  router.post(
    '/remote-support/sessions',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.SUPPORT_AGENT, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { ticketId } = req.body || {};
      const ticket = repo.findTicketByIdOrNumber(ticketId);
      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Ticket not found.' }
        });
      }
      const customerUser = repo.findUserById(ticket.requesterUserId);
      const session = createAssistSession(repo, { ticket, technicianUser: req.authUser, customerUser });
      repo.getCollection('remoteSessions').unshift(session);
      auditService.notifyUser(repo, {
        userId: ticket.requesterUserId,
        eventType: 'REMOTE_CONSENT_REQUIRED',
        title: `Remote Support Consent Needed (${ticket.ticketNumber})`,
        message: `${req.authUser.fullName} invited you to a Zoho Assist session (${session.assistSessionId}). Confirm consent before joining.`,
        referenceId: session.id
      });
      auditService.recordAudit(repo, {
        actorUser: req.authUser,
        action: 'REMOTE_SESSION_INITIATED',
        entityType: 'REMOTE_SESSION',
        entityId: session.assistSessionId,
        details: `Initiated Zoho Assist session for ${ticket.ticketNumber} (awaiting customer consent)`
      });
      return res.status(201).json({ success: true, data: session, meta: { correlationId: req.correlationId } });
    }
  );

  router.post('/remote-support/sessions/:sessionId/consent', requireAuth, (req, res) => {
    const session = repo.getCollection('remoteSessions').find((s) => s.id === req.params.sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Remote session not found.' }
      });
    }
    assertOrgAccess(req, session.organizationId);
    session.customerConsented = true;
    session.consentedAt = new Date().toISOString();
    session.status = 'Active (Consented)';
    repo.persist();
    auditService.recordAudit(repo, {
      actorUser: req.authUser,
      action: 'REMOTE_CONSENT_GRANTED',
      entityType: 'REMOTE_SESSION',
      entityId: session.assistSessionId,
      details: `Customer consent granted for ${session.ticketNumber}`
    });
    return res.json({ success: true, data: session, meta: { correlationId: req.correlationId } });
  });

  router.post(
    '/remote-support/sessions/:sessionId/complete',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER, ROLES.SUPPORT_AGENT),
    (req, res) => {
      const session = repo.getCollection('remoteSessions').find((s) => s.id === req.params.sessionId);
      if (!session) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Remote session not found.' }
        });
      }
      if (!session.customerConsented) {
        return res.status(409).json({
          success: false,
          error: { code: 'CONSENT_REQUIRED', message: 'Customer consent is required before completing a remote session.' }
        });
      }
      session.status = 'Completed';
      session.resolutionNotes = (req.body && req.body.resolutionNotes) || 'Remote troubleshooting completed.';
      repo.persist();
      return res.json({ success: true, data: session, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Assets, Environments, Changes & Service Health ---
  router.get('/assets', requireAuth, (req, res) => {
    let assets = repo.getCollection('assets');
    let envs = repo.getCollection('customerEnvironments');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      assets = assets.filter((a) => a.organizationId === req.authUser.organizationId);
      envs = envs.filter((e) => e.organizationId === req.authUser.organizationId);
    }
    res.json({
      success: true,
      data: { assets, environments: envs },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post(
    '/assets',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const {
        assetTag,
        organizationId,
        deviceType,
        modelName,
        serialNumber = '',
        osVersion = '',
        ownerName = '',
        warrantyExpiry = '',
        dependentServices = [],
        status = 'Operational'
      } = req.body || {};
      if (!assetTag || !organizationId || !deviceType || !modelName) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'assetTag, organizationId, deviceType, and modelName are required.' }
        });
      }
      const asset = {
        id: `ast-${Date.now()}`,
        assetTag,
        organizationId,
        deviceType,
        modelName,
        serialNumber,
        osVersion,
        ownerName,
        warrantyExpiry,
        lifecycleStage: 'In Production',
        dependentServices: Array.isArray(dependentServices)
          ? dependentServices
          : String(dependentServices || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        status
      };
      repo.getCollection('assets').unshift(asset);
      repo.persist({ table: 'assets', uniqueKey: asset.assetTag, row: asset });
      return res.status(201).json({ success: true, data: asset, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/assets/:assetId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const asset = repo.getCollection('assets').find((a) => a.id === req.params.assetId);
      if (!asset) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Asset not found.' }
        });
      }
      if (req.body && req.body.status) asset.status = req.body.status;
      repo.persist({ table: 'assets', uniqueKey: asset.assetTag, row: asset });
      return res.json({ success: true, data: asset, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/environments',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const { organizationId, envName, osVersion = '', browserVersion = '', appVersion = '', networkDetails = '', serverConfig = '' } =
        req.body || {};
      if (!organizationId || !envName) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'organizationId and envName are required.' }
        });
      }
      const env = {
        id: `env-${Date.now()}`,
        organizationId,
        envName,
        osVersion,
        browserVersion,
        appVersion,
        networkDetails,
        serverConfig,
        lastMaintenanceAt: new Date().toISOString()
      };
      repo.getCollection('customerEnvironments').unshift(env);
      repo.persist({ table: 'customer_environments', uniqueKey: env.id, row: env });
      return res.status(201).json({ success: true, data: env, meta: { correlationId: req.correlationId } });
    }
  );

  router.get('/changes', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('changeRequests'), meta: { correlationId: req.correlationId } });
  });

  router.post('/changes', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER), (req, res) => {
    const { title, changeType = 'Normal', scheduledWindow = 'Next Maintenance Window', rollbackPlan } = req.body || {};
    if (!title || !rollbackPlan) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'title and rollbackPlan are required.' }
      });
    }
    const ids = repo.nextChangeCode();
    const change = {
      id: ids.id,
      changeCode: ids.changeCode,
      title,
      changeType,
      requesterId: req.authUser.id,
      approvalStatus: 'Pending',
      scheduledWindow,
      rollbackPlan,
      createdAt: new Date().toISOString()
    };
    repo.getCollection('changeRequests').unshift(change);
    repo.persist({ table: 'change_requests', uniqueKey: change.changeCode, row: change });
    return res.status(201).json({ success: true, data: change, meta: { correlationId: req.correlationId } });
  });

  router.post('/changes/:changeId/approve', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const change = repo.getCollection('changeRequests').find((c) => c.id === req.params.changeId);
    if (!change) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Change request not found.' }
      });
    }
    change.approvalStatus = req.body?.decision === 'Rejected' ? 'Rejected' : 'Approved';
    repo.persist({ table: 'change_requests', uniqueKey: change.changeCode, row: change });
    return res.json({ success: true, data: change, meta: { correlationId: req.correlationId } });
  });

  router.get('/service-health', requireAuth, (req, res) => {
    res.json({ success: true, data: repo.getCollection('serviceHealth'), meta: { correlationId: req.correlationId } });
  });

  router.patch(
    '/service-health/:serviceId',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const svc = repo.getCollection('serviceHealth').find((s) => s.id === req.params.serviceId);
      if (!svc) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Service not found.' }
        });
      }
      if (req.body && req.body.status) svc.status = req.body.status;
      svc.lastCheckedAt = new Date().toISOString();
      repo.persist();
      return res.json({ success: true, data: svc, meta: { correlationId: req.correlationId } });
    }
  );

  return router;
}

module.exports = { createOperationsRouter };
