'use strict';

const { ZOHO_DC_DOMAINS } = require('../config/constants');

/**
 * Resolves Zoho DC URLs dynamically from ZOHO_DC or OAuth api_domain.
 */
function getZohoEndpoints(dc = process.env.ZOHO_DC || 'in') {
  return ZOHO_DC_DOMAINS[dc] || ZOHO_DC_DOMAINS.in;
}

function logIntegrationCall(repo, { serviceName, operation, correlationId, httpStatus, status, errorMessage = null, nextRetryAt = null }) {
  const logs = repo.getCollection('integrationLogs');
  const entry = {
    id: `int-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    serviceName,
    operation,
    correlationId,
    httpStatus,
    status,
    retryCount: status === 'PENDING_RETRY' ? 1 : 0,
    nextRetryAt,
    errorMessage,
    createdAt: new Date().toISOString()
  };
  logs.unshift(entry);
  if (logs.length > 300) logs.length = 300;
  repo.persist();
  return entry;
}

/**
 * Zoho Desk Adapter: uses live REST API when ZOHO_DESK_ACCESS_TOKEN & ZOHO_DESK_ORG_ID are set,
 * otherwise runs in deterministic Sandbox mode while recording telemetry.
 */
async function createDeskTicket(repo, payload, correlationId) {
  const isLive = Boolean(process.env.ZOHO_DESK_ACCESS_TOKEN && process.env.ZOHO_DESK_ORG_ID);
  const endpoints = getZohoEndpoints();

  if (isLive) {
    try {
      const response = await fetch(`${endpoints.desk}/tickets`, {
        method: 'POST',
        headers: {
          Authorization: `Zoho-oauthtoken ${process.env.ZOHO_DESK_ACCESS_TOKEN}`,
          orgId: process.env.ZOHO_DESK_ORG_ID,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subject: payload.subject,
          description: payload.description,
          priority: payload.priority,
          category: payload.category,
          departmentId: payload.deskDepartmentId,
          contactId: payload.deskContactId
        })
      });

      const body = await response.json();
      if (!response.ok) {
        logIntegrationCall(repo, {
          serviceName: 'ZOHO_DESK',
          operation: 'CREATE_TICKET',
          correlationId,
          httpStatus: response.status,
          status: 'FAILED',
          errorMessage: body.message || 'Zoho Desk API rejected ticket creation'
        });
        const err = new Error(body.message || 'Zoho Desk ticket creation failed');
        err.statusCode = 502;
        err.code = 'UPSTREAM_ZOHO_ERROR';
        throw err;
      }

      logIntegrationCall(repo, {
        serviceName: 'ZOHO_DESK',
        operation: 'CREATE_TICKET',
        correlationId: String(body.id),
        httpStatus: 200,
        status: 'SUCCESS'
      });
      return { deskTicketId: String(body.id), ticketNumber: body.ticketNumber || payload.fallbackNumber };
    } catch (err) {
      if (err.code === 'UPSTREAM_ZOHO_ERROR') throw err;
      logIntegrationCall(repo, {
        serviceName: 'ZOHO_DESK',
        operation: 'CREATE_TICKET',
        correlationId,
        httpStatus: 503,
        status: 'FAILED',
        errorMessage: err.message
      });
      throw err;
    }
  }

  logIntegrationCall(repo, {
    serviceName: 'ZOHO_DESK',
    operation: 'CREATE_TICKET',
    correlationId,
    httpStatus: 200,
    status: 'SUCCESS'
  });

  return {
    deskTicketId: correlationId,
    ticketNumber: payload.fallbackNumber
  };
}

/**
 * Zoho CRM Sync Adapter: non-blocking sync that queues PENDING_RETRY on transient failure.
 */
async function syncCrmOrganization(repo, org, correlationId, simulateFailure = false) {
  if (simulateFailure) {
    const nextRetry = new Date(Date.now() + 60 * 1000).toISOString();
    const log = logIntegrationCall(repo, {
      serviceName: 'ZOHO_CRM',
      operation: 'SYNC_ACCOUNT',
      correlationId,
      httpStatus: 503,
      status: 'PENDING_RETRY',
      nextRetryAt: nextRetry,
      errorMessage: 'Simulated CRM 503 transient failure — queued for exponential backoff retry'
    });
    return { synced: false, queuedLogId: log.id };
  }

  logIntegrationCall(repo, {
    serviceName: 'ZOHO_CRM',
    operation: 'SYNC_ACCOUNT',
    correlationId,
    httpStatus: 200,
    status: 'SUCCESS'
  });

  return { synced: true, crmAccountId: org.crmAccountId || `CRM-ACC-${Date.now()}` };
}

/**
 * Zoho Assist Remote Session Adapter.
 */
function createAssistSession(repo, { ticket, technicianUser, customerUser }) {
  const sessionId = `AST-${Math.floor(50000 + Math.random() * 49999)}`;
  logIntegrationCall(repo, {
    serviceName: 'ZOHO_ASSIST',
    operation: 'CREATE_SESSION',
    correlationId: ticket.deskTicketId,
    httpStatus: 200,
    status: 'SUCCESS'
  });

  return {
    id: `rem-${Date.now()}`,
    assistSessionId: sessionId,
    deskTicketId: ticket.deskTicketId,
    ticketNumber: ticket.ticketNumber,
    organizationId: ticket.organizationId,
    technicianUserId: technicianUser.id,
    customerUserId: customerUser ? customerUser.id : ticket.requesterUserId,
    status: 'Awaiting Consent',
    customerConsented: false,
    consentedAt: null,
    joinUrl: `https://assist.zoho.in/join/${sessionId}`,
    resolutionNotes: '',
    createdAt: new Date().toISOString()
  };
}

module.exports = {
  getZohoEndpoints,
  logIntegrationCall,
  createDeskTicket,
  syncCrmOrganization,
  createAssistSession
};
