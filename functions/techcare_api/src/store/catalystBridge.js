'use strict';

const zlib = require('zlib');
const { Datastore } = require('@zcatalyst/datastore');
const { UserManagement } = require('@zcatalyst/auth');
const { Cache } = require('@zcatalyst/cache');
const { ZCQL } = require('@zcatalyst/zcql');

const CACHE_MANIFEST_KEY = 'tc360_v2_manifest';
const CACHE_CHUNK_PREFIX = 'tc360_v2_c';
const CACHE_CHUNK_SIZE = 8000;

/**
 * Declarative table schemas used by both Data Store write-through and CSV schema export.
 * Keys are Catalyst Data Store table names.
 */
const DATASTORE_SCHEMAS = {
  organizations: {
    stateKey: 'organizations',
    uniqueField: 'orgCode',
    columns: ['orgCode', 'name', 'domain', 'tier', 'status', 'timezone', 'crmAccountId', 'healthScore']
  },
  app_users: {
    stateKey: 'users',
    uniqueField: 'email',
    columns: ['catalystZuid', 'email', 'fullName', 'roleKey', 'organizationId', 'departmentId', 'status']
  },
  sla_policies: {
    stateKey: 'slaPolicies',
    uniqueField: 'policyName',
    columns: ['policyName', 'organizationId', 'priority', 'firstResponseMins', 'resolutionMins', 'isActive']
  },
  sla_tracking: {
    stateKey: 'tickets',
    uniqueField: 'ticketNumber',
    columns: [
      'deskTicketId',
      'ticketNumber',
      'organizationId',
      'subject',
      'category',
      'severityLevel',
      'ticketStatus',
      'breached'
    ]
  },
  incidents: {
    stateKey: 'incidents',
    uniqueField: 'incidentCode',
    columns: ['incidentCode', 'title', 'severity', 'isMajor', 'status', 'affectedService', 'ownerUserId', 'createdAt']
  },
  problems: {
    stateKey: 'problems',
    uniqueField: 'problemCode',
    columns: ['problemCode', 'title', 'category', 'status', 'rootCause', 'workaround', 'permanentSolution', 'projectsTaskId']
  },
  known_errors: {
    stateKey: 'knownErrors',
    uniqueField: 'errorCode',
    columns: ['errorCode', 'title', 'symptoms', 'workaround', 'permanentFix', 'status']
  },
  defects: {
    stateKey: 'defects',
    uniqueField: 'id',
    columns: ['id', 'problemId', 'deskTicketId', 'title', 'projectsTaskId', 'verificationStatus', 'createdAt']
  },
  escalations: {
    stateKey: 'escalations',
    uniqueField: 'id',
    columns: ['id', 'deskTicketId', 'ticketNumber', 'organizationId', 'level', 'triggerSource', 'reason', 'status', 'createdAt']
  },
  service_requests: {
    stateKey: 'serviceRequests',
    uniqueField: 'requestNumber',
    columns: ['requestNumber', 'catalogItemId', 'title', 'service', 'requesterUserId', 'organizationId', 'status', 'approvedBy', 'createdAt']
  },
  assets: {
    stateKey: 'assets',
    uniqueField: 'assetTag',
    columns: ['assetTag', 'organizationId', 'deviceType', 'modelName', 'serialNumber', 'osVersion', 'ownerName', 'warrantyExpiry', 'lifecycleStage', 'status']
  },
  customer_environments: {
    stateKey: 'customerEnvironments',
    uniqueField: 'id',
    columns: ['id', 'organizationId', 'envName', 'osVersion', 'browserVersion', 'appVersion', 'lastMaintenanceAt']
  },
  change_requests: {
    stateKey: 'changeRequests',
    uniqueField: 'changeCode',
    columns: ['changeCode', 'title', 'changeType', 'requesterId', 'approvalStatus', 'scheduledWindow', 'rollbackPlan', 'createdAt']
  },
  automation_rules: {
    stateKey: 'automationRules',
    uniqueField: 'id',
    columns: ['id', 'name', 'triggerEvent', 'conditionSummary', 'actionSummary', 'isActive', 'executionCount']
  },
  vendors: {
    stateKey: 'vendors',
    uniqueField: 'id',
    columns: ['id', 'name', 'serviceProvided', 'slaTargetPercent', 'currentUptimePercent', 'contractExpiry', 'status']
  },
  bcdr_plans: {
    stateKey: 'bcdrPlans',
    uniqueField: 'planCode',
    columns: ['planCode', 'serviceName', 'rpoMins', 'rtoMins', 'lastBackupStatus', 'nextDrillDate', 'owner']
  },
  devops_releases: {
    stateKey: 'devopsReleases',
    uniqueField: 'id',
    columns: ['id', 'version', 'service', 'deployedAt', 'status', 'linkedDefectCount', 'rollbackAvailable']
  },
  audit_logs: {
    stateKey: 'auditLogs',
    uniqueField: 'auditId',
    columns: ['auditId', 'actorId', 'actorRole', 'actionName', 'entityType', 'entityId', 'details']
  },
  integration_logs: {
    stateKey: 'integrationLogs',
    uniqueField: 'logId',
    columns: ['logId', 'serviceName', 'operationName', 'correlationId', 'httpStatus', 'logStatus', 'retryCount']
  },
  diagnostic_runs: {
    stateKey: 'diagnosticRuns',
    uniqueField: 'id',
    columns: ['id', 'ticketId', 'ticketNumber', 'category', 'title', 'targetEndpointOrHost', 'findingsSummary', 'runByUserId', 'createdAt']
  },
  support_playbooks: {
    stateKey: 'supportPlaybooks',
    uniqueField: 'code',
    columns: ['code', 'category', 'title', 'escalationCriteria']
  },
  service_invoices: {
    stateKey: 'serviceInvoices',
    uniqueField: 'invoiceNumber',
    columns: ['invoiceNumber', 'booksInvoiceId', 'organizationId', 'totalPaise', 'currency', 'invoiceStatus', 'isCustomerVisible']
  },
  subscription_plans: {
    stateKey: 'subscriptionPlans',
    uniqueField: 'planCode',
    columns: ['planCode', 'name', 'monthlyPricePaise', 'annualPricePaise', 'currency', 'ticketQuotaMonthly', 'isActive']
  },
  subscription_mappings: {
    stateKey: 'subscriptionMappings',
    uniqueField: 'organizationId',
    columns: ['organizationId', 'planCode', 'billingCycle', 'status', 'totalPaise', 'zohoBillingSubscriptionId']
  },
  payment_event_mappings: {
    stateKey: 'paymentEvents',
    uniqueField: 'eventRef',
    columns: ['eventRef', 'organizationId', 'sourceSystem', 'billingPeriod', 'totalPaise', 'paymentStatus', 'externalInvoiceId']
  },
  webhook_events: {
    stateKey: 'webhookEvents',
    uniqueField: 'dedupKey',
    columns: ['dedupKey', 'sourceName', 'eventId', 'eventType', 'processedAt']
  },
  support_channel_events: {
    stateKey: 'channelEvents',
    uniqueField: 'id',
    columns: ['id', 'channel', 'externalRef', 'organizationId', 'contactEmail', 'status', 'linkedTicketNumber', 'createdAt']
  },
  sync_checkpoints: {
    stateKey: 'syncCheckpoints',
    uniqueField: 'id',
    columns: ['id', 'serviceName', 'entityType', 'lastSyncedAt', 'recordsSynced', 'cursor', 'status']
  },
  workflow_execution_logs: {
    stateKey: 'workflowExecutionLogs',
    uniqueField: 'id',
    columns: ['id', 'ruleId', 'ruleName', 'triggerEvent', 'entityRef', 'outcome', 'executedAt']
  },
  customer_report_jobs: {
    stateKey: 'customerReportJobs',
    uniqueField: 'id',
    columns: ['id', 'organizationId', 'reportType', 'periodLabel', 'status', 'generatedBy', 'createdAt']
  },
  csat_submissions: {
    stateKey: 'feedback',
    uniqueField: 'id',
    columns: ['id', 'ticketId', 'ticketNumber', 'organizationId', 'rating', 'comments', 'followupCreated', 'createdAt']
  },
  notification_jobs: {
    stateKey: 'notifications',
    uniqueField: 'id',
    columns: ['id', 'userId', 'channel', 'eventType', 'title', 'isRead', 'createdAt']
  },
  remote_session_metadata: {
    stateKey: 'remoteSessions',
    uniqueField: 'assistSessionId',
    columns: ['assistSessionId', 'deskTicketId', 'ticketNumber', 'status', 'customerConsented', 'consentedAt', 'createdAt']
  }
};

function sanitizeDatastoreValue(val) {
  if (val === undefined || val === null) return '';
  if (typeof val === 'boolean' || typeof val === 'number') return val;
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function projectRowForTable(tableName, record) {
  const schema = DATASTORE_SCHEMAS[tableName];
  if (!schema) return record;
  const normalized = {
    ...record,
    severityLevel: record.severityLevel || record.priority,
    ticketStatus: record.ticketStatus || record.status,
    auditId: record.auditId || record.id,
    actionName: record.actionName || record.action,
    logId: record.logId || record.id,
    operationName: record.operationName || record.operation,
    logStatus: record.logStatus || record.status,
    invoiceStatus: record.invoiceStatus || record.status,
    totalPaise: record.totalPaise !== undefined ? record.totalPaise : Math.round((Number(record.amount) || 0) * 100)
  };
  const payload = {};
  for (const col of schema.columns) {
    payload[col] = sanitizeDatastoreValue(normalized[col]);
  }
  return payload;
}

/**
 * Bridges TechCare 360 state with Zoho Catalyst Cache (always-available cloud persistence),
 * Zoho Catalyst Authentication (UserManagement), and Zoho Catalyst Data Store tables.
 */
class CatalystStoreBridge {
  constructor() {
    this.availableTables = new Set();
    this.lastSyncAt = null;
    this.lastCacheSyncAt = null;
    this.lastCacheHydratedAt = null;
    this.cacheSegmentName = null;
    this.cacheChunkCount = 0;
    this.cacheWriteCount = 0;
    this.lastCacheError = null;
    this.lastError = null;
    this.syncedRowCount = 0;
    this.authUsersSynced = 0;
    this.initialized = false;
    this.rowIdMap = new Map();
    this.knownCacheKeys = new Set();
    this._resolvedSegment = null;
    this._cacheWriteQueue = Promise.resolve();
  }

  async _getCacheSegment(catalystApp) {
    if (!catalystApp) return null;
    if (this._resolvedSegment) return this._resolvedSegment;
    const cache = new Cache(catalystApp);
    try {
      const segments = await cache.getAllSegment();
      if (Array.isArray(segments) && segments.length > 0) {
        const preferred =
          segments.find((s) => String(s.segmentName || '').toLowerCase() === 'default') || segments[0];
        this._resolvedSegment = preferred;
        this.cacheSegmentName = preferred.segmentName || preferred.id || 'Default';
        return preferred;
      }
    } catch (_err) {
      // Fallback to Catalyst default segment handle (/cache)
    }
    const defaultSeg = cache.segment();
    this._resolvedSegment = defaultSeg;
    this.cacheSegmentName = 'Default';
    return defaultSeg;
  }

  async _upsertCacheKey(segment, key, value) {
    if (this.knownCacheKeys.has(key)) {
      try {
        return await segment.update(key, value);
      } catch (_err) {
        this.knownCacheKeys.delete(key);
      }
    }
    try {
      const created = await segment.put(key, value);
      this.knownCacheKeys.add(key);
      return created;
    } catch (_putErr) {
      const updated = await segment.update(key, value);
      this.knownCacheKeys.add(key);
      return updated;
    }
  }

  async saveStateToCache(catalystApp, state) {
    if (!catalystApp || !state) return { saved: false, reason: 'NO_CATALYST_CONTEXT' };

    const task = this._cacheWriteQueue.then(async () => {
      try {
        const segment = await this._getCacheSegment(catalystApp);
        if (!segment) return { saved: false, reason: 'NO_CACHE_SEGMENT' };

        const serialized = JSON.stringify(state);
        const compressed = zlib.gzipSync(Buffer.from(serialized, 'utf8')).toString('base64');
        const chunks = [];
        for (let i = 0; i < compressed.length; i += CACHE_CHUNK_SIZE) {
          chunks.push(compressed.slice(i, i + CACHE_CHUNK_SIZE));
        }

        await Promise.all(
          chunks.map((chunk, idx) => this._upsertCacheKey(segment, `${CACHE_CHUNK_PREFIX}${idx}`, chunk))
        );

        const manifest = JSON.stringify({
          version: 1,
          encoding: 'gzip+base64',
          chunks: chunks.length,
          updatedAt: state.lastUpdatedAt || new Date().toISOString()
        });
        await this._upsertCacheKey(segment, CACHE_MANIFEST_KEY, manifest);

        this.cacheChunkCount = chunks.length;
        this.cacheWriteCount += 1;
        this.lastCacheSyncAt = new Date().toISOString();
        this.lastSyncAt = this.lastCacheSyncAt;
        this.lastCacheError = null;
        return { saved: true, chunks: chunks.length, segmentName: this.cacheSegmentName };
      } catch (err) {
        this.lastCacheError = err.message;
        return { saved: false, error: err.message };
      }
    });

    this._cacheWriteQueue = task.catch(() => {});
    return task;
  }

  async loadStateFromCache(catalystApp) {
    if (!catalystApp) return null;
    try {
      const segment = await this._getCacheSegment(catalystApp);
      if (!segment) return null;

      const rawManifest = await segment.getValue(CACHE_MANIFEST_KEY);
      if (!rawManifest) return null;
      this.knownCacheKeys.add(CACHE_MANIFEST_KEY);

      const manifest = JSON.parse(rawManifest);
      const count = Number(manifest.chunks || 0);
      if (!count || count < 1) return null;

      const chunkValues = await Promise.all(
        Array.from({ length: count }, (_, idx) => {
          const key = `${CACHE_CHUNK_PREFIX}${idx}`;
          this.knownCacheKeys.add(key);
          return segment.getValue(key);
        })
      );
      if (chunkValues.some((v) => typeof v !== 'string' || !v.length)) return null;

      const buffer = Buffer.from(chunkValues.join(''), 'base64');
      const jsonStr = zlib.gunzipSync(buffer).toString('utf8');
      const parsed = JSON.parse(jsonStr);

      this.cacheChunkCount = count;
      this.lastCacheHydratedAt = new Date().toISOString();
      this.lastCacheError = null;
      return parsed;
    } catch (err) {
      const msg = String(err.message || '');
      // Fresh project with no saved key yet is expected
      if (!msg.toLowerCase().includes('not found') && !msg.toLowerCase().includes('no such')) {
        this.lastCacheError = msg;
      }
      return null;
    }
  }

  async discoverTables(catalystApp) {
    if (!catalystApp) return [];
    try {
      const ds = new Datastore(catalystApp);
      const tables = await ds.getAllTables();
      this.availableTables = new Set(
        tables
          .map((t) => {
            const json = typeof t.toJSON === 'function' ? t.toJSON() : null;
            return String(
              t.table_name ||
                t.name ||
                (t._tableDetails && t._tableDetails.table_name) ||
                (t.table_details && t.table_details.table_name) ||
                (json && (json.table_name || json.name)) ||
                ''
            ).toLowerCase();
          })
          .filter(Boolean)
      );
      this.initialized = this.availableTables.size > 0;
      this.lastError = null;
      return [...this.availableTables];
    } catch (err) {
      this.lastError = err.message;
      return [];
    }
  }

  async registerAuthUser(catalystApp, user) {
    if (!catalystApp || !user || !user.email) return { synced: false, reason: 'NO_CATALYST_CONTEXT' };
    try {
      const userMgmt = new UserManagement(catalystApp);
      const parts = String(user.fullName || user.email.split('@')[0]).trim().split(/\s+/);
      const firstName = parts[0] || 'User';
      const lastName = parts.slice(1).join(' ') || 'TechCare';
      const created = await userMgmt.registerUser(
        { platform_type: 'web' },
        {
          email_id: user.email,
          first_name: firstName,
          last_name: lastName
        }
      );
      this.authUsersSynced += 1;
      this.lastSyncAt = new Date().toISOString();
      return { synced: true, catalystUser: created };
    } catch (err) {
      this.lastError = err.message;
      return { synced: false, error: err.message };
    }
  }

  async syncRow(catalystApp, tableName, rowPayload, uniqueKey = null) {
    if (!catalystApp) return { synced: false, reason: 'NO_CATALYST_CONTEXT' };
    if (!this.initialized) {
      await this.discoverTables(catalystApp);
    }
    const lowerTable = String(tableName || '').toLowerCase();
    if (!this.availableTables.has(lowerTable)) {
      return { synced: false, reason: `TABLE_${lowerTable.toUpperCase()}_NOT_CREATED_IN_CONSOLE` };
    }

    try {
      const ds = new Datastore(catalystApp);
      const table = ds.table(lowerTable);
      const schema = DATASTORE_SCHEMAS[lowerTable];
      const cacheKey = uniqueKey ? `${lowerTable}:${uniqueKey}` : null;
      let existingRowId = rowPayload.ROWID || (cacheKey ? this.rowIdMap.get(cacheKey) : null);

      if (!existingRowId && uniqueKey && schema && schema.uniqueField) {
        try {
          const zcql = new ZCQL(catalystApp);
          const safeVal = String(uniqueKey).replace(/'/g, "''");
          const rows = await zcql.executeZCQLQuery(
            `SELECT ROWID FROM ${lowerTable} WHERE ${schema.uniqueField} = '${safeVal}' LIMIT 1`
          );
          if (Array.isArray(rows) && rows.length > 0) {
            const match = rows[0][lowerTable] || rows[0];
            if (match && match.ROWID) {
              existingRowId = match.ROWID;
              if (cacheKey) this.rowIdMap.set(cacheKey, existingRowId);
            }
          }
        } catch (_zcqlErr) {
          // ZCQL lookup is best-effort; fallback to insert if table/index query is unavailable
        }
      }

      const cleanPayload = projectRowForTable(lowerTable, rowPayload);

      if (existingRowId) {
        const updated = await table.updateRow({ ...cleanPayload, ROWID: existingRowId });
        this.syncedRowCount += 1;
        this.lastSyncAt = new Date().toISOString();
        return { synced: true, row: updated };
      }

      const inserted = await table.insertRow(cleanPayload);
      if (cacheKey && inserted && inserted.ROWID) {
        this.rowIdMap.set(cacheKey, inserted.ROWID);
      }
      this.syncedRowCount += 1;
      this.lastSyncAt = new Date().toISOString();
      return { synced: true, row: inserted };
    } catch (err) {
      this.lastError = err.message;
      return { synced: false, error: err.message };
    }
  }

  async syncSnapshot(catalystApp, state) {
    if (!catalystApp) return { synced: 0, tables: [], cacheSaved: false };
    const cacheResult = await this.saveStateToCache(catalystApp, state);
    const tables = await this.discoverTables(catalystApp);
    if (tables.length === 0) {
      return { synced: 0, tables: [], cacheSaved: Boolean(cacheResult.saved) };
    }

    const rowSpecs = [];
    for (const [tableName, schema] of Object.entries(DATASTORE_SCHEMAS)) {
      if (!this.availableTables.has(tableName)) continue;
      const records = Array.isArray(state[schema.stateKey]) ? state[schema.stateKey] : [];
      for (const record of records) {
        const uniqueVal = record[schema.uniqueField] || record.id || null;
        rowSpecs.push({ tableName, record, uniqueVal });
      }
    }

    let synced = 0;
    const batchSize = 2;
    for (let i = 0; i < rowSpecs.length; i += batchSize) {
      const slice = rowSpecs.slice(i, i + batchSize);
      const batchRes = await Promise.all(
        slice.map((item) => this.syncRow(catalystApp, item.tableName, item.record, item.uniqueVal))
      );
      synced += batchRes.filter((r) => r.synced).length;
    }
    return { synced, tables, cacheSaved: Boolean(cacheResult.saved) };
  }

  getStatus() {
    return {
      initialized: this.initialized,
      availableTables: [...this.availableTables],
      expectedTables: Object.keys(DATASTORE_SCHEMAS),
      syncedRowCount: this.syncedRowCount,
      authUsersSynced: this.authUsersSynced,
      lastSyncAt: this.lastSyncAt,
      lastError: this.lastError,
      cacheStorage: {
        active: Boolean(this.lastCacheSyncAt || this.lastCacheHydratedAt),
        segmentName: this.cacheSegmentName,
        chunkCount: this.cacheChunkCount,
        writeCount: this.cacheWriteCount,
        lastCacheSyncAt: this.lastCacheSyncAt,
        lastCacheHydratedAt: this.lastCacheHydratedAt,
        lastCacheError: this.lastCacheError
      }
    };
  }
}

module.exports = {
  CatalystStoreBridge,
  DATASTORE_SCHEMAS
};
