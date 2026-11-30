'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { TechCareRepository } = require('../src/store/repository');
const { addBusinessMinutes, resolveSlaPolicy, runSlaSweep } = require('../src/services/slaEngine');
const { rankTechniciansForTicket } = require('../src/services/assignmentEngine');
const { suggestKnowledgeAndKedb, detectRecurringClusters } = require('../src/services/intelligenceService');
const auditService = require('../src/services/auditService');

test('SLA business-hours calculation skips weekends and non-working hours', () => {
  // Friday 17:30 UTC -> +60 business mins with 09:00-18:00 Mon-Fri should land on Monday 09:30 UTC
  const fridayLate = '2026-11-27T17:30:00.000Z';
  const result = addBusinessMinutes(
    fridayLate,
    60,
    { startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: false },
    []
  );
  assert.equal(result, '2026-11-30T09:30:00.000Z');
});

test('SLA policy resolver prefers customer-specific contract over global default', () => {
  const repo = new TechCareRepository({ persistPath: null });
  const policies = repo.getCollection('slaPolicies');

  const acmeCrit = resolveSlaPolicy(policies, 'org-2', 'Critical');
  assert.equal(acmeCrit.id, 'sla-pol-acme-crit');
  assert.equal(acmeCrit.firstResponseMins, 10);

  const novaCrit = resolveSlaPolicy(policies, 'org-3', 'Critical');
  assert.equal(novaCrit.id, 'sla-pol-crit');
  assert.equal(novaCrit.firstResponseMins, 15);
});

test('Auto-assignment balances workload among equally skilled networking engineers', () => {
  const repo = new TechCareRepository({ persistPath: null });
  const ranked = rankTechniciansForTicket(repo, {
    category: 'Networking',
    subcategory: 'VPN',
    subject: 'VPN gateway disconnect',
    priority: 'High'
  });

  assert.ok(ranked.length >= 2);
  assert.equal(ranked[0].userId, 'usr-tech-1');
  assert.equal(ranked[0].activeTicketCount, 5);
});

test('SLA sweep triggers 70%, 85%, and 100% breach escalation on overdue tickets', () => {
  const repo = new TechCareRepository({ persistPath: null });
  const now = new Date('2026-11-29T12:00:00.000Z');

  repo.getCollection('tickets').push({
    id: 'tkt-test-sla',
    deskTicketId: 'DSK-999999',
    ticketNumber: 'TC-9999',
    organizationId: 'org-3',
    requesterUserId: 'usr-cust-2',
    subject: 'Test overdue ticket',
    description: 'Testing SLA sweep',
    category: 'Application',
    priority: 'High',
    status: 'Open',
    assignedUserId: 'usr-tech-2',
    createdAt: '2026-11-29T08:00:00.000Z',
    updatedAt: '2026-11-29T08:00:00.000Z',
    responseDueAt: '2026-11-29T08:30:00.000Z',
    resolutionDueAt: '2026-11-29T11:30:00.000Z',
    pausedAt: null,
    pausedTotalMins: 0,
    warning70Sent: false,
    warning85Sent: false,
    breached: false,
    comments: [],
    timeline: []
  });

  const events = runSlaSweep(repo, auditService, now);
  const thresholds = events.filter((e) => e.ticketNumber === 'TC-9999').map((e) => e.threshold);
  assert.deepEqual(thresholds, [70, 85, 100]);

  const updated = repo.findTicketByIdOrNumber('TC-9999');
  assert.equal(updated.breached, true);
  assert.equal(updated.status, 'Escalated');
});

test('Intelligence service recommends KB deflection and detects multi-org clusters', () => {
  const repo = new TechCareRepository({ persistPath: null });
  const kbResult = suggestKnowledgeAndKedb(repo, 'SAML login loop redirect 401', 'Security');
  assert.ok(kbResult.recommendedKbArticles.length >= 1);
  assert.ok(kbResult.matchedKnownErrors.length >= 1);

  const clusters = detectRecurringClusters(repo);
  assert.ok(clusters.some((c) => c.clusterKey === 'Security:SSO'));
});
