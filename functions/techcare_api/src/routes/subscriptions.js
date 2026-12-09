'use strict';

const express = require('express');
const { ROLES } = require('../config/constants');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { recordAudit, notifyUser } = require('../services/auditService');
const { calculateGstFromPaise } = require('../utils/currency');
const { syncBillingSubscription } = require('../adapters/zohoBillingAdapter');

function createSubscriptionsRouter(repo) {
  const router = express.Router();

  // --- Customer / Tenant Self-Service Subscription & Usage View ---
  router.get('/subscriptions/me', requireAuth, (req, res) => {
    const orgId = req.authUser.organizationId;
    const plans = (repo.getCollection('subscriptionPlans') || []).filter((p) => p.isActive !== false);
    const sub = (repo.getCollection('subscriptionMappings') || []).find((s) => s.organizationId === orgId) || null;
    const usage = (repo.getCollection('usageCounters') || []).find((u) => u.organizationId === orgId) || null;
    const activeGst = (repo.getCollection('gstConfigs') || []).find((g) => g.isActive) || null;
    const payments = (repo.getCollection('paymentEvents') || []).filter((p) => p.organizationId === orgId);

    const matchedPlan = sub ? plans.find((p) => p.planCode === sub.planCode) : plans.find((p) => p.planCode === 'STARTER_FREE');
    const entitlements = matchedPlan
      ? {
          planCode: matchedPlan.planCode,
          userLimit: matchedPlan.userLimit,
          agentLimit: matchedPlan.agentLimit,
          ticketQuotaMonthly: matchedPlan.ticketQuotaMonthly,
          storageQuotaMb: matchedPlan.storageQuotaMb,
          apiQuotaDaily: matchedPlan.apiQuotaDaily,
          includedFeatures: matchedPlan.includedFeatures || [],
          effectiveStatus: sub ? sub.status : 'Active'
        }
      : null;

    res.json({
      success: true,
      data: {
        subscription: sub,
        entitlements,
        usage,
        plans,
        gstConfig: activeGst,
        payments
      },
      meta: { correlationId: req.correlationId }
    });
  });

  // --- Customer Checkout / Plan Upgrade / Downgrade (INR Integer Paise + GST) ---
  router.post(
    '/subscriptions/change-plan',
    requireAuth,
    requireRoles(ROLES.CUSTOMER, ROLES.SYSTEM_ADMIN, ROLES.FINANCE_EXEC),
    async (req, res) => {
      const {
        organizationId,
        planCode,
        billingCycle = 'monthly',
        gstin = '',
        billingState = 'Tamil Nadu',
        billingAddress = '',
        couponCode = ''
      } = req.body || {};

      const targetOrgId = req.authUser.roleKey === ROLES.CUSTOMER ? req.authUser.organizationId : organizationId || req.authUser.organizationId;
      const org = repo.findOrganizationById(targetOrgId);
      if (!org) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Organization not found.' } });
      }

      const plan = (repo.getCollection('subscriptionPlans') || []).find(
        (p) => p.planCode === String(planCode || '').toUpperCase() && p.isActive !== false
      );
      if (!plan) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Selected plan is unavailable or inactive.' } });
      }
      if (!['monthly', 'annual'].includes(billingCycle)) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'billingCycle must be monthly or annual.' } });
      }

      const subtotalPaise = billingCycle === 'annual' ? Number(plan.annualPricePaise) : Number(plan.monthlyPricePaise);
      let discountPaise = 0;
      if (couponCode) {
        const coupon = (repo.getCollection('subscriptionAddonsCoupons') || []).find(
          (c) => c.kind === 'COUPON' && c.isActive && c.code.toUpperCase() === String(couponCode).trim().toUpperCase()
        );
        if (coupon) {
          discountPaise = coupon.discountPercent > 0
            ? Math.round((subtotalPaise * coupon.discountPercent) / 100)
            : Number(coupon.flatAmountPaise || 0);
        }
      }

      const activeGst = (repo.getCollection('gstConfigs') || []).find((g) => g.isActive) || { ratePercent: 18, homeState: 'Tamil Nadu' };
      const gst = calculateGstFromPaise({
        subtotalPaise,
        discountPaise,
        taxRatePercent: activeGst.ratePercent,
        billingState,
        supplierState: activeGst.homeState
      });

      const billingSync = await syncBillingSubscription(repo, {
        organization: org,
        plan,
        billingCycle,
        gstin,
        billingState,
        correlationId: req.correlationId
      });

      const subs = repo.getCollection('subscriptionMappings');
      let sub = subs.find((s) => s.organizationId === org.id);
      const periodStart = new Date().toISOString();
      const days = billingCycle === 'annual' ? 365 : 30;
      const periodEnd = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

      if (!sub) {
        sub = {
          id: `sub-${org.id}`,
          organizationId: org.id,
          organizationName: org.name,
          createdAt: periodStart
        };
        subs.push(sub);
      }

      sub.planCode = plan.planCode;
      sub.planName = plan.name;
      sub.billingCycle = billingCycle;
      sub.status = gst.totalPaise === 0 ? 'Active' : plan.trialDays > 0 && !sub.zohoBillingSubscriptionId ? 'Trialing' : 'Active';
      sub.amountPaise = gst.taxablePaise;
      sub.taxPaise = gst.taxPaise;
      sub.totalPaise = gst.totalPaise;
      sub.currency = 'INR';
      sub.gstin = gstin || sub.gstin || '';
      sub.billingState = billingState || sub.billingState || '';
      sub.billingAddress = billingAddress || sub.billingAddress || '';
      sub.zohoBillingSubscriptionId = billingSync.zohoBillingSubscriptionId || sub.zohoBillingSubscriptionId;
      sub.currentPeriodStart = periodStart;
      sub.currentPeriodEnd = periodEnd;
      sub.gracePeriodEndsAt = null;
      sub.autoRenew = gst.totalPaise > 0;
      sub.lastPaymentStatus = gst.totalPaise === 0 ? 'Free Tier' : 'Paid';
      sub.updatedAt = periodStart;

      // Update org metadata fields carefully without hardcoding duplicate invoices
      org.tier = plan.planCode === 'ENTERPRISE' ? 'Enterprise' : plan.planCode === 'BUSINESS' ? 'VIP' : 'Standard';
      org.gstin = sub.gstin;
      org.billingState = sub.billingState;

      // Record single non-duplicated payment event for paid plan switch
      if (gst.totalPaise > 0) {
        const periodKey = periodStart.slice(0, 7);
        const paymentEvents = repo.getCollection('paymentEvents');
        paymentEvents.unshift({
          id: `pay-${Date.now()}`,
          eventRef: `PAY-ZB-${Date.now()}`,
          organizationId: org.id,
          organizationName: org.name,
          subscriptionId: sub.id,
          sourceSystem: 'ZOHO_BILLING',
          billingPeriod: periodKey,
          subtotalPaise: gst.taxablePaise,
          taxPaise: gst.taxPaise,
          totalPaise: gst.totalPaise,
          currency: 'INR',
          paymentStatus: 'Paid',
          externalInvoiceId: `ZB-INV-${Date.now()}`,
          createdAt: periodStart
        });
      }

      await repo.persist({ table: 'subscription_mappings', uniqueKey: org.id, row: sub });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SUBSCRIPTION_PLAN_UPDATED',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        details: `Set ${org.name} to ${plan.planCode} (${billingCycle}) — Total INR paise=${gst.totalPaise}`
      });

      return res.json({ success: true, data: { subscription: sub, gstBreakdown: gst, billingSync }, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Customer Cancel & Reactivate ---
  router.post(
    '/subscriptions/cancel',
    requireAuth,
    requireRoles(ROLES.CUSTOMER, ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const targetOrgId = req.authUser.roleKey === ROLES.CUSTOMER ? req.authUser.organizationId : (req.body && req.body.organizationId);
      const sub = (repo.getCollection('subscriptionMappings') || []).find((s) => s.organizationId === targetOrgId);
      if (!sub) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Subscription not found.' } });
      }
      sub.status = 'Cancelled';
      sub.autoRenew = false;
      sub.updatedAt = new Date().toISOString();
      repo.persist({ table: 'subscription_mappings', uniqueKey: sub.organizationId, row: sub });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SUBSCRIPTION_CANCELLED',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        details: `Cancelled subscription for ${sub.organizationName}`
      });
      return res.json({ success: true, data: sub, meta: { correlationId: req.correlationId } });
    }
  );

  router.post(
    '/subscriptions/reactivate',
    requireAuth,
    requireRoles(ROLES.CUSTOMER, ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const targetOrgId = req.authUser.roleKey === ROLES.CUSTOMER ? req.authUser.organizationId : (req.body && req.body.organizationId);
      const sub = (repo.getCollection('subscriptionMappings') || []).find((s) => s.organizationId === targetOrgId);
      if (!sub) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Subscription not found.' } });
      }
      sub.status = 'Active';
      sub.autoRenew = true;
      sub.gracePeriodEndsAt = null;
      sub.updatedAt = new Date().toISOString();
      repo.persist({ table: 'subscription_mappings', uniqueKey: sub.organizationId, row: sub });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SUBSCRIPTION_REACTIVATED',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        details: `Reactivated subscription for ${sub.organizationName}`
      });
      return res.json({ success: true, data: sub, meta: { correlationId: req.correlationId } });
    }
  );

  // --- Admin / Finance Subscription & Revenue Overview ---
  router.get(
    '/subscriptions/admin/overview',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN, ROLES.FINANCE_EXEC, ROLES.READ_ONLY_MANAGER),
    (req, res) => {
      const plans = repo.getCollection('subscriptionPlans') || [];
      const subscriptions = repo.getCollection('subscriptionMappings') || [];
      const gstConfigs = repo.getCollection('gstConfigs') || [];

      const activeSubs = subscriptions.filter((s) => s.status === 'Active' || s.status === 'Trialing');
      const mrrPaise = activeSubs.reduce((sum, s) => {
        const monthly = s.billingCycle === 'annual' ? Math.round((s.amountPaise || 0) / 12) : Number(s.amountPaise || 0);
        return sum + monthly;
      }, 0);

      res.json({
        success: true,
        data: {
          metrics: {
            totalSubscribers: subscriptions.length,
            activeSubscriptions: subscriptions.filter((s) => s.status === 'Active').length,
            trialUsers: subscriptions.filter((s) => s.status === 'Trialing').length,
            cancelledOrSuspended: subscriptions.filter((s) => s.status === 'Cancelled' || s.status === 'Suspended').length,
            mrrPaise,
            arrPaise: mrrPaise * 12
          },
          plans,
          subscriptions,
          gstConfigs
        },
        meta: { correlationId: req.correlationId }
      });
    }
  );

  // --- Admin Plan CRUD (Integer Paise) ---
  router.post(
    '/subscriptions/admin/plans',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const {
        planCode,
        name,
        description = 'Custom configured INR plan',
        monthlyPricePaise = 0,
        annualPricePaise = 0,
        userLimit = 25,
        agentLimit = 10,
        ticketQuotaMonthly = 1000,
        storageQuotaMb = 5120,
        apiQuotaDaily = 10000,
        trialDays = 14,
        includedFeatures = ['Ticketing', 'SLA Engine', 'Knowledge Base']
      } = req.body || {};

      if (!planCode || !name) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'planCode and name are required.' } });
      }

      const code = String(planCode).trim().toUpperCase();
      const plans = repo.getCollection('subscriptionPlans');
      let plan = plans.find((p) => p.planCode === code);
      if (!plan) {
        plan = { id: `plan-${Date.now()}`, planCode: code, isPopular: false, isActive: true, isVisible: true };
        plans.push(plan);
      }

      plan.name = String(name).trim();
      plan.description = description;
      plan.monthlyPricePaise = Math.max(0, Math.round(Number(monthlyPricePaise) || 0));
      plan.annualPricePaise = Math.max(0, Math.round(Number(annualPricePaise) || 0));
      plan.currency = 'INR';
      plan.userLimit = Number(userLimit) || 25;
      plan.agentLimit = Number(agentLimit) || 10;
      plan.ticketQuotaMonthly = Number(ticketQuotaMonthly) || 1000;
      plan.storageQuotaMb = Number(storageQuotaMb) || 5120;
      plan.apiQuotaDaily = Number(apiQuotaDaily) || 10000;
      plan.trialDays = Number(trialDays) || 0;
      plan.includedFeatures = Array.isArray(includedFeatures) ? includedFeatures : [];
      plan.zohoBillingPlanCode = `TC360-${code}-INR`;
      plan.updatedAt = new Date().toISOString();

      repo.persist({ table: 'subscription_plans', uniqueKey: plan.planCode, row: plan });
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SUBSCRIPTION_PLAN_CONFIGURED',
        entityType: 'SUBSCRIPTION_PLAN',
        entityId: plan.planCode,
        details: `Configured ${plan.name} at monthlyPricePaise=${plan.monthlyPricePaise}`
      });

      return res.status(201).json({ success: true, data: plan, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/subscriptions/admin/plans/:id/toggle',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const plan = (repo.getCollection('subscriptionPlans') || []).find((p) => p.id === req.params.id || p.planCode === req.params.id);
      if (!plan) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Plan not found.' } });
      }
      plan.isActive = !plan.isActive;
      plan.isVisible = plan.isActive;
      plan.updatedAt = new Date().toISOString();
      repo.persist({ table: 'subscription_plans', uniqueKey: plan.planCode, row: plan });
      return res.json({ success: true, data: plan, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/subscriptions/admin/accounts/:subId/status',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN, ROLES.FINANCE_EXEC),
    (req, res) => {
      const sub = (repo.getCollection('subscriptionMappings') || []).find((s) => s.id === req.params.subId);
      if (!sub) {
        return res.status(404).json({ success: false, error: { code: 'RESOURCE_NOT_FOUND', message: 'Subscription not found.' } });
      }
      const { status } = req.body || {};
      if (!['Active', 'Trialing', 'GracePeriod', 'PastDue', 'Suspended', 'Cancelled'].includes(status)) {
        return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid subscription status.' } });
      }
      sub.status = status;
      if (status === 'GracePeriod') {
        sub.gracePeriodEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      }
      sub.updatedAt = new Date().toISOString();
      repo.persist({ table: 'subscription_mappings', uniqueKey: sub.organizationId, row: sub });

      const contacts = repo.getCollection('users').filter((u) => u.organizationId === sub.organizationId && u.roleKey === ROLES.CUSTOMER);
      for (const c of contacts) {
        notifyUser(repo, {
          userId: c.id,
          eventType: 'SUBSCRIPTION_STATUS_CHANGED',
          title: `Subscription Status Updated: ${status}`,
          message: `Organization ${sub.organizationName} is now ${status}.`,
          referenceId: sub.id
        });
      }

      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'SUBSCRIPTION_STATUS_OVERRIDDEN',
        entityType: 'SUBSCRIPTION',
        entityId: sub.id,
        details: `Set ${sub.organizationName} status -> ${status}`
      });
      return res.json({ success: true, data: sub, meta: { correlationId: req.correlationId } });
    }
  );

  router.patch(
    '/subscriptions/admin/gst',
    requireAuth,
    requireRoles(ROLES.SYSTEM_ADMIN),
    (req, res) => {
      const { ratePercent = 18, homeState = 'Tamil Nadu', supplierGstin = '' } = req.body || {};
      const rate = Math.max(0, Math.min(28, Number(ratePercent) || 0));
      const gstConfigs = repo.getCollection('gstConfigs');
      let cfg = gstConfigs.find((g) => g.isActive);
      if (!cfg) {
        cfg = { id: 'gst-default', taxCode: 'GST_SERVICES', isActive: true };
        gstConfigs.push(cfg);
      }
      cfg.ratePercent = rate;
      cfg.cgstPercent = Number((rate / 2).toFixed(2));
      cfg.sgstPercent = Number((rate / 2).toFixed(2));
      cfg.igstPercent = rate;
      cfg.homeState = String(homeState).trim();
      cfg.supplierGstin = String(supplierGstin).trim().toUpperCase();
      cfg.taxName = `SAC 998313 — IT Support & SaaS Subscription (${rate}%)`;
      cfg.updatedAt = new Date().toISOString();
      repo.persist();
      recordAudit(repo, {
        actorUser: req.authUser,
        action: 'GST_CONFIG_UPDATED',
        entityType: 'TAX_CONFIG',
        entityId: cfg.id,
        details: `Updated GST=${rate}% HomeState=${cfg.homeState}`
      });
      return res.json({ success: true, data: cfg, meta: { correlationId: req.correlationId } });
    }
  );

  return router;
}

module.exports = { createSubscriptionsRouter };
