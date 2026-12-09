'use strict';

const { ROLES } = require('../config/constants');

/**
 * Resolves organization subscription status, plan limits, and usage counters.
 * Backend-enforced source of truth: frontend flags are never trusted.
 */
function checkOrgEntitlement(repo, organizationId, quotaType = null) {
  if (!organizationId || organizationId === 'org-1') {
    return { allowed: true, reason: null, code: null, subscription: null, plan: null };
  }

  const subs = repo.getCollection('subscriptionMappings') || [];
  const plans = repo.getCollection('subscriptionPlans') || [];
  const sub = subs.find((s) => s.organizationId === organizationId);

  if (!sub) {
    // Allow starter fallback if org pre-dates billing migration
    return { allowed: true, reason: null, code: null, subscription: null, plan: null };
  }

  const plan = plans.find((p) => p.planCode === sub.planCode) || null;
  const now = Date.now();

  if (sub.status === 'Trialing' && sub.trialEndsAt && now > Date.parse(sub.trialEndsAt)) {
    sub.status = 'Suspended';
  }

  if (sub.status === 'PastDue' && sub.gracePeriodEndsAt && now > Date.parse(sub.gracePeriodEndsAt)) {
    sub.status = 'Suspended';
  }

  if (sub.status === 'Suspended' || sub.status === 'Cancelled') {
    return {
      allowed: false,
      code: 'SUBSCRIPTION_INACTIVE',
      reason: `Organization subscription is ${sub.status}. Workspace is in read-only mode until reactivated.`,
      subscription: sub,
      plan
    };
  }

  if (quotaType === 'tickets' && plan) {
    const usage = (repo.getCollection('usageCounters') || []).find((u) => u.organizationId === organizationId);
    if (usage && Number(usage.ticketsCreated || 0) >= Number(plan.ticketQuotaMonthly || 0)) {
      return {
        allowed: false,
        code: 'QUOTA_EXCEEDED',
        reason: `Monthly ticket quota (${plan.ticketQuotaMonthly}) reached for ${plan.name} plan. Upgrade plan to continue.`,
        subscription: sub,
        plan
      };
    }
  }

  return { allowed: true, reason: null, code: null, subscription: sub, plan };
}

function incrementUsageCounter(repo, organizationId, field = 'ticketsCreated', delta = 1) {
  if (!organizationId || organizationId === 'org-1') return;
  const counters = repo.getCollection('usageCounters');
  const periodKey = new Date().toISOString().slice(0, 7);
  let rec = counters.find((c) => c.organizationId === organizationId);
  if (!rec) {
    rec = {
      id: `usg-${organizationId}`,
      organizationId,
      periodKey,
      ticketsCreated: 0,
      activeUsers: 1,
      activeAgents: 0,
      storageUsedMb: 0,
      apiCallsToday: 0
    };
    counters.push(rec);
  }
  rec[field] = Math.max(0, Number(rec[field] || 0) + delta);
}

function requireActiveEntitlement(quotaType = null) {
  return (req, res, next) => {
    const targetOrgId =
      req.authUser.roleKey === ROLES.CUSTOMER
        ? req.authUser.organizationId
        : (req.body && req.body.organizationId) || req.authUser.organizationId;

    const check = checkOrgEntitlement(req.appRepo, targetOrgId, quotaType);
    if (!check.allowed) {
      return res.status(403).json({
        success: false,
        error: {
          code: check.code || 'SUBSCRIPTION_INACTIVE',
          message: check.reason
        },
        meta: { correlationId: req.correlationId }
      });
    }
    return next();
  };
}

module.exports = {
  checkOrgEntitlement,
  incrementUsageCounter,
  requireActiveEntitlement
};
