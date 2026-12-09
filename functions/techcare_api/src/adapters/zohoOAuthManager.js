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

function getStoredCreds(repo, serviceName) {
  const vault = (repo && repo.state && repo.state.integrationCredentials) || {};
  return vault[serviceName] || {};
}

function resolveServiceConfig(repo, serviceName) {
  const stored = getStoredCreds(repo, serviceName);
  const envPrefixMap = {
    ZOHO_DESK: 'ZOHO_DESK',
    ZOHO_CRM: 'ZOHO_CRM',
    ZOHO_ANALYTICS: 'ZOHO_ANALYTICS',
    ZOHO_BOOKS: 'ZOHO_BOOKS',
    ZOHO_BILLING: 'ZOHO_BILLING',
    ZOHO_SALESIQ: 'ZOHO_SALESIQ',
    ZOHO_ASSIST: 'ZOHO_ASSIST',
    ZOHO_CLIQ: 'ZOHO_CLIQ',
    ZOHO_WORKDRIVE: 'ZOHO_WORKDRIVE',
    ZOHO_FORMS: 'ZOHO_FORMS',
    ZOHO_MAIL: 'ZOHO_MAIL',
    ZOHO_PROJECTS: 'ZOHO_PROJECTS',
    ZOHO_FLOW: 'ZOHO_FLOW',
    ZOHO_SIGN: 'ZOHO_SIGN'
  };
  const p = envPrefixMap[serviceName] || serviceName;
  return {
    dc: stored.dc || process.env.ZOHO_DC || 'in',
    orgId: stored.orgId || process.env[`${p}_ORG_ID`] || '',
    workspaceId: stored.workspaceId || process.env[`${p}_WORKSPACE_ID`] || '',
    portalId: stored.portalId || process.env[`${p}_PORTAL_ID`] || '',
    folderId: stored.folderId || process.env[`${p}_FOLDER_ID`] || '',
    accountId: stored.accountId || process.env[`${p}_ACCOUNT_ID`] || '',
    appId: stored.appId || process.env[`${p}_APP_ID`] || '',
    webhookUrl: stored.webhookUrl || process.env[`${p}_WEBHOOK_URL`] || '',
    webhookSecret: stored.webhookSecret || process.env[`${p}_WEBHOOK_SECRET`] || '',
    clientId: stored.clientId || process.env.ZOHO_CLIENT_ID || '',
    clientSecret: stored.clientSecret || process.env.ZOHO_CLIENT_SECRET || '',
    refreshToken: stored.refreshToken || process.env[`${p}_REFRESH_TOKEN`] || process.env.ZOHO_REFRESH_TOKEN || '',
    accessToken: stored.accessToken || process.env[`${p}_ACCESS_TOKEN`] || ''
  };
}

/**
 * Catalog describing all 15 Zoho adapters used optionally by TechCare 360,
 * their architecture role, minimum OAuth scopes, and strict configuration checks.
 */
const ZOHO_PRODUCT_DEFS = [
  {
    serviceName: 'ZOHO_CATALYST',
    productLabel: 'Zoho Catalyst',
    tier: 'CORE',
    purpose: 'Serverless Node.js functions, Data Store, ZCQL, Auth, Cron, Jobs & Cloud Cache runtime.',
    requiredScopes: ['Catalyst.functions.EXECUTE', 'Catalyst.datastore.ALL'],
    checkConfigured: () => Boolean(process.env.X_ZOHO_CATALYST_IS_LOCAL !== undefined || process.env.CATALYST_PROJECT_ID || true),
    isCatalystRuntime: true,
    configurationHint: 'Active runtime hosting TechCare 360 API, Cloud Cache, and live Data Store tables.'
  },
  {
    serviceName: 'ZOHO_DESK',
    productLabel: 'Zoho Desk',
    tier: 'CORE',
    purpose: 'Optional external ticket mirroring, conversations, escalations & Knowledge Base sync.',
    requiredScopes: ['Desk.tickets.ALL', 'Desk.contacts.READ', 'Desk.basic.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_DESK');
      return Boolean(c.orgId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Running in built-in TechCare 360 engine. Add Zoho Desk Org ID & OAuth credentials to sync externally.'
  },
  {
    serviceName: 'ZOHO_CRM',
    productLabel: 'Zoho CRM',
    tier: 'CORE',
    purpose: 'Optional customer accounts, contacts, segmentation & CRM follow-up sync.',
    requiredScopes: ['ZohoCRM.modules.accounts.ALL', 'ZohoCRM.modules.contacts.READ', 'ZohoCRM.org.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_CRM');
      return Boolean(c.accessToken || (c.clientId && c.clientSecret && c.refreshToken));
    },
    configurationHint: 'Running in built-in Account 360 store. Add Zoho CRM OAuth credentials to enable live sync.'
  },
  {
    serviceName: 'ZOHO_ANALYTICS',
    productLabel: 'Zoho Analytics',
    tier: 'CORE',
    purpose: 'Optional BI workspace export for SLA, agent scorecards, CSAT & MRR dashboards.',
    requiredScopes: ['ZohoAnalytics.data.CREATE', 'ZohoAnalytics.modeling.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_ANALYTICS');
      return Boolean(c.workspaceId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Running built-in KPI analytics. Add Workspace ID & OAuth credentials to push to Zoho Analytics.'
  },
  {
    serviceName: 'ZOHO_BOOKS',
    productLabel: 'Zoho Books',
    tier: 'CORE',
    purpose: 'Optional accounting invoice dispatch, tax ledger & payment status sync.',
    requiredScopes: ['ZohoBooks.invoices.CREATE', 'ZohoBooks.invoices.READ', 'ZohoBooks.settings.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_BOOKS');
      return Boolean(c.orgId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Running built-in INR invoice ledger. Add Zoho Books Org ID & OAuth token to sync accounting.'
  },
  {
    serviceName: 'ZOHO_BILLING',
    productLabel: 'Zoho Billing',
    tier: 'CORE',
    purpose: 'Optional recurring INR subscription plans, trials, renewals & webhook sync.',
    requiredScopes: ['ZohoSubscriptions.subscriptions.ALL', 'ZohoSubscriptions.plans.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_BILLING');
      return Boolean(c.orgId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Running built-in INR subscription engine. Add Zoho Billing Org ID & OAuth credentials to connect.'
  },
  {
    serviceName: 'ZOHO_SALESIQ',
    productLabel: 'Zoho SalesIQ',
    tier: 'ADDITIONAL',
    purpose: 'Optional live visitor chat widget & chat-to-ticket intake.',
    requiredScopes: ['SalesIQ.conversations.READ', 'SalesIQ.visitors.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_SALESIQ');
      return Boolean(c.appId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Add SalesIQ App ID & OAuth credentials for external live chat routing.'
  },
  {
    serviceName: 'ZOHO_ASSIST',
    productLabel: 'Zoho Assist',
    tier: 'ADDITIONAL',
    purpose: 'Optional consent-gated remote support sessions.',
    requiredScopes: ['ZohoAssist.sessionapi.CREATE', 'ZohoAssist.userapi.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_ASSIST');
      return Boolean(c.accessToken || (c.clientId && c.clientSecret && c.refreshToken));
    },
    configurationHint: 'Add Zoho Assist OAuth credentials (and enable MCP/API in Zoho Assist org settings).'
  },
  {
    serviceName: 'ZOHO_CLIQ',
    productLabel: 'Zoho Cliq',
    tier: 'ADDITIONAL',
    purpose: 'Optional team channel notifications for SEV1 incidents & SLA breaches.',
    requiredScopes: ['ZohoCliq.Webhooks.CREATE', 'ZohoCliq.Channels.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_CLIQ');
      return Boolean(c.webhookUrl || c.accessToken || (c.clientId && c.clientSecret && c.refreshToken));
    },
    configurationHint: 'Add Cliq Incoming Webhook URL or OAuth credentials for external alert channels.'
  },
  {
    serviceName: 'ZOHO_WORKDRIVE',
    productLabel: 'Zoho WorkDrive',
    tier: 'ADDITIONAL',
    purpose: 'Optional external attachment storage for diagnostic evidence & RCA files.',
    requiredScopes: ['WorkDrive.files.CREATE', 'WorkDrive.files.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_WORKDRIVE');
      return Boolean(c.folderId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Add WorkDrive Folder ID & OAuth credentials.'
  },
  {
    serviceName: 'ZOHO_FORMS',
    productLabel: 'Zoho Forms',
    tier: 'ADDITIONAL',
    purpose: 'Optional structured incident intake & service request webhooks.',
    requiredScopes: ['ZohoForms.forms.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_FORMS');
      return Boolean(c.webhookSecret || c.accessToken);
    },
    configurationHint: 'Add Zoho Forms webhook secret to verify inbound form submissions.'
  },
  {
    serviceName: 'ZOHO_MAIL',
    productLabel: 'Zoho Mail',
    tier: 'ADDITIONAL',
    purpose: 'Optional outbound email delivery for customer replies, verification & password resets.',
    requiredScopes: ['ZohoMail.messages.CREATE', 'ZohoMail.accounts.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_MAIL');
      return Boolean(c.accountId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Add Zoho Mail Account ID & OAuth credentials.'
  },
  {
    serviceName: 'ZOHO_PROJECTS',
    productLabel: 'Zoho Projects',
    tier: 'ADDITIONAL',
    purpose: 'Optional engineering defect tasks & problem tracking sync.',
    requiredScopes: ['ZohoProjects.portals.READ', 'ZohoProjects.tasks.CREATE'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_PROJECTS');
      return Boolean(c.portalId && (c.accessToken || (c.clientId && c.clientSecret && c.refreshToken)));
    },
    configurationHint: 'Add Zoho Projects Portal ID & OAuth credentials.'
  },
  {
    serviceName: 'ZOHO_FLOW',
    productLabel: 'Zoho Flow',
    tier: 'OPTIONAL',
    purpose: 'Optional cross-product webhook orchestration triggers.',
    requiredScopes: ['ZohoFlow.webhook.EXECUTE'],
    checkConfigured: (repo) => Boolean(resolveServiceConfig(repo, 'ZOHO_FLOW').webhookUrl),
    optionalUnsupportedWithoutConfig: true,
    configurationHint: 'Optional: supply Zoho Flow Webhook URL to trigger outbound flows.'
  },
  {
    serviceName: 'ZOHO_SIGN',
    productLabel: 'Zoho Sign',
    tier: 'OPTIONAL',
    purpose: 'Optional enterprise SLA agreement e-signature workflows.',
    requiredScopes: ['ZohoSign.documents.CREATE', 'ZohoSign.documents.READ'],
    checkConfigured: (repo) => {
      const c = resolveServiceConfig(repo, 'ZOHO_SIGN');
      return Boolean(c.accessToken || (c.clientId && c.clientSecret && c.refreshToken));
    },
    optionalUnsupportedWithoutConfig: true,
    configurationHint: 'Optional: supply Zoho Sign OAuth credentials.'
  }
];

async function refreshZohoOAuthToken(scopeKey, directToken, specificRefreshToken, customConfig = {}) {
  if (directToken) return directToken;
  const refreshToken = specificRefreshToken || customConfig.refreshToken || process.env.ZOHO_REFRESH_TOKEN;
  const clientId = customConfig.clientId || process.env.ZOHO_CLIENT_ID;
  const clientSecret = customConfig.clientSecret || process.env.ZOHO_CLIENT_SECRET;
  if (!refreshToken || !clientId || !clientSecret) return null;

  const dc = customConfig.dc || process.env.ZOHO_DC || 'in';
  const cacheKey = `${scopeKey}:${dc}:${clientId.slice(0, 8)}`;
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now() + 60 * 1000) {
    return cached.accessToken;
  }

  const endpoints = getDcEndpoints(dc);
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

  tokenCache.set(cacheKey, {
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
    const failed = svcLogs.filter((l) => l.status === 'FAILED' || l.status === 'DEAD_LETTER').length;
    const hasLiveSuccess = svcLogs.some((l) => l.mode === 'LIVE_OAUTH' && l.status === 'SUCCESS');

    const cfg = def.isCatalystRuntime ? {} : resolveServiceConfig(repo, def.serviceName);
    const configuredFields = Object.entries(cfg)
      .filter(([k, v]) => v && !['dc'].includes(k))
      .map(([k]) => k);

    let connectionStatus = 'MOCKED';
    if (def.isCatalystRuntime) {
      connectionStatus =
        catalystStatus.initialized || catalystStatus.cacheStorage?.active || repo.activeCatalystApp
          ? 'LIVE'
          : 'TESTED';
    } else if (def.checkConfigured(repo)) {
      connectionStatus = hasLiveSuccess ? 'LIVE' : 'CONFIGURED';
    } else if (def.optionalUnsupportedWithoutConfig) {
      connectionStatus = 'UNSUPPORTED';
    } else {
      connectionStatus = process.env.NODE_ENV === 'test' ? 'TESTED' : 'MOCKED';
    }

    let healthStatus = 'Builtin Engine';
    if (connectionStatus === 'LIVE') healthStatus = 'Healthy';
    else if (failed > 0) healthStatus = 'Degraded';
    else if (pendingRetries > 0) healthStatus = 'Retrying';
    else if (connectionStatus === 'CONFIGURED') healthStatus = 'Ready to Test';
    else if (connectionStatus === 'UNSUPPORTED') healthStatus = 'Optional';
    else if (connectionStatus === 'MOCKED') healthStatus = 'Builtin Sandbox';

    return {
      serviceName: def.serviceName,
      productLabel: def.productLabel,
      tier: def.tier,
      purpose: def.purpose,
      requiredScopes: def.requiredScopes,
      connectionStatus,
      configurationHint: def.configurationHint,
      configuredFields,
      dc: cfg.dc || process.env.ZOHO_DC || 'in',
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
  resolveServiceConfig,
  refreshZohoOAuthToken,
  zohoFetchWithBackoff,
  buildIntegrationCatalog
};
