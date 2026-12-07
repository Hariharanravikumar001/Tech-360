'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { zcAuth } = require('@zcatalyst/auth');
const { TechCareRepository } = require('../techcare_api/src/store/repository');
const { runSlaSweep } = require('../techcare_api/src/services/slaEngine');
const auditService = require('../techcare_api/src/services/auditService');

function resolvePersistPath() {
  if (process.env.TECHCARE_DATA_FILE) return process.env.TECHCARE_DATA_FILE;
  const apiDataFile = path.join(__dirname, '..', 'techcare_api', 'data', 'techcare360-db.json');
  if (fs.existsSync(path.dirname(apiDataFile))) return apiDataFile;
  return path.join(os.tmpdir(), 'techcare360-db.json');
}

/**
 * Catalyst Cron Function: evaluates active SLA timers every 5 minutes
 * and triggers 70% technician warnings, 85% manager alerts, and 100% breach escalations.
 *
 * @param {import('./types/cron').CronDetails} _cronDetails
 * @param {import('./types/cron').Context} context
 */
module.exports = async (_cronDetails, context) => {
  try {
    const repo = new TechCareRepository({ persistPath: resolvePersistPath() });
    try {
      const catalystApp = await zcAuth.init(context);
      await repo.attachCatalystApp(catalystApp);
    } catch (_catalystErr) {
      // Local/non-Catalyst execution falls back to shared JSON store
    }

    const triggered = runSlaSweep(repo, auditService, new Date());
    await repo.flushCloudSync();

    console.log(`[sla_monitor_cron] Sweep complete. Events triggered: ${triggered.length}`);
    context.closeWithSuccess();
  } catch (err) {
    console.error('[sla_monitor_cron] Error:', err);
    context.closeWithFailure();
  }
};
