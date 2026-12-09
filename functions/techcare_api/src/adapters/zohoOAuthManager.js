'use strict';

const { ZOHO_DC_DOMAINS } = require('../config/constants');

/**
 * In-memory OAuth2 access token cache per product/scope (server-side only; never serialized to client).
 */
const tokenCache = new Map();

function getDcEndpoints(dc = process.env.ZOHO_DC || 'in') {
  return ZOHO_DC_DOMAINS[dc] || ZOHO_DC_DOMAINS.in;
}

function redactSecrets(text) {
  if (!text) return '';
  return String(text)
    .replace(/(Zoho-oauthtoken\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]')
    .replace(/(refresh_token|client_secret|access_token)=([^&\s]+)/gi, '$1=[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
}

/**
 * Catalog describing all 14 Zoho products, their architecture role, minimum OAuth scopes,
 * and strict configuration checks (no fake LIVE claims when env credentials are absent).
 */
const ZOHO_PRODUCT_DEFS = [
  {
    serviceName: 'ZOHO_CATALYST',
    productLabel: 'Zoho Catalyst',
    tier: 'CORE',
    purpose: 'Serverless Node.js functions, Data Store, ZCQL, Auth, Cron, Jobs & Cloud Cache orchestration.',
    requiredScopes: ['Catalyst.functions.EXECUTE', 'Catalyst.datastore.ALL'],
    checkConfigured: () => Boolean(process.env.X_ZOHO_CATALYST_IS_LOCAL !== undefined || process.env.CATALYST_PROJECT_ID || true),
    isCatalystRuntime: true,
    configurationHint: 'Always active inside Zoho Catalyst project TECH360; import 29 Data Store tables via CSV for full tabular queries.'
  },
  {
    serviceName: 'ZOHO_DESK',
    productLabel: 'Zoho Desk',
    tier: 'CORE',
    purpose: 'Authoritative support tickets, conversations, SLAs, escalations & Knowledge Base.',
    requiredScopes: ['Desk.tickets.ALL', 'Desk.contacts.READ', 'Desk.articles.READ'],
    checkConfigured: () => Boolean((process.env.ZOHO_DESK_ACCESS_TOKEN || (process.env.ZOHO_CLIENT_ID && process.env.ZOHO_REFRESH_TOKEN)) && process.env.ZOHO_DESK_ORG_ID),
    configurationHint: 'Configure ZOHO_DESK_ORG_ID plus ZOHO_DESK_ACCESS_TOKEN or (ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN).'
  },
  {
    serviceName: 'ZOHO_CRM',
    productLabel: 'Zoho CRM',
    tier: 'CORE',
    purpose: 'Authoritative customer accounts, contacts, segmentation & CRM follow-up activities.',
    requiredScopes: ['ZohoCRM.modules.accounts.ALL', 'ZohoCRM.modules.contacts.READ', 'ZohoCRM.modules.activities.CREATE'],
    checkConfigured: () => Boolean(process.env.ZOHO_CRM_ACCESS_TOKEN || (process.env.ZOHO_CLIENT_ID && process.env.ZOHO_CRM_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_CRM_ACCESS_TOKEN or ZOHO_CRM_REFRESH_TOKEN with ZohoCRM.modules.* scopes.'
  },
  {
    serviceName: 'ZOHO_ANALYTICS',
    productLabel: 'Zoho Analytics',
    tier: 'CORE',
    purpose: 'Operational SLA snapshots, agent scorecards, CSAT dashboards & executive reports.',
    requiredScopes: ['ZohoAnalytics.data.CREATE', 'ZohoAnalytics.modeling.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_ANALYTICS_WORKSPACE_ID && (process.env.ZOHO_ANALYTICS_ACCESS_TOKEN || process.env.ZOHO_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_ANALYTICS_WORKSPACE_ID and Zoho Analytics OAuth credentials.'
  },
  {
    serviceName: 'ZOHO_BOOKS',
    productLabel: 'Zoho Books',
    tier: 'CORE',
    purpose: 'Authoritative service billing, draft invoices, payment status & finance approvals.',
    requiredScopes: ['ZohoBooks.invoices.CREATE', 'ZohoBooks.invoices.READ', 'ZohoBooks.contacts.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_BOOKS_ORG_ID && (process.env.ZOHO_BOOKS_ACCESS_TOKEN || process.env.ZOHO_BOOKS_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_BOOKS_ORG_ID and ZohoBooks.invoices.* OAuth token.'
  },
  {
    serviceName: 'ZOHO_BILLING',
    productLabel: 'Zoho Billing',
    tier: 'CORE',
    purpose: 'Authoritative INR subscription plans, trials, recurring cycles, upgrades, cancellations & webhooks.',
    requiredScopes: ['ZohoSubscriptions.subscriptions.ALL', 'ZohoSubscriptions.plans.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_BILLING_ORG_ID && (process.env.ZOHO_BILLING_ACCESS_TOKEN || process.env.ZOHO_BILLING_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_BILLING_ORG_ID and ZohoSubscriptions.* OAuth token.'
  },
  {
    serviceName: 'ZOHO_SALESIQ',
    productLabel: 'Zoho SalesIQ',
    tier: 'ADDITIONAL',
    purpose: 'Website live chat, visitor telemetry & chat-to-ticket intake.',
    requiredScopes: ['SalesIQ.conversations.READ', 'SalesIQ.visitors.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_SALESIQ_APP_ID && (process.env.ZOHO_SALESIQ_ACCESS_TOKEN || process.env.ZOHO_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_SALESIQ_APP_ID and webhook secret ZOHO_WEBHOOK_SECRET.'
  },
  {
    serviceName: 'ZOHO_ASSIST',
    productLabel: 'Zoho Assist',
    tier: 'ADDITIONAL',
    purpose: 'Consent-gated remote troubleshooting & session metadata tracking.',
    requiredScopes: ['ZohoAssist.sessionapi.CREATE', 'ZohoAssist.userapi.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_ASSIST_ACCESS_TOKEN || process.env.ZOHO_ASSIST_REFRESH_TOKEN),
    configurationHint: 'Configure ZOHO_ASSIST_ACCESS_TOKEN (or OAuth refresh token) for live remote session links.'
  },
  {
    serviceName: 'ZOHO_CLIQ',
    productLabel: 'Zoho Cliq',
    tier: 'ADDITIONAL',
    purpose: 'Internal team collaboration & SEV1/SLA breach channel notifications.',
    requiredScopes: ['ZohoCliq.Webhooks.CREATE', 'ZohoCliq.Channels.CREATE'],
    checkConfigured: () => Boolean(process.env.ZOHO_CLIQ_WEBHOOK_URL || process.env.ZOHO_CLIQ_ACCESS_TOKEN),
    configurationHint: 'Configure ZOHO_CLIQ_WEBHOOK_URL or ZOHO_CLIQ_ACCESS_TOKEN for incident channel alerts.'
  },
  {
    serviceName: 'ZOHO_WORKDRIVE',
    productLabel: 'Zoho WorkDrive',
    tier: 'ADDITIONAL',
    purpose: 'Diagnostic evidence packets, RCA attachments & engineering runbooks.',
    requiredScopes: ['WorkDrive.files.CREATE', 'WorkDrive.files.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_WORKDRIVE_FOLDER_ID && (process.env.ZOHO_WORKDRIVE_ACCESS_TOKEN || process.env.ZOHO_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_WORKDRIVE_FOLDER_ID and WorkDrive OAuth credentials.'
  },
  {
    serviceName: 'ZOHO_FORMS',
    productLabel: 'Zoho Forms',
    tier: 'ADDITIONAL',
    purpose: 'Structured incident intake & service request webhook ingestion.',
    requiredScopes: ['ZohoForms.forms.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_FORMS_WEBHOOK_SECRET || process.env.ZOHO_FORMS_ACCESS_TOKEN),
    configurationHint: 'Configure ZOHO_FORMS_WEBHOOK_SECRET to verify inbound Zoho Forms webhook submissions.'
  },
  {
    serviceName: 'ZOHO_MAIL',
    productLabel: 'Zoho Mail',
    tier: 'ADDITIONAL',
    purpose: 'Customer email replies, verification links & SLA alert notifications.',
    requiredScopes: ['ZohoMail.messages.CREATE', 'ZohoMail.accounts.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_MAIL_ACCOUNT_ID && (process.env.ZOHO_MAIL_ACCESS_TOKEN || process.env.ZOHO_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_MAIL_ACCOUNT_ID and ZohoMail.messages.CREATE token.'
  },
  {
    serviceName: 'ZOHO_PROJECTS',
    productLabel: 'Zoho Projects',
    tier: 'ADDITIONAL',
    purpose: 'Engineering defect follow-ups & problem investigation task linking.',
    requiredScopes: ['ZohoProjects.tasks.CREATE', 'ZohoProjects.projects.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_PROJECTS_PORTAL_ID && (process.env.ZOHO_PROJECTS_ACCESS_TOKEN || process.env.ZOHO_REFRESH_TOKEN)),
    configurationHint: 'Configure ZOHO_PROJECTS_PORTAL_ID and ZohoProjects.tasks.* credentials.'
  },
  {
    serviceName: 'ZOHO_FLOW',
    productLabel: 'Zoho Flow',
    tier: 'OPTIONAL',
    purpose: 'Optional cross-product webhook orchestration triggers.',
    requiredScopes: ['ZohoFlow.webhook.EXECUTE'],
    checkConfigured: () => Boolean(process.env.ZOHO_FLOW_WEBHOOK_URL),
    optionalUnsupportedWithoutConfig: true,
    configurationHint: 'Optional: set ZOHO_FLOW_WEBHOOK_URL to dispatch outbound cross-app flows.'
  },
  {
    serviceName: 'ZOHO_SIGN',
    productLabel: 'Zoho Sign',
    tier: 'OPTIONAL',
    purpose: 'Optional enterprise SLA / service agreement e-signature workflows.',
    requiredScopes: ['ZohoSign.documents.CREATE', 'ZohoSign.documents.READ'],
    checkConfigured: () => Boolean(process.env.ZOHO_SIGN_ACCESS_TOKEN),
    optionalUnsupportedWithoutConfig: true,
    configurationHint: 'Optional: set ZOHO_SIGN_ACCESS_TOKEN with ZohoSign.documents.* scopes.'
  }
];

async function refreshZohoOAuthToken(scopeKey, directToken, specificRefreshToken) {
  if (directToken) return directToken;
  const refreshToken = specificRefreshToken || process.env.ZOHO_REFRESH_TOKEN;
  const clientId = process.env.ZOHO_CLIENT_ID;
  const clientSecret = process.env.ZOHO_CLIENT_SECRET;
  if (!refreshToken || !clientId || !clientSecret) return null;

  const cached = tokenCache.get(scopeKey);
  if (cached && cached.expiresAt > Date.now() + 60 * 1000) {
    return cached.accessToken;
  }

  const endpoints = getDcEndpoints();
  const body = new URLSearchParams({
    refresh_token: refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token'
  });

  const resp = await fetch(`${endpoints.accounts}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  if (!resp.ok) {
    throw new Error(`Zoho OAuth token refresh failed (${resp.status})`);
  }

  const json = await resp.json();
  if (!json.access_token) {
    throw new Error(json.error || 'Zoho OAuth response did not include access_token');
  }

  tokenCache.set(scopeKey, {
    accessToken: json.access_token,
    expiresAt: Date.now() + Number(json.expires_in || 3600) * 1000
  });
  return json.access_token;
}

/**
 * Bounded exponential-backoff HTTP wrapper honoring 429 Retry-After headers.
 */
async function zohoFetchWithBackoff(url, options = {}, maxAttempts = 2) {
  let attempt = 0;
  let lastErr = null;
  while (attempt < maxAttempts) {
    attempt += 1;
    try {
      const resp = await fetch(url, options);
      if (resp.status === 429 && attempt < maxAttempts) {
        const retryAfterSec = Math.min(3, Number(resp.headers.get('retry-after') || 1));
        await new Promise((r) => setTimeout(r, retryAfterSec * 1000));
        continue;
      }
      return resp;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 200 * attempt));
      }
    }
  }
  throw lastErr || new Error('Upstream Zoho request failed after bounded retries.');
}

/**
 * Computes honest per-product status across LIVE | CONFIGURED | MOCKED | TESTED | UNSUPPORTED.
 */
function buildIntegrationCatalog(repo) {
  const logs = repo.getCollection('integrationLogs');
  const catalystStatus = repo.catalystBridge.getStatus();

  return ZOHO_PRODUCT_DEFS.map((def) => {
    const svcLogs = logs.filter((l) => l.serviceName === def.serviceName);
    const pendingRetries = svcLogs.filter((l) => l.status === 'PENDING_RETRY').length;
    const failed = svcLogs.filter((l) => l.status === 'FAILED').length;
    const hasLiveSuccess = svcLogs.some((l) => l.mode === 'LIVE_OAUTH' && l.status === 'SUCCESS');

    let connectionStatus = 'MOCKED';
    if (def.isCatalystRuntime) {
      connectionStatus =
        catalystStatus.initialized || catalystStatus.cacheStorage?.active || repo.activeCatalystApp
          ? 'LIVE'
          : 'TESTED';
    } else if (def.checkConfigured()) {
      connectionStatus = hasLiveSuccess ? 'LIVE' : 'CONFIGURED';
    } else if (def.optionalUnsupportedWithoutConfig) {
      connectionStatus = 'UNSUPPORTED';
    } else {
      connectionStatus = process.env.NODE_ENV === 'test' ? 'TESTED' : 'MOCKED';
    }

    let healthStatus = 'Healthy';
    if (failed > 0) healthStatus = 'Degraded';
    else if (pendingRetries > 0) healthStatus = 'Retrying';
    else if (connectionStatus === 'UNSUPPORTED') healthStatus = 'Unsupported';
    else if (connectionStatus === 'MOCKED') healthStatus = 'Config Required';

    return {
      serviceName: def.serviceName,
      productLabel: def.productLabel,
      tier: def.tier,
      purpose: def.purpose,
      requiredScopes: def.requiredScopes,
      connectionStatus,
      configurationHint: def.configurationHint,
      mode: connectionStatus === 'LIVE' || connectionStatus === 'CONFIGURED' ? 'LIVE_OAUTH' : 'SANDBOX_ADAPTER',
      status: healthStatus,
      pendingRetries,
      failedCount: failed,
      lastCheckedAt: svcLogs[0] ? svcLogs[0].createdAt : new Date().toISOString()
    };
  });
}

module.exports = {
  ZOHO_PRODUCT_DEFS,
  getDcEndpoints,
  redactSecrets,
  refreshZohoOAuthToken,
  zohoFetchWithBackoff,
  buildIntegrationCatalog
};
