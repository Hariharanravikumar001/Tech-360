'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

async function startTestServer() {
  const { app, repo } = createApp({ persistPath: null });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  return { server, baseUrl, repo };
}

async function loginAs(baseUrl, email, password = 'TechCare@2026') {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  return json.data.token;
}

test('Auth: Google Sign-In logs in existing user, redirects new user to register, and register -> login -> profile works', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Google sign-in for existing user logs in immediately
    const oldGoogle = await fetch(`${baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ananya.eng@techcare360.in', fullName: 'Ananya Rao' })
    });
    assert.equal(oldGoogle.status, 200);
    const oldJson = await oldGoogle.json();
    assert.equal(oldJson.data.status, 'LOGGED_IN');
    assert.ok(oldJson.data.token);
    assert.equal(oldJson.data.user.roleKey, 'technical_engineer');
    assert.equal(oldJson.data.user.passwordHash, undefined);

    // 2. Google sign-in for brand-new user requires registration
    const newGoogle = await fetch(`${baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fresh.engineer@gmail.com', fullName: 'Fresh Engineer' })
    });
    const newGoogleJson = await newGoogle.json();
    assert.equal(newGoogleJson.data.status, 'REGISTRATION_REQUIRED');
    assert.equal(newGoogleJson.data.prefill.email, 'fresh.engineer@gmail.com');

    // 3. Register the new Technical Engineer -> returns redirectTo: '/login'
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Fresh Engineer',
        email: 'fresh.engineer@gmail.com',
        password: 'MyStrongPassword!1',
        roleKey: 'technical_engineer',
        departmentId: 'dept-1',
        skills: ['Networking', 'Kubernetes']
      })
    });
    assert.equal(regRes.status, 201);
    const regJson = await regRes.json();
    assert.equal(regJson.data.redirectTo, '/login');
    assert.equal(regJson.data.user.roleKey, 'technical_engineer');

    // 4. Registered user logs in and updates own profile
    const token = await loginAs(baseUrl, 'fresh.engineer@gmail.com', 'MyStrongPassword!1');
    const profRes = await fetch(`${baseUrl}/auth/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ fullName: 'Fresh Senior Engineer', availability: 'Busy' })
    });
    assert.equal(profRes.status, 200);
    const profJson = await profRes.json();
    assert.equal(profJson.data.user.fullName, 'Fresh Senior Engineer');
    assert.equal(profJson.data.technicianProfile.availability, 'Busy');
  } finally {
    server.close();
  }
});

test('API enforces 401 unauthorized and strict customer organization isolation (403)', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const unauth = await fetch(`${baseUrl}/tickets`);
    assert.equal(unauth.status, 401);

    const acmeToken = await loginAs(baseUrl, 'arjun.patel@acmefinserve.com');

    // Acme customer (org-2) should only see org-2 tickets
    const acmeRes = await fetch(`${baseUrl}/tickets`, {
      headers: { Authorization: `Bearer ${acmeToken}` }
    });
    assert.equal(acmeRes.status, 200);
    const acmeJson = await acmeRes.json();
    assert.ok(acmeJson.data.every((t) => t.organizationId === 'org-2'));

    // Acme customer should NOT see internal technician notes on TC-1041
    const acmeDetailRes = await fetch(`${baseUrl}/tickets/tkt-1041`, {
      headers: { Authorization: `Bearer ${acmeToken}` }
    });
    const acmeDetail = await acmeDetailRes.json();
    assert.ok(acmeDetail.data.ticket.comments.every((c) => !c.isInternal));

    // Acme customer attempting to read NovaMed (org-3) ticket TC-1042 must get 403
    const crossOrg = await fetch(`${baseUrl}/tickets/tkt-1042`, {
      headers: { Authorization: `Bearer ${acmeToken}` }
    });
    assert.equal(crossOrg.status, 403);
    const crossErr = await crossOrg.json();
    assert.equal(crossErr.error.code, 'FORBIDDEN_ORG_ISOLATION');
  } finally {
    server.close();
  }
});

test('Ticket creation integrates Desk ID, SLA, auto-assignment, idempotency, and CRM retry queue', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const novaToken = await loginAs(baseUrl, 'priya.sharma@novamed.io');
    const adminToken = await loginAs(baseUrl, 'hari.admin@techcare360.in');

    const payload = {
      subject: 'Branch VPN disconnects under heavy load',
      description: 'IKEv2 tunnel drops repeatedly at Pune site',
      category: 'Networking',
      subcategory: 'VPN',
      priority: 'High',
      simulateCrmFailure: true
    };

    const first = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${novaToken}`,
        'Idempotency-Key': 'idem-key-001'
      },
      body: JSON.stringify(payload)
    });
    assert.equal(first.status, 201);
    const firstJson = await first.json();
    assert.ok(firstJson.data.ticket.deskTicketId.startsWith('DSK-'));
    assert.equal(firstJson.data.assignment.userId, 'usr-tech-1');
    assert.equal(firstJson.data.crmSync.synced, false);
    assert.ok(firstJson.data.crmSync.queuedLogId);

    // Same idempotency key must return the exact same ticket without creating a duplicate
    const second = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${novaToken}`,
        'Idempotency-Key': 'idem-key-001'
      },
      body: JSON.stringify(payload)
    });
    const secondJson = await second.json();
    assert.equal(secondJson.data.ticket.id, firstJson.data.ticket.id);

    // Super Admin retries the failed CRM integration log
    const retryRes = await fetch(`${baseUrl}/integrations/logs/${firstJson.data.crmSync.queuedLogId}/retry`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(retryRes.status, 200);
    const retryJson = await retryRes.json();
    assert.equal(retryJson.data.status, 'RECOVERED');
  } finally {
    server.close();
  }
});

test('Low CSAT rating automatically triggers manager follow-up alert', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const kineticToken = await loginAs(baseUrl, 'vikram.das@kineticretail.in');
    const mgrToken = await loginAs(baseUrl, 'meera.manager@techcare360.in');

    const csatRes = await fetch(`${baseUrl}/tickets/tkt-1046/csat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${kineticToken}`
      },
      body: JSON.stringify({ rating: 1, comments: 'Took too long to verify IP allowlist.' })
    });
    assert.equal(csatRes.status, 201);
    const csatJson = await csatRes.json();
    assert.equal(csatJson.data.followupCreated, true);

    const mgrNotifRes = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${mgrToken}` }
    });
    const mgrNotifs = await mgrNotifRes.json();
    assert.ok(mgrNotifs.data.some((n) => n.eventType === 'LOW_CSAT_ALERT'));
  } finally {
    server.close();
  }
});

test('Engineering workflow (Problem, RCA, KEDB, Defect) and isolated global search work end-to-end', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const engToken = await loginAs(baseUrl, 'ananya.eng@techcare360.in');
    const custToken = await loginAs(baseUrl, 'arjun.patel@acmefinserve.com');
    const adminToken = await loginAs(baseUrl, 'hari.admin@techcare360.in');

    const prbRes = await fetch(`${baseUrl}/problems`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${engToken}` },
      body: JSON.stringify({ title: 'VPN DPD timeout under packet loss', category: 'Networking', createProjectsTask: true })
    });
    assert.equal(prbRes.status, 201);
    const prbJson = await prbRes.json();
    assert.ok(prbJson.data.projectsTaskId.startsWith('ZPROJ-TSK-'));

    const rcaRes = await fetch(`${baseUrl}/rca`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${engToken}` },
      body: JSON.stringify({
        problemId: prbJson.data.id,
        findings: 'MSS exceeded WAN tunnel MTU',
        fiveWhys: ['Tunnel dropped', 'Fragmentation occurred', 'MSS clamping disabled'],
        correctiveAction: 'Enable MSS clamping 1360'
      })
    });
    assert.equal(rcaRes.status, 201);

    const defRes = await fetch(`${baseUrl}/defects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${engToken}` },
      body: JSON.stringify({
        title: 'MTU clamp ignored on reboot',
        deskTicketId: 'DSK-904811',
        reproSteps: '1. Reboot router 2. Check MSS'
      })
    });
    assert.equal(defRes.status, 201);
    const defJson = await defRes.json();

    const verRes = await fetch(`${baseUrl}/defects/${defJson.data.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${engToken}` },
      body: JSON.stringify({ verificationStatus: 'Verified' })
    });
    assert.equal(verRes.status, 200);
    const verJson = await verRes.json();
    assert.equal(verJson.data.verificationStatus, 'Verified');

    const custSearch = await fetch(`${baseUrl}/search?q=SAML`, {
      headers: { Authorization: `Bearer ${custToken}` }
    });
    const custJson = await custSearch.json();
    assert.equal(custJson.data.incidents.length, 0);
    assert.ok(custJson.data.tickets.every((t) => t.ticketNumber !== 'TC-1045'));

    const dbRes = await fetch(`${baseUrl}/integrations/catalyst-db`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.equal(dbRes.status, 200);
    const dbJson = await dbRes.json();
    assert.equal(dbJson.data.projectName, 'TECH360');
  } finally {
    server.close();
  }
});

test('Enterprise modules (Service Catalogue, Monitoring Alert Correlation, AI Copilot, Public Demo) work end-to-end', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Public demo request & public status
    const demoRes = await fetch(`${baseUrl}/public/demo-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'Riya Shah', email: 'riya@enterprise.in', company: 'Apex Corp' })
    });
    assert.equal(demoRes.status, 201);
    const statusRes = await fetch(`${baseUrl}/public/status`);
    assert.equal(statusRes.status, 200);

    const custToken = await loginAs(baseUrl, 'arjun.patel@acmefinserve.com');
    const mgrToken = await loginAs(baseUrl, 'meera.manager@techcare360.in');
    const engToken = await loginAs(baseUrl, 'ananya.eng@techcare360.in');

    // 2. Customer submits Service Catalogue Request -> Manager approves
    const srRes = await fetch(`${baseUrl}/service-catalogue/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${custToken}` },
      body: JSON.stringify({ catalogItemId: 'cat-7', justification: 'Lost authenticator app' })
    });
    assert.equal(srRes.status, 201);
    const srJson = await srRes.json();

    const appRes = await fetch(`${baseUrl}/service-catalogue/requests/${srJson.data.id}/decision`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${mgrToken}` },
      body: JSON.stringify({ decision: 'Approved' })
    });
    assert.equal(appRes.status, 200);
    const appJson = await appRes.json();
    assert.equal(appJson.data.status, 'Fulfilled');

    // 3. Engineer converts correlated alert group to an Incident
    const convRes = await fetch(`${baseUrl}/monitoring/alerts/alt-2/convert-incident`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${engToken}` }
    });
    assert.equal(convRes.status, 201);
    const convJson = await convRes.json();
    assert.ok(convJson.data.incident.incidentCode.startsWith('INC-'));

    // 4. Engineer queries AI Support Copilot for HTTP 500
    const aiRes = await fetch(`${baseUrl}/ai/copilot`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${engToken}` },
      body: JSON.stringify({ query: 'Customer receives HTTP 500 error on invoice callback' })
    });
    assert.equal(aiRes.status, 200);
    const aiJson = await aiRes.json();
    assert.ok(aiJson.data.advisoryDisclaimer.includes('verified'));
    assert.ok(aiJson.data.investigationChecklist.length >= 3);
  } finally {
    server.close();
  }
});

test('Catalyst Auth header X-TechCare-Token and CatalystStoreBridge cache round-trip work across all collections', async () => {
  const { server, baseUrl, repo } = await startTestServer();
  try {
    const adminToken = await loginAs(baseUrl, 'hari.admin@techcare360.in');
    const dbStatusRes = await fetch(`${baseUrl}/integrations/catalyst-db`, {
      headers: { 'X-TechCare-Token': adminToken }
    });
    assert.equal(dbStatusRes.status, 200);
    const dbStatusJson = await dbStatusRes.json();
    assert.equal(dbStatusJson.data.expectedTables.length, 19);
    assert.ok(dbStatusJson.data.recordCounts.assets >= 4);

    // Mock Catalyst Cache segment to verify chunked gzip persistence round-trip
    const kv = new Map();
    const fakeSegment = {
      segmentName: 'Default',
      async put(k, v) {
        kv.set(k, v);
        return { cache_name: k, cache_value: v };
      },
      async update(k, v) {
        kv.set(k, v);
        return { cache_name: k, cache_value: v };
      },
      async getValue(k) {
        if (!kv.has(k)) throw new Error('Key not found');
        return kv.get(k);
      }
    };
    repo.catalystBridge._resolvedSegment = fakeSegment;
    repo.catalystBridge.cacheSegmentName = 'Default';
    repo.state.lastUpdatedAt = new Date().toISOString();

    const saveRes = await repo.catalystBridge.saveStateToCache({}, repo.state);
    assert.equal(saveRes.saved, true);
    assert.ok(saveRes.chunks >= 1);

    const hydrated = await repo.catalystBridge.loadStateFromCache({});
    assert.ok(hydrated);
    assert.equal(hydrated.tickets.length, repo.state.tickets.length);
    assert.equal(hydrated.assets.length, repo.state.assets.length);
    assert.equal(hydrated.users.length, repo.state.users.length);
  } finally {
    server.close();
  }
});
