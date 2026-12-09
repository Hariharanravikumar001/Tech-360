'use strict';

const express = require('express');
const { ROLES, INTERNAL_ROLES } = require('../config/constants');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { evaluateTicketSlaStatus } = require('../services/slaEngine');
const { logIntegrationCall, replayIntegrationLog, testLiveZohoConnection } = require('../adapters/zohoAdapters');
const { buildIntegrationCatalog } = require('../adapters/zohoOAuthManager');
const { recordAudit } = require('../services/auditService');

function createGovernanceRouter(repo) {
  const router = express.Router();

  router.get('/analytics/performance', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const tickets = repo.getCollection('tickets');
    const feedback = repo.getCollection('feedback');
    const incidents = repo.getCollection('incidents');
    const escalations = repo.getCollection('escalations');
    const technicians = repo.getCollection('technicians');

    const total = tickets.length;
    const open = tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length;
    const pending = tickets.filter((t) => t.status === 'Waiting on Customer').length;
    const resolved = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;
    const escalated = tickets.filter((t) => t.status === 'Escalated').length;
    const critical = tickets.filter((t) => t.priority === 'Critical').length;
    const breached = tickets.filter((t) => evaluateTicketSlaStatus(t).state === 'BREACHED').length;
    const reopened = tickets.filter((t) => (t.reopenCount || 0) > 0).length;

    const avgCsat =
      feedback.length > 0
        ? Number((feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(2))
        : 4.7;

    const avgFrtMins =
      technicians.length > 0
        ? Math.round(technicians.reduce((s, t) => s + t.avgFrtMins, 0) / technicians.length)
        : 15;

    const avgMttrMins =
      technicians.length > 0
        ? Math.round(technicians.reduce((s, t) => s + t.avgResolutionMins, 0) / technicians.length)
        : 175;

    const avgFcrPercent =
      technicians.length > 0
        ? Math.round(technicians.reduce((s, t) => s + t.fcrPercent, 0) / technicians.length)
        : 82;

    const slaCompliance = total > 0 ? Math.round(((total - breached) / total) * 100) : 100;

    const activeSubs = (repo.getCollection('subscriptionMappings') || []).filter(
      (s) => s.status === 'Active' || s.status === 'Trialing'
    );
    const mrrPaise = activeSubs.reduce((sum, s) => {
      const m = s.billingCycle === 'annual' ? Math.round((s.amountPaise || 0) / 12) : Number(s.amountPaise || 0);
      return sum + m;
    }, 0);
    const approvedServicePaise = (repo.getCollection('serviceInvoices') || [])
      .filter((i) => i.status !== 'Draft' && i.status !== 'Voided')
      .reduce((sum, i) => sum + (i.totalPaise ?? Math.round((Number(i.amount) || 0) * 100)), 0);

    const byCategory = tickets.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + 1;
      return acc;
    }, {});

    const byPriority = tickets.reduce((acc, t) => {
      acc[t.priority] = (acc[t.priority] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        kpis: {
          totalTickets: total,
          openTickets: open,
          pendingTickets: pending,
          resolvedTickets: resolved,
          escalatedTickets: escalated,
          criticalTickets: critical,
          slaCompliancePercent: slaCompliance,
          breachedTickets: breached,
          avgFrtMins,
          avgMttrMins,
          fcrPercent: avgFcrPercent,
          csatScore: avgCsat,
          reopenRatePercent: total > 0 ? Math.round((reopened / total) * 100) : 0,
          escalationRatePercent: total > 0 ? Math.round((escalations.length / total) * 100) : 0,
          activeIncidents: incidents.filter((i) => i.status !== 'Resolved').length,
          mrrPaise,
          approvedServicePaise,
          activeSubscribers: activeSubs.length
        },
        byCategory,
        byPriority,
        feedback
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.get('/analytics/export', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.MANAGEMENT), (req, res) => {
    const tickets = repo.getCollection('tickets');
    const header = 'TicketNumber,DeskTicketId,Priority,Status,Category,Breached,CreatedAt';
    const rows = tickets.map((t) =>
      [t.ticketNumber, t.deskTicketId, t.priority, t.status, t.category, t.breached, t.createdAt]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="techcare360-tickets-report.csv"');
    res.send([header, ...rows].join('\n'));
  });

  // --- Integrations & Retry Queue ---
  router.get('/integrations/health', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const logs = repo.getCollection('integrationLogs');
    const summary = buildIntegrationCatalog(repo);

    res.json({
      success: true,
      data: {
        services: summary,
        logs,
        syncCheckpoints: repo.getCollection('syncCheckpoints'),
        workflowExecutionLogs: repo.getCollection('workflowExecutionLogs'),
        catalystDb: repo.catalystBridge.getStatus()
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.get('/integrations/catalyst-db', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    const status = repo.catalystBridge.getStatus();
    res.json({
      success: true,
      data: {
        projectId: '81697000000078012',
        projectName: 'TECH360',
        dataCenter: 'in',
        localPersistPath: repo.persistPath,
        ...status,
        recordCounts: {
          organizations: repo.getCollection('organizations').length,
          users: repo.getCollection('users').length,
          tickets: repo.getCollection('tickets').length,
          incidents: repo.getCollection('incidents').length,
          problems: repo.getCollection('problems').length,
          knownErrors: repo.getCollection('knownErrors').length,
          defects: repo.getCollection('defects').length,
          escalations: repo.getCollection('escalations').length,
          serviceRequests: repo.getCollection('serviceRequests').length,
          assets: repo.getCollection('assets').length,
          customerEnvironments: repo.getCollection('customerEnvironments').length,
          changeRequests: repo.getCollection('changeRequests').length,
          automationRules: repo.getCollection('automationRules').length,
          vendors: repo.getCollection('vendors').length,
          bcdrPlans: repo.getCollection('bcdrPlans').length,
          devopsReleases: repo.getCollection('devopsReleases').length,
          slaPolicies: repo.getCollection('slaPolicies').length,
          auditLogs: repo.getCollection('auditLogs').length,
          integrationLogs: repo.getCollection('integrationLogs').length,
          diagnosticRuns: repo.getCollection('diagnosticRuns').length,
          supportPlaybooks: repo.getCollection('supportPlaybooks').length,
          serviceInvoices: repo.getCollection('serviceInvoices').length,
          channelEvents: repo.getCollection('channelEvents').length,
          syncCheckpoints: repo.getCollection('syncCheckpoints').length,
          workflowExecutionLogs: repo.getCollection('workflowExecutionLogs').length,
          customerReportJobs: repo.getCollection('customerReportJobs').length
        }
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/integrations/catalyst-db/sync', requireAuth, requireRoles(ROLES.SUPER_ADMIN), async (req, res) => {
    const snapshot = repo.activeCatalystApp
      ? await repo.catalystBridge.syncSnapshot(repo.activeCatalystApp, repo.state)
      : { synced: 0, tables: [], cacheSaved: false };
    await repo.persist();
    res.json({
      success: true,
      data: {
        discoveredTables: snapshot.tables,
        syncedRows: snapshot.synced,
        cacheSaved: Boolean(snapshot.cacheSaved),
        catalystConnected: Boolean(repo.activeCatalystApp),
        status: repo.catalystBridge.getStatus(),
        message:
          snapshot.tables.length > 0
            ? `Synced ${snapshot.synced} rows across ${snapshot.tables.length} Data Store tables and saved full cloud snapshot to Catalyst Cache.`
            : snapshot.cacheSaved
              ? 'Full TechCare 360 database state saved to Zoho Catalyst Cache. Optional: import CSVs from documentation/database/catalyst-datastore-import/ into Cloud Scale -> Data Store for tabular queries.'
              : 'Synced locally. Connect to Catalyst Cloud runtime to enable Catalyst Cache and Data Store sync.'
      },
      meta: { correlationId: req.correlationId }
    });
  });

  // --- Server-Side Zoho Connector Configuration Vault & Live API Probe (Super Admin Only) ---
  router.post('/integrations/:serviceName/configure', requireAuth, requireRoles(ROLES.SUPER_ADMIN), async (req, res) => {
    const serviceName = String(req.params.serviceName || '').toUpperCase();
    const body = req.body || {};
    const vault = repo.state.integrationCredentials || (repo.state.integrationCredentials = {});
    const existing = vault[serviceName] || {};
    const allowedKeys = ['dc', 'orgId', 'workspaceId', 'portalId', 'folderId', 'accountId', 'appId', 'webhookUrl', 'webhookSecret', 'clientId', 'clientSecret', 'refreshToken', 'accessToken'];
    const next = { ...existing };
    for (const k of allowedKeys) {
      if (body[k] !== undefined && String(body[k]).trim() !== '') {
        next[k] = String(body[k]).trim();
      }
    }
    next.updatedAt = new Date().toISOString();
    vault[serviceName] = next;
    await repo.persist();

    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'INTEGRATION_CREDENTIALS_UPDATED',
      entityType: 'INTEGRATION',
      entityId: serviceName,
      details: `Updated connector configuration (${Object.keys(next).filter((k) => k !== 'updatedAt').join(', ')})`
    });

    return res.json({
      success: true,
      data: {
        serviceName,
        configuredFields: Object.keys(next).filter((k) => k !== 'updatedAt' && k !== 'dc'),
        dc: next.dc || 'in'
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/integrations/:serviceName/test', requireAuth, requireRoles(ROLES.SUPER_ADMIN), async (req, res) => {
    const serviceName = String(req.params.serviceName || '').toUpperCase();
    const result = await testLiveZohoConnection(repo, serviceName, req.correlationId);
    await repo.persist();
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'INTEGRATION_LIVE_TEST',
      entityType: 'INTEGRATION',
      entityId: serviceName,
      details: `${serviceName} probe -> HTTP ${result.httpStatus} (${result.mode})`
    });
    return res.json({ success: true, data: result, meta: { correlationId: req.correlationId } });
  });

  // --- Global Search (RBAC & Org-Isolated) ---
  router.get('/search', requireAuth, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      return res.json({ success: true, data: { tickets: [], incidents: [], kedb: [], articles: [] } });
    }
    const isCustomer = req.authUser.roleKey === ROLES.CUSTOMER;
    const tickets = repo
      .getCollection('tickets')
      .filter((t) => (!isCustomer || t.organizationId === req.authUser.organizationId))
      .filter((t) => t.ticketNumber.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
      .slice(0, 5)
      .map((t) => ({ id: t.id, ticketNumber: t.ticketNumber, subject: t.subject, status: t.status }));

    const incidents = isCustomer
      ? []
      : repo
          .getCollection('incidents')
          .filter((i) => i.incidentCode.toLowerCase().includes(q) || i.title.toLowerCase().includes(q))
          .slice(0, 4);

    const kedb = repo
      .getCollection('knownErrors')
      .filter((k) => k.title.toLowerCase().includes(q) || k.symptoms.toLowerCase().includes(q))
      .slice(0, 4);

    const articles = repo
      .getCollection('knowledgeArticles')
      .filter((a) => !isCustomer || (a.visibility === 'Public' && a.approvalStatus === 'Published'))
      .filter((a) => a.title.toLowerCase().includes(q) || a.tags.toLowerCase().includes(q))
      .slice(0, 4);

    return res.json({
      success: true,
      data: { tickets, incidents, kedb, articles },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/integrations/logs/:logId/retry', requireAuth, requireRoles(ROLES.SUPER_ADMIN), async (req, res) => {
    const logs = repo.getCollection('integrationLogs');
    const log = logs.find((l) => l.id === req.params.logId);
    if (!log) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Integration log not found.' }
      });
    }
    const result = await replayIntegrationLog(repo, log);
    repo.persist({ table: 'integration_logs', uniqueKey: log.id, row: log });
    recordAudit(repo, {
      actorUser: req.authUser,
      action: result.recovered ? 'INTEGRATION_RETRY_RECOVERED' : 'INTEGRATION_RETRY_ATTEMPTED',
      entityType: 'INTEGRATION_LOG',
      entityId: log.id,
      details: `Reprocessed ${log.serviceName} ${log.operation} (${log.correlationId}) -> ${log.status}`
    });
    return res.json({ success: true, data: log, meta: { correlationId: req.correlationId } });
  });

  // --- Omnichannel & Billing Webhook Ingestion (SalesIQ / Forms / Desk / Flow / Zoho Billing) ---
  router.post('/webhooks/:source', async (req, res) => {
    const configuredSecret = process.env.WEBHOOK_SHARED_SECRET;
    const providedSecret = req.headers['x-zoho-webhook-secret'] || req.headers['x-webhook-secret'];
    if (configuredSecret) {
      if (!providedSecret || String(providedSecret) !== String(configuredSecret)) {
        return res.status(401).json({
          success: false,
          error: { code: 'INVALID_WEBHOOK_SECRET', message: 'Missing or invalid webhook shared secret.' }
        });
      }
    } else if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_AUTH !== 'true') {
      return res.status(401).json({
        success: false,
        error: { code: 'WEBHOOK_SECRET_NOT_CONFIGURED', message: 'Webhook secret is not configured.' }
      });
    }

    const source = String(req.params.source || 'UNKNOWN').toUpperCase();
    const eventId = String(req.headers['x-zoho-event-id'] || (req.body && req.body.eventId) || `evt-${Date.now()}`);
    const eventType = String((req.body && req.body.eventType) || 'GENERIC_EVENT');
    const dedupKey = `${source}:${eventId}`;

    const webhookEvents = repo.getCollection('webhookEvents');
    if (webhookEvents.some((w) => w.dedupKey === dedupKey)) {
      return res.status(200).json({
        success: true,
        data: { accepted: true, duplicateIgnored: true, source, eventId },
        meta: { correlationId: req.correlationId }
      });
    }

    const evtRow = {
      id: `whk-${Date.now()}`,
      dedupKey,
      sourceName: source,
      eventId,
      eventType,
      processedAt: new Date().toISOString()
    };
    webhookEvents.unshift(evtRow);
    if (webhookEvents.length > 500) webhookEvents.length = 500;
    await repo.persist({ table: 'webhook_events', uniqueKey: dedupKey, row: evtRow });

    // Zoho Billing lifecycle synchronization (verified webhook state changes)
    if (source === 'ZOHO-BILLING' || source === 'ZOHO_BILLING') {
      const { subscriptionId, organizationId, status: nextSubStatus } = req.body || {};
      const subs = repo.getCollection('subscriptionMappings') || [];
      const targetSub = subs.find(
        (s) =>
          (subscriptionId && s.zohoBillingSubscriptionId === subscriptionId) ||
          (organizationId && s.organizationId === organizationId)
      );
      if (targetSub) {
        if (eventType === 'payment_failed') {
          targetSub.status = 'PastDue';
          targetSub.lastPaymentStatus = 'Failed';
          targetSub.gracePeriodEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
        } else if (eventType === 'subscription_cancelled') {
          targetSub.status = 'Cancelled';
          targetSub.autoRenew = false;
        } else if (eventType === 'payment_succeeded' || eventType === 'subscription_activated') {
          targetSub.status = 'Active';
          targetSub.lastPaymentStatus = 'Paid';
          targetSub.gracePeriodEndsAt = null;
        } else if (nextSubStatus) {
          targetSub.status = nextSubStatus;
        }
        targetSub.updatedAt = new Date().toISOString();
        await repo.persist({ table: 'subscription_mappings', uniqueKey: targetSub.organizationId, row: targetSub });
      }
    }

    logIntegrationCall(repo, {
      serviceName: `WEBHOOK_${source}`,
      operation: `INGEST_${eventType}`,
      correlationId: eventId,
      httpStatus: 200,
      status: 'SUCCESS'
    });
    return res.status(200).json({
      success: true,
      data: { accepted: true, duplicateIgnored: false, source, eventId },
      meta: { correlationId: req.correlationId }
    });
  });

  // --- Notifications & Audit Logs ---
  router.get('/notifications', requireAuth, (req, res) => {
    const items = repo.getCollection('notifications').filter((n) => n.userId === req.authUser.id);
    res.json({
      success: true,
      data: items,
      meta: { unreadCount: items.filter((n) => !n.isRead).length, correlationId: req.correlationId }
    });
  });

  router.patch('/notifications/:id/read', requireAuth, (req, res) => {
    const note = repo.getCollection('notifications').find((n) => n.id === req.params.id && n.userId === req.authUser.id);
    if (!note) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Notification not found.' }
      });
    }
    note.isRead = true;
    repo.persist();
    return res.json({ success: true, data: note, meta: { correlationId: req.correlationId } });
  });

  router.post('/notifications/mark-all-read', requireAuth, (req, res) => {
    for (const n of repo.getCollection('notifications')) {
      if (n.userId === req.authUser.id) n.isRead = true;
    }
    repo.persist();
    res.json({ success: true, data: { updated: true }, meta: { correlationId: req.correlationId } });
  });

  router.get('/audit/logs', requireAuth, requireRoles(ROLES.SUPER_ADMIN, ROLES.SUPPORT_MANAGER, ROLES.MANAGEMENT), (req, res) => {
    let logs = repo.getCollection('auditLogs');
    if (req.authUser.roleKey === ROLES.MANAGEMENT) {
      logs = logs.slice(0, 25);
    }
    res.json({ success: true, data: logs, meta: { total: logs.length, correlationId: req.correlationId } });
  });

  return router;
}

module.exports = { createGovernanceRouter };
