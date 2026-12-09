'use strict';

const express = require('express');
const { ROLES, INTERNAL_ROLES } = require('../config/constants');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { suggestKnowledgeAndKedb, findSimilarTickets } = require('../services/intelligenceService');
const { recordAudit } = require('../services/auditService');

function createEnterpriseRouter(repo) {
  const router = express.Router();

  // --- Public Marketing Endpoints (No Auth Required) ---
  router.get('/public/status', (_req, res) => {
    const services = repo.getCollection('serviceHealth').map((s) => ({
      id: s.id,
      serviceName: s.serviceName,
      status: s.status,
      lastCheckedAt: s.lastCheckedAt
    }));
    res.json({ success: true, data: { services } });
  });

  router.get('/public/plans', (_req, res) => {
    const plans = repo
      .getCollection('subscriptionPlans')
      .filter((p) => p.isActive !== false && p.isVisible !== false)
      .map((p) => ({
        id: p.id,
        planCode: p.planCode,
        name: p.name,
        description: p.description,
        monthlyPricePaise: p.monthlyPricePaise,
        annualPricePaise: p.annualPricePaise,
        currency: p.currency || 'INR',
        userLimit: p.userLimit,
        agentLimit: p.agentLimit,
        ticketQuotaMonthly: p.ticketQuotaMonthly,
        storageQuotaMb: p.storageQuotaMb,
        apiQuotaDaily: p.apiQuotaDaily,
        trialDays: p.trialDays,
        includedFeatures: p.includedFeatures || [],
        isPopular: Boolean(p.isPopular)
      }));
    const activeGst = (repo.getCollection('gstConfigs') || []).find((g) => g.isActive) || null;
    res.json({
      success: true,
      data: {
        currency: 'INR',
        plans,
        gstConfig: activeGst
          ? { taxName: activeGst.taxName, ratePercent: activeGst.ratePercent, homeState: activeGst.homeState }
          : null
      }
    });
  });

  router.post('/public/contact', (req, res) => {
    const { fullName, email, company = '', phone = '', topic = 'General Enquiry', message = '' } = req.body || {};
    if (!fullName || !email || !message) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Full name, email, and message are required.' }
      });
    }
    const enquiry = {
      id: `enq-${Date.now()}`,
      fullName: String(fullName).trim(),
      email: String(email).trim(),
      company: String(company).trim() || 'Not specified',
      phone: String(phone).trim(),
      topic,
      notes: String(message).trim(),
      requestType: 'CONTACT',
      createdAt: new Date().toISOString()
    };
    repo.getCollection('demoRequests').unshift(enquiry);
    repo.persist();
    return res.status(201).json({
      success: true,
      data: { submitted: true, referenceId: enquiry.id }
    });
  });

  router.post('/public/demo-request', (req, res) => {
    const { fullName, email, company, teamSize = '10-50', notes = '', requestType = 'DEMO' } = req.body || {};
    if (!fullName || !email) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'fullName and email are required.' }
      });
    }
    const lead = {
      id: `lead-${Date.now()}`,
      fullName,
      email,
      company: company || 'Not specified',
      teamSize,
      notes,
      requestType,
      createdAt: new Date().toISOString()
    };
    repo.getCollection('demoRequests').unshift(lead);
    repo.persist();
    return res.status(201).json({
      success: true,
      data: { submitted: true, referenceId: lead.id }
    });
  });

  // --- Module 19: IT Service Catalogue & Request Fulfilment ---
  router.get('/service-catalogue', requireAuth, (req, res) => {
    const items = repo.getCollection('serviceCatalogItems');
    let requests = repo.getCollection('serviceRequests');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      requests = requests.filter((r) => r.organizationId === req.authUser.organizationId);
    }
    res.json({ success: true, data: { items, requests }, meta: { correlationId: req.correlationId } });
  });

  router.post('/service-catalogue/requests', requireAuth, (req, res) => {
    const { catalogItemId, justification } = req.body || {};
    const item = repo.getCollection('serviceCatalogItems').find((i) => i.id === catalogItemId);
    if (!item || !justification) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Valid catalogItemId and justification are required.' }
      });
    }
    const requests = repo.getCollection('serviceRequests');
    const sr = {
      id: `sr-${Date.now()}`,
      requestNumber: `SR-2026-${String(20 + requests.length).padStart(3, '0')}`,
      catalogItemId: item.id,
      title: item.title,
      service: item.service,
      requesterUserId: req.authUser.id,
      organizationId: req.authUser.organizationId,
      justification,
      status: item.approvalRequired ? 'Pending Approval' : 'Fulfilled',
      approvedBy: item.approvalRequired ? null : 'Auto-Fulfilled',
      createdAt: new Date().toISOString()
    };
    requests.unshift(sr);
    repo.persist({ table: 'service_requests', uniqueKey: sr.requestNumber, row: sr });
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'SERVICE_REQUEST_CREATED',
      entityType: 'SERVICE_REQUEST',
      entityId: sr.requestNumber,
      details: `${item.title} (${item.service})`
    });
    return res.status(201).json({ success: true, data: sr, meta: { correlationId: req.correlationId } });
  });

  router.patch(
    '/service-catalogue/requests/:id/decision',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER),
    (req, res) => {
      const sr = repo.getCollection('serviceRequests').find((r) => r.id === req.params.id);
      if (!sr) {
        return res.status(404).json({
          success: false,
          error: { code: 'RESOURCE_NOT_FOUND', message: 'Service request not found.' }
        });
      }
      const decision = req.body?.decision === 'Rejected' ? 'Rejected' : 'Approved';
      sr.status = decision === 'Approved' ? 'Fulfilled' : 'Rejected';
      sr.approvedBy = req.authUser.fullName;
      repo.persist({ table: 'service_requests', uniqueKey: sr.requestNumber, row: sr });
      return res.json({ success: true, data: sr, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Modules 21 & 22: Infrastructure Monitoring & Alert Correlation ---
  router.get('/monitoring/overview', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const hosts = repo.getCollection('infraMetrics');
    const alerts = repo.getCollection('correlatedAlerts');
    const suppressedTotal = alerts.reduce((s, a) => s + (a.suppressedCount || 0), 0);
    res.json({
      success: true,
      data: { hosts, alerts, suppressedTotal },
      meta: { correlationId: req.correlationId }
    });
  });

  router.patch(
    '/monitoring/hosts/:id/maintenance',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const host = repo.getCollection('infraMetrics').find((h) => h.id === req.params.id);
      if (!host) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Host not found.' } });
      }
      host.maintenanceMode = !host.maintenanceMode;
      repo.persist();
      return res.json({ success: true, data: host, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/monitoring/alerts/:id/acknowledge',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const alert = repo.getCollection('correlatedAlerts').find((a) => a.id === req.params.id);
      if (!alert) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Alert group not found.' } });
      }
      alert.status = 'Acknowledged';
      repo.persist();
      return res.json({ success: true, data: alert, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/monitoring/alerts/:id/convert-incident',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const alert = repo.getCollection('correlatedAlerts').find((a) => a.id === req.params.id);
      if (!alert) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Alert group not found.' } });
      }
      const ids = repo.nextIncidentCode();
      const incident = {
        id: ids.id,
        incidentCode: ids.incidentCode,
        title: alert.title,
        description: `Correlated from ${alert.groupCode} on ${alert.host}. Root cause candidate: ${alert.rootCauseCandidate}`,
        severity: alert.severity === 'Critical' ? 'SEV1' : 'SEV2',
        isMajor: true,
        status: 'Investigating',
        affectedService: alert.host,
        organizationId: null,
        ownerUserId: req.authUser.id,
        problemId: null,
        linkedTicketIds: [],
        warRoomUpdates: [
          {
            id: `wr-${Date.now()}`,
            author: req.authUser.fullName,
            message: `Converted correlated alert ${alert.groupCode} (${alert.suppressedCount} grouped alerts) into Incident.`,
            timestamp: new Date().toISOString()
          }
        ],
        createdAt: new Date().toISOString()
      };
      repo.getCollection('incidents').unshift(incident);
      alert.linkedIncidentId = incident.id;
      alert.status = 'Converted to Incident';
      repo.persist({ table: 'incidents', uniqueKey: incident.incidentCode, row: incident });
      return res.status(201).json({ success: true, data: { alert, incident }, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Modules 26 & 31: Security Operations & Compliance ---
  router.get('/security-ops/overview', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.MANAGEMENT), (req, res) => {
    res.json({
      success: true,
      data: {
        securityEvents: repo.getCollection('securityEvents'),
        complianceControls: repo.getCollection('complianceControls')
      },
      meta: { correlationId: req.correlationId }
    });
  });

  // --- Module 27: Business Continuity & Disaster Recovery ---
  router.get('/bcdr/plans', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('bcdrPlans'), meta: { correlationId: req.correlationId } });
  });

  router.post(
    '/bcdr/plans/:id/drill',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const plan = repo.getCollection('bcdrPlans').find((p) => p.id === req.params.id);
      if (!plan) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'DR plan not found.' } });
      }
      plan.lastBackupStatus = 'Drill Verified';
      plan.nextDrillDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      repo.persist({ table: 'bcdr_plans', uniqueKey: plan.planCode, row: plan });
      return res.json({ success: true, data: plan, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Module 28: DevOps & Software Release Support ---
  router.get('/devops-releases', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('devopsReleases'), meta: { correlationId: req.correlationId } });
  });

  router.post(
    '/devops-releases/:id/rollback',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.TECHNICAL_ENGINEER),
    (req, res) => {
      const rel = repo.getCollection('devopsReleases').find((r) => r.id === req.params.id);
      if (!rel) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Release not found.' } });
      }
      rel.status = 'Rolled Back';
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'RELEASE_ROLLBACK',
        entityType: 'RELEASE',
        entityId: rel.version,
        details: `Initiated rollback of ${rel.service} ${rel.version}`
      });
      return res.json({ success: true, data: rel, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Module 29: Vendor & Third-Party Service Management ---
  router.get('/vendors', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('vendors'), meta: { correlationId: req.correlationId } });
  });

  router.post('/vendors', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const { name, serviceProvided, slaTargetPercent = 99.5, contractExpiry = '2027-12-31' } = req.body || {};
    if (!name || !serviceProvided) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'name and serviceProvided required.' } });
    }
    const vendor = {
      id: `vnd-${Date.now()}`,
      name,
      serviceProvided,
      slaTargetPercent: Number(slaTargetPercent),
      currentUptimePercent: 99.9,
      contractExpiry,
      status: 'Healthy'
    };
    repo.getCollection('vendors').unshift(vendor);
    repo.persist({ table: 'vendors', uniqueKey: vendor.id, row: vendor });
    return res.status(201).json({ success: true, data: vendor, meta: { correlationId: req.correlationId } });
  });

  // --- Module 30: Workflow & Business Process Automation ---
  router.get('/workflows', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('automationRules'), meta: { correlationId: req.correlationId } });
  });

  router.post('/workflows', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const { name, triggerEvent, conditionSummary, actionSummary } = req.body || {};
    if (!name || !triggerEvent || !actionSummary) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'name, triggerEvent, and actionSummary are required.' } });
    }
    const wf = {
      id: `wf-${Date.now()}`,
      name,
      triggerEvent,
      conditionSummary: conditionSummary || 'Always',
      actionSummary,
      isActive: true,
      executionCount: 0
    };
    repo.getCollection('automationRules').unshift(wf);
    repo.persist({ table: 'automation_rules', uniqueKey: wf.id, row: wf });
    return res.status(201).json({ success: true, data: wf, meta: { correlationId: req.correlationId } });
  });

  router.patch('/workflows/:id/toggle', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const wf = repo.getCollection('automationRules').find((w) => w.id === req.params.id);
    if (!wf) {
      return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Workflow not found.' } });
    }
    wf.isActive = !wf.isActive;
    repo.persist({ table: 'automation_rules', uniqueKey: wf.id, row: wf });
    return res.json({ success: true, data: wf, meta: { correlationId: req.correlationId } });
  });

  // --- Modules 24 & 25: Multi-Tenant Subscriptions & Entitlements ---
  router.get('/tenants/subscriptions', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.MANAGEMENT, ROLES.FINANCE_EXEC), (req, res) => {
    const orgs = repo.getCollection('organizations').filter((o) => o.id !== 'org-1');
    const subs = repo.getCollection('subscriptionMappings') || [];
    const plans = repo.getCollection('subscriptionPlans') || [];
    const counters = repo.getCollection('usageCounters') || [];
    const data = orgs.map((org) => {
      const sub = subs.find((s) => s.organizationId === org.id);
      const plan = plans.find((p) => p.planCode === (sub ? sub.planCode : 'STARTER_FREE'));
      const usage = counters.find((u) => u.organizationId === org.id);
      const seatsLimit = plan ? plan.userLimit : 5;
      const seatsUsed = usage ? usage.activeUsers : 1;
      const ticketLimit = plan ? plan.ticketQuotaMonthly : 100;
      const ticketsUsed = usage ? usage.ticketsCreated : 0;
      return {
        organizationId: org.id,
        name: org.name,
        tier: org.tier,
        status: org.status,
        plan: sub ? sub.planName : 'Starter',
        billingCycle: sub ? sub.billingCycle : 'monthly',
        totalPaise: sub ? sub.totalPaise : 0,
        seatsUsed,
        seatsLimit,
        monthlyUsagePercent: ticketLimit > 0 ? Math.min(100, Math.round((ticketsUsed / ticketLimit) * 100)) : 0,
        billingStatus: sub ? sub.status : 'Active'
      };
    });
    res.json({ success: true, data, meta: { correlationId: req.correlationId } });
  });

  // --- Module 32: Advanced AI Support Copilot ---
  router.post('/ai/copilot', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const { query = '' } = req.body || {};
    if (!String(query).trim()) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Query is required.' } });
    }
    const knowledge = suggestKnowledgeAndKedb(repo, query);
    const similarTickets = findSimilarTickets(repo, query, query);
    const lower = String(query).toLowerCase();

    let explanation = 'Advisory analysis generated from query patterns and TechCare 360 operational history.';
    let checklist = [
      'Verify recent configuration or deployment changes on affected service.',
      'Inspect Catalyst API & Zoho integration_logs for 4xx/5xx correlation IDs.',
      'Compare customer environment details against Known Error Database.'
    ];

    if (lower.includes('500') || lower.includes('internal server')) {
      explanation = 'HTTP 500 indicates an unhandled server-side exception, dependency timeout, or database query lock contention.';
      checklist = [
        'Inspect server/function logs using the request X-Correlation-Id.',
        'Verify downstream Zoho Desk/CRM OAuth token validity and rate limits.',
        'Check Catalyst Data Store / worker CPU & query execution latency.'
      ];
    } else if (lower.includes('401') || lower.includes('saml') || lower.includes('sso')) {
      explanation = 'HTTP 401 / SAML loop typically stems from assertion clock skew, expired IdP certificates, or mismatched ACS URLs.';
      checklist = [
        'Verify NTP/chrony synchronization across authentication edge nodes.',
        'Inspect SAML assertion NotBefore / NotOnOrAfter UTC window.',
        'Review KEDB-001 workaround for temporary skew tolerance.'
      ];
    } else if (lower.includes('504') || lower.includes('timeout') || lower.includes('vpn')) {
      explanation = 'Timeout / tunnel drops commonly arise from batch payload contention or WAN DPD/MTU mismatch.';
      checklist = [
        'Check DPD keepalive interval and WAN TCP MSS clamping (1360).',
        'Verify batch sizes <= 250 items for webhook callbacks.',
        'Check Monitoring telemetry for host latency/packet loss spikes.'
      ];
    }

    return res.json({
      success: true,
      data: {
        advisoryDisclaimer:
          'Rule-based diagnostic triage output — suggestions must be verified against live logs and endpoint checks before confirming root cause.',
        explanation,
        investigationChecklist: checklist,
        recommendedKbArticles: knowledge.recommendedKbArticles,
        matchedKnownErrors: knowledge.matchedKnownErrors,
        similarTickets,
        draftSummary: `Verified Findings Pending Engineer Check:\n- Query: ${query}\n- Matched KEDB: ${
          knowledge.matchedKnownErrors[0]?.errorCode || 'None'
        }\n- Next Steps: ${checklist[0]}`
      },
      meta: { correlationId: req.correlationId }
    });
  });

  return router;
}

module.exports = { createEnterpriseRouter };
