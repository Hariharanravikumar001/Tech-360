'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { createInitialSeed } = require('./seedData');
const { CatalystStoreBridge } = require('./catalystBridge');
const { hashPassword } = require('../utils/cryptoAuth');
const { normalizeRoleKey, ROLES } = require('../config/constants');

function normalizeUsers(state) {
  const base = createInitialSeed();
  const fallbackHash = hashPassword('TechCare@2026');
  const existingUsers = state.users || [];
  for (const u of existingUsers) {
    if (!u.passwordHash) u.passwordHash = fallbackHash;
    if (!u.authProvider) u.authProvider = 'local';
    if (u.emailVerified === undefined) u.emailVerified = true;
    const normalized = normalizeRoleKey(u.roleKey);
    if (normalized) u.roleKey = normalized;
  }
  // Ensure Customer Success Exec & Finance Exec demo accounts are available if upgrading from 6-role seed
  for (const seedUser of base.users) {
    if (!existingUsers.some((u) => u.email.toLowerCase() === seedUser.email.toLowerCase())) {
      existingUsers.push(seedUser);
    }
  }
  // Backfill any newly added collections without overwriting user data
  for (const [key, val] of Object.entries(base)) {
    if (state[key] === undefined) {
      state[key] = val;
    } else if (Array.isArray(val) && key === 'supportPlaybooks' && state[key].length === 0) {
      state[key] = val;
    }
  }
  // Update audit actorRole if legacy key
  for (const aud of state.auditLogs || []) {
    const norm = normalizeRoleKey(aud.actorRole);
    if (norm) aud.actorRole = norm;
  }
  // Ensure fallback role valid
  if (!state.counters) state.counters = { ...base.counters };
  state.users = existingUsers;
  return state;
}

class TechCareRepository {
  constructor(options = {}) {
    // Pass persistPath: null explicitly in unit tests for clean in-memory isolation
    this.persistPath =
      options.persistPath !== undefined
        ? options.persistPath
        : process.env.TECHCARE_DATA_FILE || path.join(__dirname, '..', '..', 'data', 'techcare360-db.json');
    this.tmpFallbackPath = this.persistPath ? path.join(os.tmpdir(), 'techcare360-db.json') : null;
    this.mode = process.env.DATA_STORE_MODE || 'local';
    this.catalystBridge = new CatalystStoreBridge();
    this.activeCatalystApp = null;
    this._cloudHydrated = false;
    this._hydrationPromise = null;
    this._pendingCloudSyncs = new Set();
    this.state = this._loadInitialState();
  }

  _tryReadJson(filePath) {
    if (!filePath || !fs.existsSync(filePath)) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return normalizeUsers(parsed);
    } catch (_err) {
      return null;
    }
  }

  _loadInitialState() {
    const primary = this._tryReadJson(this.persistPath);
    if (primary) return primary;

    const tmpSaved = this._tryReadJson(this.tmpFallbackPath);
    if (tmpSaved) return tmpSaved;

    const seed = createInitialSeed();
    if (this.persistPath) {
      this._writeDisk(seed);
    }
    return seed;
  }

  _writeDisk(data) {
    const json = JSON.stringify(data, null, 2);
    for (const target of [this.persistPath, this.tmpFallbackPath]) {
      if (!target) continue;
      try {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, json, 'utf8');
        return;
      } catch (_err) {
        // Primary app directory may be read-only in serverless containers; try tmp fallback
      }
    }
  }

  async attachCatalystApp(catalystApp) {
    if (!catalystApp) return;
    this.activeCatalystApp = catalystApp;

    if (this._cloudHydrated) return;
    if (this._hydrationPromise) return this._hydrationPromise;

    this._hydrationPromise = (async () => {
      try {
        const [, cachedState] = await Promise.all([
          this.catalystBridge.discoverTables(catalystApp).catch(() => []),
          this.catalystBridge.loadStateFromCache(catalystApp).catch(() => null)
        ]);

        if (cachedState && typeof cachedState === 'object') {
          const base = createInitialSeed();
          const merged = normalizeUsers({ ...base, ...cachedState });
          if (!this.state.lastUpdatedAt || (merged.lastUpdatedAt && merged.lastUpdatedAt >= this.state.lastUpdatedAt)) {
            this.state = merged;
            if (this.persistPath) this._writeDisk(this.state);
          }
        } else {
          // Seed initial project state into Catalyst Cache on first cloud request
          await this.catalystBridge.saveStateToCache(catalystApp, this.state);
        }
        this._cloudHydrated = true;
      } finally {
        this._hydrationPromise = null;
      }
    })();

    return this._hydrationPromise;
  }

  _trackCloudPromise(promise) {
    if (!promise || typeof promise.then !== 'function') return promise;
    this._pendingCloudSyncs.add(promise);
    promise.finally(() => {
      this._pendingCloudSyncs.delete(promise);
    });
    return promise;
  }

  hasPendingCloudSync() {
    return this._pendingCloudSyncs.size > 0;
  }

  async flushCloudSync(timeoutMs = 3000) {
    if (this._pendingCloudSyncs.size === 0) return;
    const pending = Promise.allSettled([...this._pendingCloudSyncs]);
    const timeout = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    await Promise.race([pending, timeout]);
  }

  persist(syncHint = null) {
    this.state.lastUpdatedAt = new Date().toISOString();
    if (this.persistPath) {
      this._writeDisk(this.state);
    }

    if (!this.activeCatalystApp) {
      return Promise.resolve({ synced: false });
    }

    const cacheWrite = this._trackCloudPromise(
      this.catalystBridge.saveStateToCache(this.activeCatalystApp, this.state)
    );

    if (syncHint) {
      const rowWrite = this._trackCloudPromise(
        this.catalystBridge.syncRow(
          this.activeCatalystApp,
          syncHint.table,
          syncHint.row,
          syncHint.uniqueKey || null
        )
      );
      return Promise.all([cacheWrite, rowWrite]).then(([cacheRes, rowRes]) => ({
        ...rowRes,
        cacheSaved: Boolean(cacheRes && cacheRes.saved)
      }));
    }

    return cacheWrite.then((cacheRes) => ({ synced: Boolean(cacheRes && cacheRes.saved), cacheRes }));
  }

  reset() {
    this.state = createInitialSeed();
    this.persist();
  }

  nextTicketNumber() {
    this.state.counters.ticketNum += 1;
    const num = this.state.counters.ticketNum;
    this.persist();
    return {
      ticketNumber: `TC-${num}`,
      deskTicketId: `DSK-${904000 + num}`,
      id: `tkt-${num}`
    };
  }

  nextIncidentCode() {
    this.state.counters.incidentNum += 1;
    const n = String(this.state.counters.incidentNum).padStart(3, '0');
    this.persist();
    return { id: `inc-${this.state.counters.incidentNum}`, incidentCode: `INC-2026-${n}` };
  }

  nextProblemCode() {
    this.state.counters.problemNum += 1;
    const n = String(this.state.counters.problemNum).padStart(3, '0');
    this.persist();
    return { id: `prb-${this.state.counters.problemNum}`, problemCode: `PRB-2026-${n}` };
  }

  nextKedbCode() {
    this.state.counters.kedbNum += 1;
    const n = String(this.state.counters.kedbNum).padStart(3, '0');
    this.persist();
    return { id: `kedb-${this.state.counters.kedbNum}`, errorCode: `KEDB-${n}` };
  }

  nextChangeCode() {
    this.state.counters.changeNum += 1;
    const n = String(this.state.counters.changeNum).padStart(3, '0');
    this.persist();
    return { id: `chg-${this.state.counters.changeNum}`, changeCode: `CHG-2026-${n}` };
  }

  getCollection(name) {
    if (!this.state[name]) {
      this.state[name] = [];
    }
    return this.state[name];
  }

  findUserById(userId) {
    return this.state.users.find((u) => u.id === userId) || null;
  }

  findUserByEmail(email) {
    if (!email) return null;
    const lower = String(email).toLowerCase();
    return this.state.users.find((u) => u.email.toLowerCase() === lower) || null;
  }

  findOrganizationById(orgId) {
    return this.state.organizations.find((o) => o.id === orgId) || null;
  }

  findTicketByIdOrNumber(idOrNumber) {
    return (
      this.state.tickets.find(
        (t) => t.id === idOrNumber || t.deskTicketId === idOrNumber || t.ticketNumber === idOrNumber
      ) || null
    );
  }
}

module.exports = {
  TechCareRepository
};
