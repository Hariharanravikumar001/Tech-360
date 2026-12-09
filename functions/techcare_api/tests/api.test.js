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
  const prevDemoAuth = process.env.ALLOW_DEMO_AUTH;
  const prevOpenStaff = process.env.ALLOW_OPEN_STAFF_REGISTRATION;
  process.env.ALLOW_DEMO_AUTH = 'true';
  process.env.ALLOW_OPEN_STAFF_REGISTRATION = 'true';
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
    assert.equal(oldJson.data.user.roleKey, 'support_engineer_l2');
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
    assert.equal(regJson.data.user.roleKey, 'support_engineer_l2');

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
    if (prevDemoAuth === undefined) delete process.env.ALLOW_DEMO_AUTH;
    else process.env.ALLOW_DEMO_AUTH = prevDemoAuth;
    if (prevOpenStaff === undefined) delete process.env.ALLOW_OPEN_STAFF_REGISTRATION;
    else process.env.ALLOW_OPEN_STAFF_REGISTRATION = prevOpenStaff;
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
    assert.equal(dbStatusJson.data.expectedTables.length, 33);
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

test('Security & RBAC hardening: blocks unverified Google login, blocks public super_admin registration, sanitizes user patch, and keeps management read-only', async () => {
  const prevDemoAuth = process.env.ALLOW_DEMO_AUTH;
  const prevOpenStaff = process.env.ALLOW_OPEN_STAFF_REGISTRATION;
  const prevWebhookSecret = process.env.WEBHOOK_SHARED_SECRET;
  delete process.env.ALLOW_DEMO_AUTH;
  delete process.env.ALLOW_OPEN_STAFF_REGISTRATION;
  process.env.WEBHOOK_SHARED_SECRET = 'test-webhook-secret-123';

  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Unverified Google email login without token must fail with 401
    const unverifiedGoogle = await fetch(`${baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'hari.admin@techcare360.in' })
    });
    assert.equal(unverifiedGoogle.status, 401);

    // 2. Public registration for super_admin must be blocked (403)
    const privEsc = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Attacker',
        email: 'attacker@evil.com',
        password: 'Password123!',
        roleKey: 'super_admin'
      })
    });
    assert.equal(privEsc.status, 403);

    // 3. Super Admin provisions user -> passwordHash must never leak, and user can log in
    const adminToken = await loginAs(baseUrl, 'hari.admin@techcare360.in');
    const createUserRes = await fetch(`${baseUrl}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fullName: 'Provisioned Agent',
        email: 'prov.agent@techcare360.in',
        password: 'AgentPassword!9',
        roleKey: 'support_agent'
      })
    });
    assert.equal(createUserRes.status, 201);
    const createdUserJson = await createUserRes.json();
    assert.equal(createdUserJson.data.passwordHash, undefined);

    const patchUserRes = await fetch(`${baseUrl}/users/${createdUserJson.data.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'Active' })
    });
    assert.equal(patchUserRes.status, 200);
    const patchUserJson = await patchUserRes.json();
    assert.equal(patchUserJson.data.passwordHash, undefined);

    const provisionedToken = await loginAs(baseUrl, 'prov.agent@techcare360.in', 'AgentPassword!9');
    assert.ok(provisionedToken);

    // 4. Management role is strictly read-only on ticket reopen & CSAT
    const vpToken = await loginAs(baseUrl, 'sanjay.vp@techcare360.in');
    const vpReopen = await fetch(`${baseUrl}/tickets/tkt-1046/reopen`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${vpToken}` },
      body: JSON.stringify({ reason: 'Test' })
    });
    assert.equal(vpReopen.status, 403);

    const vpCsat = await fetch(`${baseUrl}/tickets/tkt-1046/csat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${vpToken}` },
      body: JSON.stringify({ rating: 5 })
    });
    assert.equal(vpCsat.status, 403);

    // 5. Webhook secret enforcement
    const badWebhook = await fetch(`${baseUrl}/webhooks/zoho-desk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: 'evt-1' })
    });
    assert.equal(badWebhook.status, 401);

    const goodWebhook = await fetch(`${baseUrl}/webhooks/zoho-desk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Zoho-Webhook-Secret': 'test-webhook-secret-123'
      },
      body: JSON.stringify({ eventId: 'evt-2' })
    });
    assert.equal(goodWebhook.status, 200);
  } finally {
    if (prevDemoAuth === undefined) delete process.env.ALLOW_DEMO_AUTH;
    else process.env.ALLOW_DEMO_AUTH = prevDemoAuth;
    if (prevOpenStaff === undefined) delete process.env.ALLOW_OPEN_STAFF_REGISTRATION;
    else process.env.ALLOW_OPEN_STAFF_REGISTRATION = prevOpenStaff;
    if (prevWebhookSecret === undefined) delete process.env.WEBHOOK_SHARED_SECRET;
    else process.env.WEBHOOK_SHARED_SECRET = prevWebhookSecret;
    server.close();
  }
});

test('Milestones 4–11: Email verification, Recovery, CS Health, Omnichannel chat, Diagnostics, Books billing & 14-product integration statuses', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    // 1. Email verification & forgot-password recovery flow
    const verReq = await fetch(`${baseUrl}/auth/send-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'arjun.patel@acmefinserve.com' })
    });
    assert.equal(verReq.status, 200);
    const verReqJson = await verReq.json();
    assert.ok(verReqJson.data.sandboxVerificationToken);

    const verDone = await fetch(`${baseUrl}/auth/verify-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: verReqJson.data.sandboxVerificationToken })
    });
    assert.equal(verDone.status, 200);
    assert.equal((await verDone.json()).data.emailVerified, true);

    const forgotRes = await fetch(`${baseUrl}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'arjun.patel@acmefinserve.com' })
    });
    const forgotJson = await forgotRes.json();
    assert.ok(forgotJson.data.sandboxRecoveryToken);

    const resetRes = await fetch(`${baseUrl}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: forgotJson.data.sandboxRecoveryToken, newPassword: 'NewSecurePass#2026' })
    });
    assert.equal(resetRes.status, 200);

    // Log in with new password for Customer + Finance Exec + CS Exec + L2 Engineer
    const custToken = await loginAs(baseUrl, 'arjun.patel@acmefinserve.com', 'NewSecurePass#2026');
    const finToken = await loginAs(baseUrl, 'rohit.finance@techcare360.in');
    const csToken = await loginAs(baseUrl, 'kavya.cs@techcare360.in');
    const engToken = await loginAs(baseUrl, 'ananya.eng@techcare360.in');

    // 2. Customer MUST be blocked from technical diagnostics (403) while L2 Engineer succeeds
    const custDiag = await fetch(`${baseUrl}/diagnostics/playbooks`, {
      headers: { 'X-TechCare-Token': custToken }
    });
    assert.equal(custDiag.status, 403);

    const engDiag = await fetch(`${baseUrl}/diagnostics/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': engToken },
      body: JSON.stringify({
        ticketId: 'tkt-1042',
        category: 'NETWORK_DNS_VPN',
        title: 'MTU & IKEv2 Rekey Check',
        targetEndpointOrHost: 'vpn-gw.novamed.io',
        findingsSummary: 'Confirmed UDP 4500 NAT-T keepalive timeout.'
      })
    });
    assert.equal(engDiag.status, 201);

    // 3. Finance Exec drafts & approves Zoho Books invoice; Customer sees ONLY own org approved invoices
    const draftInv = await fetch(`${baseUrl}/billing/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': finToken },
      body: JSON.stringify({
        organizationId: 'org-2',
        description: 'Custom API Integration Diagnostics',
        amount: 15000
      })
    });
    assert.equal(draftInv.status, 201);
    const draftJson = await draftInv.json();

    // Draft must NOT be visible to Customer before approval
    const custBefore = await (
      await fetch(`${baseUrl}/billing/invoices`, { headers: { 'X-TechCare-Token': custToken } })
    ).json();
    assert.equal(custBefore.data.some((i) => i.id === draftJson.data.id), false);

    // Finance approves -> becomes visible to Acme customer ONLY
    const appInv = await fetch(`${baseUrl}/billing/invoices/${draftJson.data.id}/approve`, {
      method: 'POST',
      headers: { 'X-TechCare-Token': finToken }
    });
    assert.equal(appInv.status, 200);

    const custAfter = await (
      await fetch(`${baseUrl}/billing/invoices`, { headers: { 'X-TechCare-Token': custToken } })
    ).json();
    assert.equal(custAfter.data.some((i) => i.id === draftJson.data.id), true);
    assert.equal(custAfter.data.every((i) => i.organizationId === 'org-2' && i.isCustomerVisible), true);

    // 4. Customer Success Executive recalculates explainable health & generates customer report job
    const csHealth = await fetch(`${baseUrl}/customer-success/accounts/org-2/recalculate`, {
      method: 'POST',
      headers: { 'X-TechCare-Token': csToken }
    });
    assert.equal(csHealth.status, 200);
    const csHealthJson = await csHealth.json();
    assert.ok(Array.isArray(csHealthJson.data.evaluation.factors));

    // 5. Omnichannel SalesIQ chat -> Ticket conversion + 14-product integration status check
    const chatRes = await fetch(`${baseUrl}/omnichannel/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': custToken },
      body: JSON.stringify({
        summary: 'Live chat: OAuth token returning invalid scope on callback',
        channel: 'ZOHO_SALESIQ',
        convertToTicket: true,
        priority: 'High'
      })
    });
    assert.equal(chatRes.status, 201);
    const chatJson = await chatRes.json();
    assert.ok(chatJson.data.linkedTicketNumber.startsWith('TC-'));

    const healthRes = await fetch(`${baseUrl}/integrations/health`, {
      headers: { 'X-TechCare-Token': csToken }
    });
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.data.services.length, 15);
    assert.ok(healthJson.data.services.every((s) => ['LIVE', 'CONFIGURED', 'MOCKED', 'TESTED', 'UNSUPPORTED'].includes(s.connectionStatus)));
  } finally {
    server.close();
  }
});

test('Version 2.0 Enterprise: INR integer paise & GST, Zoho Billing lifecycle, entitlement enforcement, duplicate webhook/invoice protection & logout revocation', async () => {
  const prevWebhookSecret = process.env.WEBHOOK_SHARED_SECRET;
  process.env.WEBHOOK_SHARED_SECRET = 'test-billing-secret-99';
  const { server, baseUrl } = await startTestServer();
  try {
    const { rupeesToPaise, formatINRFromPaise, calculateGstFromPaise } = require('../src/utils/currency');

    // 1. Integer paise & two-decimal INR formatting check
    assert.equal(rupeesToPaise(125000), 12500000);
    assert.equal(formatINRFromPaise(12500000), '₹1,25,000.00');

    // Intra-state vs Inter-state GST calculation
    const intra = calculateGstFromPaise({ subtotalPaise: 1000000, taxRatePercent: 18, billingState: 'Tamil Nadu', supplierState: 'Tamil Nadu' });
    assert.equal(intra.supplyType, 'INTRA_STATE');
    assert.equal(intra.cgstPaise, 90000);
    assert.equal(intra.sgstPaise, 90000);
    assert.equal(intra.igstPaise, 0);
    assert.equal(intra.totalPaise, 1180000);

    const inter = calculateGstFromPaise({ subtotalPaise: 1000000, taxRatePercent: 18, billingState: 'Maharashtra', supplierState: 'Tamil Nadu' });
    assert.equal(inter.supplyType, 'INTER_STATE');
    assert.equal(inter.igstPaise, 180000);
    assert.equal(inter.cgstPaise, 0);

    // 2. Public INR plans endpoint + contact enquiry
    const plansRes = await fetch(`${baseUrl}/public/plans`);
    assert.equal(plansRes.status, 200);
    const plansJson = await plansRes.json();
    assert.equal(plansJson.data.currency, 'INR');
    assert.ok(plansJson.data.plans.length >= 4);

    // 3. Token revocation on logout
    const custToken = await loginAs(baseUrl, 'arjun.patel@acmefinserve.com');
    const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { 'X-TechCare-Token': custToken }
    });
    assert.equal(logoutRes.status, 200);
    const postLogoutMe = await fetch(`${baseUrl}/auth/me`, {
      headers: { 'X-TechCare-Token': custToken }
    });
    assert.equal(postLogoutMe.status, 401);

    // 4. Subscription checkout/upgrade + cancellation enforces 403 SUBSCRIPTION_INACTIVE on ticket creation
    const freshToken = await loginAs(baseUrl, 'arjun.patel@acmefinserve.com');
    const upgradeRes = await fetch(`${baseUrl}/subscriptions/change-plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': freshToken },
      body: JSON.stringify({
        planCode: 'BUSINESS',
        billingCycle: 'monthly',
        billingState: 'Maharashtra',
        gstin: '27AABCA9021C1Z5',
        couponCode: 'INDIA20'
      })
    });
    assert.equal(upgradeRes.status, 200);
    const upgradeJson = await upgradeRes.json();
    assert.equal(upgradeJson.data.subscription.planCode, 'BUSINESS');
    assert.equal(upgradeJson.data.gstBreakdown.supplyType, 'INTER_STATE');

    const cancelRes = await fetch(`${baseUrl}/subscriptions/cancel`, {
      method: 'POST',
      headers: { 'X-TechCare-Token': freshToken }
    });
    assert.equal(cancelRes.status, 200);

    const blockedTicket = await fetch(`${baseUrl}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': freshToken },
      body: JSON.stringify({
        subject: 'Blocked when cancelled',
        description: 'Should be blocked in read-only mode',
        priority: 'Medium'
      })
    });
    assert.equal(blockedTicket.status, 403);
    const blockedJson = await blockedTicket.json();
    assert.equal(blockedJson.error.code, 'SUBSCRIPTION_INACTIVE');

    // Reactivate restores ticket creation
    const reactRes = await fetch(`${baseUrl}/subscriptions/reactivate`, {
      method: 'POST',
      headers: { 'X-TechCare-Token': freshToken }
    });
    assert.equal(reactRes.status, 200);

    // 5. Duplicate invoice prevention (Zoho Books)
    const finToken = await loginAs(baseUrl, 'rohit.finance@techcare360.in');
    const invPayload = { organizationId: 'org-3', description: 'Unique Migration Audit Fee', amount: 25000 };
    const inv1 = await fetch(`${baseUrl}/billing/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': finToken },
      body: JSON.stringify(invPayload)
    });
    assert.equal(inv1.status, 201);
    const inv2 = await fetch(`${baseUrl}/billing/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': finToken },
      body: JSON.stringify(invPayload)
    });
    assert.equal(inv2.status, 409);

    // 6. Webhook replay deduplication & Zoho Billing payment_failed handling
    const whk1 = await fetch(`${baseUrl}/webhooks/zoho-billing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Zoho-Webhook-Secret': 'test-billing-secret-99' },
      body: JSON.stringify({ eventId: 'zb-evt-101', eventType: 'payment_failed', organizationId: 'org-3' })
    });
    assert.equal(whk1.status, 200);
    assert.equal((await whk1.json()).data.duplicateIgnored, false);

    const whk2 = await fetch(`${baseUrl}/webhooks/zoho-billing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Zoho-Webhook-Secret': 'test-billing-secret-99' },
      body: JSON.stringify({ eventId: 'zb-evt-101', eventType: 'payment_failed', organizationId: 'org-3' })
    });
    assert.equal(whk2.status, 200);
    assert.equal((await whk2.json()).data.duplicateIgnored, true);

    // 7. Server-side integration credentials vault enforces RBAC and never leaks secrets
    const custCfgTry = await fetch(`${baseUrl}/integrations/ZOHO_DESK/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': freshToken },
      body: JSON.stringify({ orgId: '999', accessToken: 'secret-tok' })
    });
    assert.equal(custCfgTry.status, 403);

    const adminToken = await loginAs(baseUrl, 'hari.admin@techcare360.in');
    const adminCfg = await fetch(`${baseUrl}/integrations/ZOHO_DESK/configure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-TechCare-Token': adminToken },
      body: JSON.stringify({ dc: 'in', orgId: '60088155191', accessToken: 'super-secret-oauth-value' })
    });
    assert.equal(adminCfg.status, 200);

    const intHealth = await fetch(`${baseUrl}/integrations/health`, {
      headers: { 'X-TechCare-Token': adminToken }
    });
    const intRawText = await intHealth.text();
    assert.equal(intRawText.includes('super-secret-oauth-value'), false);
    const intParsed = JSON.parse(intRawText);
    const deskRow = intParsed.data.services.find((s) => s.serviceName === 'ZOHO_DESK');
    assert.equal(deskRow.connectionStatus, 'CONFIGURED');
    assert.ok(deskRow.configuredFields.includes('orgId'));
  } finally {
    if (prevWebhookSecret === undefined) delete process.env.WEBHOOK_SHARED_SECRET;
    else process.env.WEBHOOK_SHARED_SECRET = prevWebhookSecret;
    server.close();
  }
});
