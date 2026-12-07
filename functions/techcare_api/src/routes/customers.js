'use strict';

const express = require('express');
const crypto = require('crypto');
const { ROLES, ALL_ROLES, INTERNAL_ROLES, normalizeRoleKey } = require('../config/constants');
const { requireAuth, requireRoles, assertOrgAccess, sanitizeUser } = require('../middleware/auth');
const { hashPassword } = require('../utils/cryptoAuth');
const { syncCrmOrganization } = require('../adapters/zohoAdapters');
const { recordAudit } = require('../services/auditService');

function createCustomersRouter(repo) {
  const router = express.Router();

  router.get('/users', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const { roleKey, organizationId } = req.query;
    let users = repo.getCollection('users');
    if (roleKey) users = users.filter((u) => u.roleKey === roleKey);
    if (organizationId) users = users.filter((u) => u.organizationId === organizationId);
    res.json({ success: true, data: users.map(sanitizeUser), meta: { total: users.length, correlationId: req.correlationId } });
  });

  router.post('/users', requireAuth, requireRoles(ROLES.SUPER_ADMIN), (req, res) => {
    const { fullName, email, roleKey: rawRoleKey, organizationId, departmentId, password } = req.body || {};
    const roleKey = normalizeRoleKey(rawRoleKey);
    if (!fullName || !email || !roleKey) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'fullName, email, and valid roleKey are required.' }
      });
    }
    if (!ALL_ROLES.includes(roleKey)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid roleKey specified.' }
      });
    }
    if (repo.findUserByEmail(email)) {
      return res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE_EMAIL', message: 'User email already exists.' }
      });
    }
    const initialPassword = password ? String(password) : `Tc360@${crypto.randomBytes(6).toString('hex')}`;
    const newUser = {
      id: `usr-${Date.now()}`,
      catalystZuid: `ZUID-${Math.floor(40000 + Math.random() * 50000)}`,
      email: String(email).trim(),
      passwordHash: hashPassword(initialPassword),
      authProvider: 'local',
      fullName: String(fullName).trim(),
      roleKey,
      organizationId: organizationId || 'org-1',
      departmentId: roleKey === ROLES.CUSTOMER || roleKey === ROLES.MANAGEMENT ? null : departmentId || 'dept-1',
      crmContactId: null,
      deskContactId: null,
      isPrimaryContact: roleKey === ROLES.CUSTOMER,
      status: 'Active',
      lastLoginAt: null
    };
    repo.getCollection('users').push(newUser);

    if (roleKey === ROLES.TECHNICAL_ENGINEER || roleKey === ROLES.SUPPORT_AGENT) {
      repo.getCollection('technicians').push({
        id: `tech-${Date.now()}`,
        userId: newUser.id,
        departmentId: newUser.departmentId || 'dept-1',
        availability: 'Online',
        maxCapacity: 10,
        activeTicketCount: 0,
        completedCount: 0,
        avgResolutionMins: 0,
        avgFrtMins: 0,
        fcrPercent: 100,
        slaCompliancePercent: 100,
        reopenPercent: 0,
        avgCsat: 5.0,
        region: 'APAC',
        shiftStartUtc: '03:30',
        shiftEndUtc: '12:30',
        skills: [{ name: roleKey === ROLES.TECHNICAL_ENGINEER ? 'Application' : 'Customer Onboarding', proficiency: 4 }]
      });
    }

    repo.persist({
      table: 'app_users',
      uniqueKey: newUser.email,
      row: {
        catalystZuid: newUser.catalystZuid,
        email: newUser.email,
        fullName: newUser.fullName,
        roleKey: newUser.roleKey,
        organizationId: newUser.organizationId,
        departmentId: newUser.departmentId || '',
        status: newUser.status
      }
    });
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'USER_PROVISIONED',
      entityType: 'USER',
      entityId: newUser.id,
      details: `Provisioned ${newUser.fullName} (${roleKey})`
    });
    return res.status(201).json({ success: true, data: sanitizeUser(newUser), meta: { correlationId: req.correlationId } });
  });

  router.patch('/users/:userId', requireAuth, requireRoles(ROLES.SUPER_ADMIN), (req, res) => {
    const user = repo.findUserById(req.params.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'User not found.' }
      });
    }
    const { roleKey: rawRoleKey, status, departmentId } = req.body || {};
    if (rawRoleKey) {
      const normalized = normalizeRoleKey(rawRoleKey);
      if (!normalized || !ALL_ROLES.includes(normalized)) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid roleKey specified.' }
        });
      }
      user.roleKey = normalized;
    }
    if (status) user.status = status;
    if (departmentId !== undefined) user.departmentId = departmentId;
    repo.persist({
      table: 'app_users',
      uniqueKey: user.email,
      row: {
        catalystZuid: user.catalystZuid,
        email: user.email,
        fullName: user.fullName,
        roleKey: user.roleKey,
        organizationId: user.organizationId,
        departmentId: user.departmentId || '',
        status: user.status
      }
    });
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'USER_UPDATED',
      entityType: 'USER',
      entityId: user.id,
      details: `Updated user ${user.email}: role=${user.roleKey}, status=${user.status}`
    });
    return res.json({ success: true, data: sanitizeUser(user), meta: { correlationId: req.correlationId } });
  });

  router.get('/organizations', requireAuth, (req, res) => {
    let orgs = repo.getCollection('organizations');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      orgs = orgs.filter((o) => o.id === req.authUser.organizationId);
    }
    const tickets = repo.getCollection('tickets');
    const enriched = orgs.map((org) => {
      const orgTickets = tickets.filter((t) => t.organizationId === org.id);
      const openCount = orgTickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed').length;
      return { ...org, totalTickets: orgTickets.length, openTickets: openCount };
    });
    res.json({ success: true, data: enriched, meta: { total: enriched.length, correlationId: req.correlationId } });
  });

  router.post('/organizations', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER), (req, res) => {
    const { name, domain, tier = 'Standard', timezone = 'Asia/Kolkata' } = req.body || {};
    if (!name || !domain) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'name and domain are required.' }
      });
    }
    const orgs = repo.getCollection('organizations');
    const newOrg = {
      id: `org-${Date.now()}`,
      orgCode: `ORG-${String(orgs.length + 1).padStart(3, '0')}`,
      name,
      domain,
      tier,
      status: 'Active',
      timezone,
      crmAccountId: `CRM-ACC-${Math.floor(7000 + Math.random() * 2999)}`,
      healthScore: 95,
      createdAt: new Date().toISOString()
    };
    orgs.push(newOrg);
    repo.persist({
      table: 'organizations',
      uniqueKey: newOrg.orgCode,
      row: newOrg
    });
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'ORGANIZATION_CREATED',
      entityType: 'ORGANIZATION',
      entityId: newOrg.id,
      details: `Registered organization ${name} (${tier})`
    });
    return res.status(201).json({ success: true, data: newOrg, meta: { correlationId: req.correlationId } });
  });

  router.get('/customers/:orgId/360', requireAuth, (req, res) => {
    const org = repo.findOrganizationById(req.params.orgId);
    if (!org) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Organization not found.' }
      });
    }
    assertOrgAccess(req, org.id);

    const contacts = repo.getCollection('users').filter((u) => u.organizationId === org.id).map(sanitizeUser);
    const tickets = repo.getCollection('tickets').filter((t) => t.organizationId === org.id);
    const feedback = repo.getCollection('feedback').filter((f) => f.organizationId === org.id);
    const environments = repo.getCollection('customerEnvironments').filter((e) => e.organizationId === org.id);
    const assets = repo.getCollection('assets').filter((a) => a.organizationId === org.id);
    const avgCsat =
      feedback.length > 0
        ? Number((feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(2))
        : null;

    return res.json({
      success: true,
      data: {
        organization: org,
        contacts,
        ticketSummary: {
          total: tickets.length,
          unresolved: tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed').length,
          escalated: tickets.filter((t) => t.status === 'Escalated').length,
          breached: tickets.filter((t) => t.breached).length
        },
        recentTickets: tickets.slice(0, 10),
        avgCsat,
        feedback,
        environments,
        assets
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post(
    '/customers/:orgId/sync-crm',
    requireAuth,
    requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.CUSTOMER_SUCCESS_EXEC),
    async (req, res, next) => {
      try {
        const org = repo.findOrganizationById(req.params.orgId);
        if (!org) {
          return res.status(404).json({
            success: false,
            error: { code: 'RESOURCE_NOT_FOUND', message: 'Organization not found.' }
          });
        }
        const simulateFailure = Boolean(req.body && req.body.simulateFailure);
        const result = await syncCrmOrganization(repo, org, req.correlationId, simulateFailure);
        if (result.synced) {
          org.crmAccountId = result.crmAccountId;
          repo.persist({
            table: 'organizations',
            uniqueKey: org.orgCode,
            row: org
          });
        }
        return res.json({ success: true, data: result, meta: { correlationId: req.correlationId } });
      } catch (err) {
        return next(err);
      }
    }
  );

  router.get('/departments', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('departments'), meta: { correlationId: req.correlationId } });
  });

  return router;
}

module.exports = { createCustomersRouter };
