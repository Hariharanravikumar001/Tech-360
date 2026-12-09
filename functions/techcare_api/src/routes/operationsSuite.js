'use strict';

const express = require('express');
const { ROLES, SUPPORT_ROLES, INTERNAL_ROLES } = require('../config/constants');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { recordAudit, notifyUser } = require('../services/auditService');
const { createDeskTicket, syncBooksInvoice, postCliqNotification, logIntegrationCall } = require('../adapters/zohoAdapters');
const { evaluateTicketSlaStatus } = require('../services/slaEngine');
const { rankTechniciansForTicket } = require('../services/assignmentEngine');
const { rupeesToPaise, calculateGstFromPaise } = require('../utils/currency');

function computeExplainableHealth(repo, org) {
  const tickets = repo.getCollection('tickets').filter((t) => t.organizationId === org.id);
  const escalations = repo.getCollection('escalations').filter((e) => e.organizationId === org.id && e.status !== 'Resolved');
  const feedback = repo.getCollection('feedback').filter((f) => f.organizationId === org.id);

  const openCritical = tickets.filter((t) => t.priority === 'Critical' && t.status !== 'Resolved' && t.status !== 'Closed').length;
  const breached = tickets.filter((t) => t.breached).length;
  const avgCsat = feedback.length > 0 ? feedback.reduce((s, f) => s + f.rating, 0) / feedback.length : null;

  let score = 100;
  const factors = [];
  if (openCritical > 0) {
    const deduction = Math.min(30, openCritical * 12);
    score -= deduction;
    factors.push({ rule: 'Open Critical Tickets', impact: -deduction, detail: `${openCritical} active Critical ticket(s)` });
  }
  if (breached > 0) {
    const deduction = Math.min(25, breached * 10);
    score -= deduction;
    factors.push({ rule: 'SLA Breaches', impact: -deduction, detail: `${breached} SLA-breached ticket(s)` });
  }
  if (escalations.length > 0) {
    const deduction = Math.min(15, escalations.length * 5);
    score -= deduction;
    factors.push({ rule: 'Active Escalations', impact: -deduction, detail: `${escalations.length} open escalation(s)` });
  }
  if (avgCsat !== null && avgCsat < 3.5) {
    const deduction = 12;
    score -= deduction;
    factors.push({ rule: 'Low Rolling CSAT', impact: -deduction, detail: `Average rating ${avgCsat.toFixed(1)} / 5.0` });
  } else if (avgCsat !== null && avgCsat >= 4.5) {
    factors.push({ rule: 'High Customer Satisfaction', impact: 0, detail: `Strong rating ${avgCsat.toFixed(1)} / 5.0` });
  }

  score = Math.max(25, Math.min(100, score));
  const riskBand = score >= 85 ? 'Healthy' : score >= 70 ? 'Watch' : 'At Risk';
  return {
    score,
    riskBand,
    openTickets: tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed').length,
    breachedTickets: breached,
    avgCsat: avgCsat !== null ? Number(avgCsat.toFixed(2)) : null,
    factors
  };
}

function createOperationsSuiteRouter(repo) {
  const router = express.Router();

  // --- Milestone 4: Customer Success & Explainable Health Engine ---
  router.get(
    '/customer-success/accounts',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN, ROLES.SUPPORT_TEAM_LEAD, ROLES.CUSTOMER_SUCCESS_EXEC, ROLES.READ_ONLY_MANAGER),
    (req, res) => {
      const orgs = repo.getCollection('organizations').filter((o) => o.id !== 'org-1');
      const enriched = orgs.map((org) => {
        const evaluation = computeExplainableHealth(repo, org);
        return { ...org, evaluation };
      });
      res.json({ success: true, data: enriched, meta: { total: enriched.length, correlationId: req.correlationId } });
    }
  );

  router.post(
    '/customer-success/accounts/:orgId/recalculate',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN, ROLES.SUPPORT_TEAM_LEAD, ROLES.CUSTOMER_SUCCESS_EXEC),
    (req, res) => {
      const org = repo.findOrganizationById(req.params.orgId);
      if (!org) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Organization not found.' } });
      }
      const evaluation = computeExplainableHealth(repo, org);
      org.healthScore = evaluation.score;
      repo.persist({ table: 'organizations', uniqueKey: org.orgCode, row: org });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'CUSTOMER_HEALTH_RECALCULATED',
        entityType: 'ORGANIZATION',
        entityId: org.orgCode,
        details: `Computed healthScore=${evaluation.score} (${evaluation.riskBand})`
      });
      return res.json({ success: true, data: { organization: org, evaluation }, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Milestone 6: Omnichannel & SalesIQ Live Chat Intake ---
  router.get('/omnichannel/events', requireAuth, (req, res) => {
    let events = repo.getCollection('channelEvents');
    if (req.authUser.roleKey === ROLES.CUSTOMER) {
      events = events.filter((e) => e.organizationId === req.authUser.organizationId);
    } else if (req.authUser.roleKey === ROLES.FINANCE_EXEC) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN_ROLE', message: 'Role cannot access omnichannel chat logs.' } });
    }
    return res.json({ success: true, data: events, meta: { total: events.length, correlationId: req.correlationId } });
  });

  router.post('/omnichannel/chat', requireAuth, async (req, res, next) => {
    try {
      const { summary, channel = 'ZOHO_SALESIQ', convertToTicket = false, priority = 'Medium', category = 'Application' } = req.body || {};
      if (!summary || !String(summary).trim()) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Chat or channel message summary is required.' } });
      }
      if (![ROLES.CUSTOMER, ...SUPPORT_ROLES].includes(req.authUser.roleKey)) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN_ROLE', message: 'Insufficient role to initiate omnichannel events.' } });
      }

      const event = {
        id: `chn-${Date.now()}`,
        channel: ['ZOHO_SALESIQ', 'ZOHO_MAIL', 'ZOHO_FORMS', 'CUSTOMER_PORTAL'].includes(channel) ? channel : 'ZOHO_SALESIQ',
        externalRef: `SIQ-${Math.floor(10000 + Math.random() * 89999)}`,
        organizationId: req.authUser.organizationId,
        contactEmail: req.authUser.email,
        contactName: req.authUser.fullName,
        summary: String(summary).trim(),
        status: 'Received',
        linkedTicketId: null,
        linkedTicketNumber: null,
        createdAt: new Date().toISOString()
      };

      logIntegrationCall(repo, {
        serviceName: event.channel === 'ZOHO_MAIL' ? 'ZOHO_MAIL' : event.channel === 'ZOHO_FORMS' ? 'ZOHO_FORMS' : 'ZOHO_SALESIQ',
        operation: 'INGEST_MESSAGE',
        correlationId: event.externalRef,
        httpStatus: 200,
        status: 'SUCCESS'
      });

      if (convertToTicket) {
        const ids = repo.nextTicketNumber();
        const deskRes = await createDeskTicket(
          repo,
          { subject: `[${event.channel}] ${event.summary.slice(0, 65)}`, description: event.summary, priority, category, fallbackNumber: ids.ticketNumber },
          ids.deskTicketId
        );
        const createdAt = new Date();
        const ranked = rankTechniciansForTicket(repo, { category, subcategory: 'General', subject: event.summary, priority });
        const bestTech = ranked && ranked[0] && ranked[0].score > 0 ? ranked[0] : null;
        const newTicket = {
          id: ids.id,
          deskTicketId: deskRes.deskTicketId,
          ticketNumber: deskRes.ticketNumber,
          organizationId: req.authUser.organizationId,
          requesterUserId: req.authUser.id,
          departmentId: 'dept-2',
          policyId: 'pol-default-med',
          subject: `[${event.channel}] ${event.summary.slice(0, 65)}`,
          description: event.summary,
          category,
          subcategory: 'General',
          priority,
          status: 'Open',
          channel: event.channel,
          assignedUserId: bestTech ? bestTech.userId : null,
          createdAt: createdAt.toISOString(),
          updatedAt: createdAt.toISOString(),
          responseDueAt: new Date(createdAt.getTime() + 60 * 60 * 1000).toISOString(),
          resolutionDueAt: new Date(createdAt.getTime() + 8 * 60 * 60 * 1000).toISOString(),
          firstRespondedAt: null,
          resolvedAt: null,
          pausedAt: null,
          pausedTotalMins: 0,
          warning70Sent: false,
          warning85Sent: false,
          breached: false,
          breachReason: null,
          reopenCount: 0,
          comments: [],
          timeline: [{ id: `tl-${Date.now()}`, event: `Converted from ${event.channel} (${event.externalRef})`, actor: req.authUser.fullName, timestamp: createdAt.toISOString() }]
        };
        newTicket.slaStatus = evaluateTicketSlaStatus(newTicket, createdAt);
        repo.getCollection('tickets').unshift(newTicket);
        event.status = 'Converted to Ticket';
        event.linkedTicketId = newTicket.id;
        event.linkedTicketNumber = newTicket.ticketNumber;
        repo.persist({ table: 'sla_tracking', uniqueKey: newTicket.ticketNumber, row: newTicket });
      }

      repo.getCollection('channelEvents').unshift(event);
      repo.persist({ table: 'support_channel_events', uniqueKey: event.id, row: event });
      return res.status(201).json({ success: true, data: event, meta: { correlationId: req.correlationId } });
    } catch (err) {
      return next(err);
    }
  });

  // --- Milestone 7: Technical Diagnostics Workbench & Support Playbooks (Internal Support Only) ---
  router.get('/diagnostics/playbooks', requireAuth, requireRoles(...SUPPORT_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('supportPlaybooks'), meta: { correlationId: req.correlationId } });
  });

  router.get('/diagnostics/runs', requireAuth, requireRoles(...SUPPORT_ROLES, ROLES.READ_ONLY_MANAGER), (req, res) => {
    res.json({ success: true, data: repo.getCollection('diagnosticRuns'), meta: { correlationId: req.correlationId } });
  });

  router.post('/diagnostics/runs', requireAuth, requireRoles(...SUPPORT_ROLES), (req, res) => {
    const {
      ticketId = null,
      category = 'HTTP',
      title,
      targetEndpointOrHost = 'app.techcare360.in',
      checklistSteps = [],
      findingsSummary,
      recommendedAction = 'Document findings on ticket internal note.'
    } = req.body || {};

    if (!title || !findingsSummary) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'title and findingsSummary are required.' } });
    }

    const ticket = ticketId ? repo.findTicketByIdOrNumber(ticketId) : null;
    const run = {
      id: `diag-${Date.now()}`,
      ticketId: ticket ? ticket.id : null,
      ticketNumber: ticket ? ticket.ticketNumber : null,
      category,
      title,
      targetEndpointOrHost,
      checklistSteps: Array.isArray(checklistSteps) ? checklistSteps : [],
      findingsSummary,
      recommendedAction,
      runByUserId: req.authUser.id,
      runByName: req.authUser.fullName,
      createdAt: new Date().toISOString()
    };

    repo.getCollection('diagnosticRuns').unshift(run);
    repo.persist({ table: 'diagnostic_runs', uniqueKey: run.id, row: run });
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'DIAGNOSTIC_RUN_RECORDED',
      entityType: 'DIAGNOSTIC',
      entityId: run.id,
      details: `${category}: ${title}`
    });

    return res.status(201).json({ success: true, data: run, meta: { correlationId: req.correlationId } });
  });

  router.post('/diagnostics/inspect-endpoint', requireAuth, requireRoles(...SUPPORT_ROLES), (req, res) => {
    const { diagnosticType = 'HTTP', statusCode = 502, target = '', oauthDc = 'in', grantedScopes = '' } = req.body || {};
    const hints = [];
    if (diagnosticType === 'HTTP') {
      const code = Number(statusCode);
      if (code === 401) hints.push('Verify OAuth/session header name and confirm proxy is not stripping or intercepting Authorization: Bearer.');
      else if (code === 403) hints.push('Check backend RBAC role scopes and Zoho organization permission profile.');
      else if (code === 502 || code === 503) hints.push('Upstream gateway timeout or overload detected; check dependency latency and enable bounded retries.');
      else hints.push(`HTTP ${code} inspected cleanly.`);
    } else if (diagnosticType === 'OAUTH_PERMISSIONS') {
      hints.push(`Expected Zoho Accounts endpoint: accounts.zoho.${oauthDc || 'in'}`);
      const scopesList = String(grantedScopes).split(',').map((s) => s.trim()).filter(Boolean);
      hints.push(scopesList.length ? `Verified ${scopesList.length} declared scope(s): ${scopesList.join(', ')}` : 'Warning: no OAuth scopes declared.');
    } else {
      hints.push(`Checklist ready for ${diagnosticType} against ${target || 'target node'}: inspect DNS/MTU, ports, or AD clock drift (<300s).`);
    }
    res.json({ success: true, data: { diagnosticType, target, analyzedAt: new Date().toISOString(), recommendations: hints } });
  });

  // --- Milestone 8: Zoho Cliq Collaboration Alert ---
  router.post(
    '/collaboration/cliq-alert',
    requireAuth,
    requireRoles(...SUPPORT_ROLES),
    async (req, res) => {
      const { channel = 'techcare-incidents', title, message } = req.body || {};
      if (!title || !message) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'title and message are required.' } });
      }
      const result = await postCliqNotification(repo, {
        channel,
        title,
        message,
        correlationId: req.correlationId
      });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'CLIQ_ALERT_DISPATCHED',
        entityType: 'COLLABORATION',
        entityId: channel,
        details: `${title} (mode=${result.mode})`
      });
      return res.json({ success: true, data: result, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Milestone 9: Zoho Books Service Billing & Finance Approvals ---
  router.get('/billing/invoices', requireAuth, (req, res) => {
    const role = req.authUser.roleKey;
    const invoices = repo.getCollection('serviceInvoices');
    if (role === ROLES.CUSTOMER) {
      // Strict isolation: customer sees ONLY their own organization's approved/issued/paid invoices
      const visible = invoices.filter(
        (inv) => inv.organizationId === req.authUser.organizationId && inv.isCustomerVisible
      );
      return res.json({ success: true, data: visible, meta: { total: visible.length, correlationId: req.correlationId } });
    }
    if ([ROLES.FINANCE_EXEC, ROLES.SYSTEM_ADMIN, ROLES.CUSTOMER_SUCCESS_EXEC, ROLES.READ_ONLY_MANAGER].includes(role)) {
      return res.json({ success: true, data: invoices, meta: { total: invoices.length, correlationId: req.correlationId } });
    }
    return res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN_ROLE', message: 'Restricted finance invoices require Finance Executive, CS Executive, Manager, or Admin role.' }
    });
  });

  router.post(
    '/billing/invoices',
    requireAuth,
    requireRoles(ROLES.FINANCE_EXEC, ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const { organizationId, ticketId = null, description, amount, amountPaise = null, currency = 'INR', dueDate = '2026-12-31' } = req.body || {};
      const org = repo.findOrganizationById(organizationId);
      const subtotalPaise = amountPaise !== null && Number(amountPaise) > 0 ? Math.round(Number(amountPaise)) : rupeesToPaise(amount);
      if (!org || !description || subtotalPaise <= 0) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Valid organizationId, description, and positive INR amount are required.' } });
      }
      const list = repo.getCollection('serviceInvoices');
      const duplicate = list.find(
        (inv) =>
          inv.organizationId === org.id &&
          inv.status !== 'Voided' &&
          inv.description.toLowerCase() === String(description).trim().toLowerCase() &&
          (ticketId ? inv.ticketId === ticketId : true)
      );
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: { code: 'DUPLICATE_INVOICE', message: `Duplicate service invoice blocked (${duplicate.invoiceNumber} already exists).` }
        });
      }

      const activeGst = (repo.getCollection('gstConfigs') || []).find((g) => g.isActive) || { ratePercent: 18, homeState: 'Tamil Nadu' };
      const gst = calculateGstFromPaise({
        subtotalPaise,
        taxRatePercent: activeGst.ratePercent,
        billingState: org.billingState || 'Tamil Nadu',
        supplierState: activeGst.homeState
      });

      const invoice = {
        id: `inv-${Date.now()}`,
        invoiceNumber: `INV-TC-2026-${String(101 + list.length).padStart(4, '0')}`,
        booksInvoiceId: null,
        organizationId: org.id,
        organizationName: org.name,
        ticketId,
        description: String(description).trim(),
        lineItems: [{ name: String(description).trim(), qty: 1, rate: gst.totalPaise / 100 }],
        currency: 'INR',
        amount: gst.totalPaise / 100,
        subtotalPaise: gst.subtotalPaise,
        taxPaise: gst.taxPaise,
        totalPaise: gst.totalPaise,
        gstin: org.gstin || '',
        billingState: org.billingState || activeGst.homeState,
        sourceSystem: 'ZOHO_BOOKS',
        status: 'Draft',
        isCustomerVisible: false,
        approvedByUserId: null,
        approvedByName: null,
        dueDate,
        createdAt: new Date().toISOString()
      };
      list.unshift(invoice);
      repo.persist({ table: 'service_invoices', uniqueKey: invoice.invoiceNumber, row: invoice });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SERVICE_INVOICE_DRAFTED',
        entityType: 'INVOICE',
        entityId: invoice.invoiceNumber,
        details: `Created draft invoice ${invoice.invoiceNumber} (${currency} ${invoice.amount}) for ${org.name}`
      });
      return res.status(201).json({ success: true, data: invoice, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/billing/invoices/:id/approve',
    requireAuth,
    requireRoles(ROLES.FINANCE_EXEC, ROLES.SYSTEM_ADMIN),
    async (req, res) => {
      const invoice = repo.getCollection('serviceInvoices').find((i) => i.id === req.params.id || i.invoiceNumber === req.params.id);
      if (!invoice) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Invoice not found.' } });
      }
      const booksSync = await syncBooksInvoice(repo, invoice, req.correlationId);
      invoice.status = 'Finance Approved';
      invoice.isCustomerVisible = true;
      invoice.approvedByUserId = req.authUser.id;
      invoice.approvedByName = req.authUser.fullName;
      if (booksSync.booksInvoiceId) invoice.booksInvoiceId = booksSync.booksInvoiceId;
      repo.persist({ table: 'service_invoices', uniqueKey: invoice.invoiceNumber, row: invoice });

      const orgContacts = repo.getCollection('users').filter((u) => u.organizationId === invoice.organizationId && u.roleKey === ROLES.CUSTOMER);
      for (const c of orgContacts) {
        notifyUser(repo, {
          userId: c.id,
          eventType: 'INVOICE_APPROVED',
          title: `Service Invoice Ready: ${invoice.invoiceNumber}`,
          message: `Approved invoice for ${invoice.currency} ${invoice.amount} is now available in My Invoices.`,
          referenceId: invoice.id
        });
      }

      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SERVICE_INVOICE_APPROVED',
        entityType: 'INVOICE',
        entityId: invoice.invoiceNumber,
        details: `Approved ${invoice.invoiceNumber} (Zoho Books mode=${booksSync.mode})`
      });
      return res.json({ success: true, data: { invoice, booksSync }, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/billing/invoices/:id/status',
    requireAuth,
    requireRoles(ROLES.FINANCE_EXEC, ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const invoice = repo.getCollection('serviceInvoices').find((i) => i.id === req.params.id);
      if (!invoice) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Invoice not found.' } });
      }
      const { status } = req.body || {};
      if (!['Issued', 'Paid', 'Voided'].includes(status)) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Status must be Issued, Paid, or Voided.' } });
      }
      invoice.status = status;
      if (status === 'Voided') invoice.isCustomerVisible = false;
      repo.persist({ table: 'service_invoices', uniqueKey: invoice.invoiceNumber, row: invoice });
      return res.json({ success: true, data: invoice, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Milestone 10: Customer-Level Service Report Jobs ---
  router.get('/reports/jobs', requireAuth, requireRoles(...INTERNAL_ROLES), (req, res) => {
    res.json({ success: true, data: repo.getCollection('customerReportJobs'), meta: { correlationId: req.correlationId } });
  });

  router.post(
    '/reports/jobs',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN, ROLES.SUPPORT_TEAM_LEAD, ROLES.CUSTOMER_SUCCESS_EXEC, ROLES.FINANCE_EXEC),
    (req, res) => {
      const { organizationId = 'org-2', reportType = 'Monthly SLA & Health', periodLabel = 'Dec 2026' } = req.body || {};
      const org = repo.findOrganizationById(organizationId);
      if (!org) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Organization not found.' } });
      }
      const job = {
        id: `rep-${Date.now()}`,
        organizationId: org.id,
        organizationName: org.name,
        reportType,
        periodLabel,
        status: 'Completed',
        generatedBy: req.authUser.fullName,
        createdAt: new Date().toISOString()
      };
      repo.getCollection('customerReportJobs').unshift(job);
      repo.persist({ table: 'customer_report_jobs', uniqueKey: job.id, row: job });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'CUSTOMER_REPORT_GENERATED',
        entityType: 'REPORT_JOB',
        entityId: job.id,
        details: `Generated ${reportType} (${periodLabel}) for ${org.name}`
      });
      return res.status(201).json({ success: true, data: job, meta: { correlationId: req.correlationId } });
    }
  );

  return router;
}

module.exports = { createOperationsSuiteRouter };
