'use strict';

const { DEFAULT_SLA_TARGETS } = require('../config/constants');

/**
 * Resolves the applicable SLA policy: organization-specific first, then global default.
 */
function resolveSlaPolicy(policies, organizationId, priority) {
  const orgPolicy = policies.find(
    (p) => p.isActive && p.organizationId === organizationId && p.priority === priority
  );
  if (orgPolicy) return orgPolicy;

  const globalPolicy = policies.find(
    (p) => p.isActive && !p.organizationId && p.priority === priority
  );
  if (globalPolicy) return globalPolicy;

  const fallback = DEFAULT_SLA_TARGETS[priority] || DEFAULT_SLA_TARGETS.Medium;
  return {
    id: `fallback-${priority.toLowerCase()}`,
    policyName: `Default ${priority} SLA`,
    organizationId: null,
    priority,
    firstResponseMins: fallback.firstResponseMins,
    resolutionMins: fallback.resolutionMins,
    businessHours: { timezone: 'UTC', startHour: 9, endHour: 18, workDays: [1, 2, 3, 4, 5], is24x7: priority === 'Critical' },
    holidays: []
  };
}

/**
 * Adds business minutes starting from `startDate` respecting workDays, business hours, and holidays (UTC-aligned).
 * Uses minute-level stepping for exact business calendar compliance.
 */
function addBusinessMinutes(startDate, minutesToAdd, businessHours = {}, holidays = []) {
  const start = new Date(startDate);
  if (!minutesToAdd || minutesToAdd <= 0) return start.toISOString();

  if (businessHours.is24x7) {
    return new Date(start.getTime() + minutesToAdd * 60 * 1000).toISOString();
  }

  const startHour = Number.isFinite(businessHours.startHour) ? businessHours.startHour : 9;
  const endHour = Number.isFinite(businessHours.endHour) ? businessHours.endHour : 18;
  const workDays = Array.isArray(businessHours.workDays) ? businessHours.workDays : [1, 2, 3, 4, 5];
  const holidaySet = new Set(Array.isArray(holidays) ? holidays : []);

  let cursor = new Date(start.getTime());
  let remaining = Math.ceil(minutesToAdd);
  let guard = 0;
  const maxIterations = 60 * 24 * 60; // 60 days safety cap

  while (remaining > 0 && guard < maxIterations) {
    guard += 1;
    const dayOfWeek = cursor.getUTCDay();
    const dateKey = cursor.toISOString().slice(0, 10);
    const hour = cursor.getUTCHours();

    const isWorkDay = workDays.includes(dayOfWeek) && !holidaySet.has(dateKey);
    const inWorkHours = hour >= startHour && hour < endHour;

    if (isWorkDay && inWorkHours) {
      remaining -= 1;
    }
    cursor = new Date(cursor.getTime() + 60 * 1000);
  }

  return cursor.toISOString();
}

/**
 * Computes SLA deadlines for a newly created ticket.
 */
function computeSlaDeadlines(policy, createdAtIso) {
  const start = new Date(createdAtIso);
  const responseDueAt = addBusinessMinutes(
    start,
    policy.firstResponseMins,
    policy.businessHours,
    policy.holidays
  );
  const resolutionDueAt = addBusinessMinutes(
    start,
    policy.resolutionMins,
    policy.businessHours,
    policy.holidays
  );
  return { responseDueAt, resolutionDueAt };
}

/**
 * Computes live SLA progress % and status badge for a ticket.
 */
function evaluateTicketSlaStatus(ticket, nowDate = new Date()) {
  if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
    return {
      percentConsumed: ticket.breached ? 100 : 100,
      remainingMs: 0,
      state: ticket.breached ? 'BREACHED' : 'MET',
      isPaused: false
    };
  }

  const nowMs = nowDate.getTime();
  const createdMs = new Date(ticket.createdAt).getTime();
  const dueMs = new Date(ticket.resolutionDueAt).getTime();
  const pausedMs = (ticket.pausedTotalMins || 0) * 60 * 1000;
  const activePauseOffset = ticket.pausedAt ? Math.max(0, nowMs - new Date(ticket.pausedAt).getTime()) : 0;

  const totalWindowMs = Math.max(60 * 1000, dueMs - createdMs);
  const elapsedMs = Math.max(0, nowMs - createdMs - pausedMs - activePauseOffset);
  const percentConsumed = Math.min(200, Math.round((elapsedMs / totalWindowMs) * 100));
  const remainingMs = dueMs + pausedMs + activePauseOffset - nowMs;

  let state = 'HEALTHY';
  if (ticket.breached || remainingMs <= 0 || percentConsumed >= 100) {
    state = 'BREACHED';
  } else if (percentConsumed >= 85) {
    state = 'CRITICAL_85';
  } else if (percentConsumed >= 70) {
    state = 'WARNING_70';
  }

  return {
    percentConsumed,
    remainingMs: Math.max(0, remainingMs),
    state,
    isPaused: Boolean(ticket.pausedAt)
  };
}

/**
 * Evaluates all active tickets for 70% / 85% / 100% SLA escalation thresholds.
 * Returns summary of newly triggered warnings & breaches.
 */
function runSlaSweep(repo, auditService, nowDate = new Date()) {
  const tickets = repo.getCollection('tickets');
  const escalations = repo.getCollection('escalations');
  const managers = repo.getCollection('users').filter((u) => u.roleKey === 'support_manager');

  const events = [];

  for (const ticket of tickets) {
    if (ticket.status === 'Resolved' || ticket.status === 'Closed' || ticket.pausedAt) {
      continue;
    }

    const evaluation = evaluateTicketSlaStatus(ticket, nowDate);

    if (evaluation.percentConsumed >= 70 && !ticket.warning70Sent) {
      ticket.warning70Sent = true;
      ticket.timeline.push({
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: 'SLA 70% threshold reached — technician notified',
        actor: 'SLA Monitor Cron',
        timestamp: nowDate.toISOString()
      });
      if (ticket.assignedUserId) {
        auditService.notifyUser(repo, {
          userId: ticket.assignedUserId,
          eventType: 'SLA_WARNING_70',
          title: `SLA 70% Warning: ${ticket.ticketNumber}`,
          message: `Ticket ${ticket.ticketNumber} ("${ticket.subject}") has consumed ${evaluation.percentConsumed}% of its SLA.`,
          referenceId: ticket.id
        });
      }
      events.push({ ticketNumber: ticket.ticketNumber, threshold: 70 });
    }

    if (evaluation.percentConsumed >= 85 && !ticket.warning85Sent) {
      ticket.warning85Sent = true;
      ticket.timeline.push({
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: 'SLA 85% threshold reached — Support Manager alerted',
        actor: 'SLA Monitor Cron',
        timestamp: nowDate.toISOString()
      });
      for (const mgr of managers) {
        auditService.notifyUser(repo, {
          userId: mgr.id,
          eventType: 'SLA_WARNING_85',
          title: `SLA 85% Alert: ${ticket.ticketNumber}`,
          message: `Ticket ${ticket.ticketNumber} is at ${evaluation.percentConsumed}% SLA consumption and requires manager attention.`,
          referenceId: ticket.id
        });
      }
      events.push({ ticketNumber: ticket.ticketNumber, threshold: 85 });
    }

    if ((evaluation.percentConsumed >= 100 || evaluation.remainingMs <= 0) && !ticket.breached) {
      ticket.breached = true;
      ticket.status = 'Escalated';
      ticket.breachReason = ticket.breachReason || 'Automated SLA Monitor detected 100% resolution target elapsed.';
      ticket.updatedAt = nowDate.toISOString();

      const escId = `esc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      escalations.unshift({
        id: escId,
        deskTicketId: ticket.deskTicketId,
        ticketNumber: ticket.ticketNumber,
        organizationId: ticket.organizationId,
        level: 2,
        triggerSource: 'SLA_BREACH',
        reason: `Automatic escalation triggered on 100% SLA breach for ${ticket.ticketNumber}.`,
        status: 'Approved',
        requestedByUserId: null,
        approvedByUserId: managers[0]?.id || null,
        createdAt: nowDate.toISOString()
      });

      ticket.timeline.push({
        id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event: 'SLA 100% BREACHED — Automatic escalation initiated',
        actor: 'SLA Monitor Cron',
        timestamp: nowDate.toISOString()
      });

      for (const mgr of managers) {
        auditService.notifyUser(repo, {
          userId: mgr.id,
          eventType: 'SLA_BREACHED',
          title: `SLA BREACH: ${ticket.ticketNumber}`,
          message: `Ticket ${ticket.ticketNumber} breached its SLA and was auto-escalated.`,
          referenceId: ticket.id
        });
      }
      events.push({ ticketNumber: ticket.ticketNumber, threshold: 100 });
    }
  }

  if (events.length > 0) {
    repo.persist();
  }

  return events;
}

module.exports = {
  resolveSlaPolicy,
  addBusinessMinutes,
  computeSlaDeadlines,
  evaluateTicketSlaStatus,
  runSlaSweep
};
