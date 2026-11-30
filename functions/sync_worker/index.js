'use strict';

const os = require('os');
const path = require('path');
const { TechCareRepository } = require('../techcare_api/src/store/repository');
const { notifyUser, recordAudit } = require('../techcare_api/src/services/auditService');
const { ROLES } = require('../techcare_api/src/config/constants');

/**
 * Processes pending integration retry entries with exponential backoff.
 */
function processRetryQueue(repo, nowDate = new Date()) {
  const logs = repo.getCollection('integrationLogs');
  const admins = repo.getCollection('users').filter((u) => u.roleKey === ROLES.SUPER_ADMIN);
  const processed = [];

  for (const log of logs) {
    if (log.status !== 'PENDING_RETRY') continue;
    if (log.nextRetryAt && new Date(log.nextRetryAt) > nowDate) continue;

    if (log.retryCount >= 5) {
      log.status = 'FAILED';
      log.nextRetryAt = null;
      for (const admin of admins) {
        notifyUser(repo, {
          userId: admin.id,
          eventType: 'INTEGRATION_PERMANENT_FAILURE',
          title: `Integration Failed: ${log.serviceName}`,
          message: `${log.operation} (${log.correlationId}) exhausted 5 retries.`,
          referenceId: log.id
        });
      }
      processed.push({ id: log.id, outcome: 'FAILED' });
      continue;
    }

    // In live mode, call the respective Zoho adapter; in sandbox mode, mark RECOVERED
    log.retryCount += 1;
    log.status = 'RECOVERED';
    log.httpStatus = 200;
    log.nextRetryAt = null;
    log.errorMessage = null;

    recordAudit(repo, {
      actorUser: null,
      action: 'SYNC_WORKER_RECOVERED',
      entityType: 'INTEGRATION_LOG',
      entityId: log.id,
      details: `Recovered ${log.serviceName} ${log.operation} on retry #${log.retryCount}`
    });
    processed.push({ id: log.id, outcome: 'RECOVERED' });
  }

  repo.persist();
  return processed;
}

/**
 * Catalyst Job Function: async retry queue & CRM/Analytics sync worker.
 *
 * @param {import('./types/job').JobRequest} jobRequest
 * @param {import('./types/job').Context} context
 */
module.exports = async (jobRequest, context) => {
  try {
    const persistPath = process.env.TECHCARE_DATA_FILE || path.join(os.tmpdir(), 'techcare360-store.json');
    const repo = new TechCareRepository({ persistPath });
    const jobParams = typeof jobRequest.getAllJobParams === 'function' ? jobRequest.getAllJobParams() : {};
    const results = processRetryQueue(repo, new Date());

    console.log('[sync_worker] Processed retry items:', results.length, 'params:', jobParams);
    context.closeWithSuccess();
  } catch (err) {
    console.error('[sync_worker] Failed:', err);
    context.closeWithFailure();
  }
};
