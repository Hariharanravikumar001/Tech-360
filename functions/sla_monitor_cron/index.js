'use strict';

const os = require('os');
const path = require('path');
const { TechCareRepository } = require('../techcare_api/src/store/repository');
const { runSlaSweep } = require('../techcare_api/src/services/slaEngine');
const auditService = require('../techcare_api/src/services/auditService');

/**
 * Catalyst Cron Function: evaluates active SLA timers every 5 minutes
 * and triggers 70% technician warnings, 85% manager alerts, and 100% breach escalations.
 *
 * @param {import('./types/cron').CronDetails} _cronDetails
 * @param {import('./types/cron').Context} context
 */
module.exports = async (_cronDetails, context) => {
  try {
    const persistPath = process.env.TECHCARE_DATA_FILE || path.join(os.tmpdir(), 'techcare360-store.json');
    const repo = new TechCareRepository({ persistPath });
    const triggered = runSlaSweep(repo, auditService, new Date());

    console.log(`[sla_monitor_cron] Sweep complete. Events triggered: ${triggered.length}`);
    context.closeWithSuccess();
  } catch (err) {
    console.error('[sla_monitor_cron] Error:', err);
    context.closeWithFailure();
  }
};
