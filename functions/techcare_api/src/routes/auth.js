'use strict';

const crypto = require('crypto');
const express = require('express');
const { ALL_ROLES, ROLES, ROLE_PERMISSIONS, normalizeRoleKey } = require('../config/constants');
const { requireAuth, sanitizeUser } = require('../middleware/auth');
const { hashPassword, verifyPassword, signSessionToken } = require('../utils/cryptoAuth');
const { recordAudit } = require('../services/auditService');

function buildAuthPayload(repo, user) {
  const org = repo.findOrganizationById(user.organizationId);
  const techProfile = repo.getCollection('technicians').find((t) => t.userId === user.id) || null;
  const dept = user.departmentId
    ? repo.getCollection('departments').find((d) => d.id === user.departmentId) || null
    : null;
  return {
    user: sanitizeUser(user),
    organization: org,
    department: dept,
    technicianProfile: techProfile,
    permissions: ROLE_PERMISSIONS[user.roleKey] || []
  };
}

function createAuthRouter(repo) {
  const router = express.Router();

  router.get('/me', requireAuth, (req, res) => {
    const user = repo.findUserById(req.authUser.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'User session no longer valid.' }
      });
    }
    return res.json({
      success: true,
      data: buildAuthPayload(repo, user),
      meta: { correlationId: req.correlationId }
    });
  });

  // Public metadata for registration form (departments & existing org names only)
  router.get('/meta', (_req, res) => {
    const departments = repo.getCollection('departments').map((d) => ({ id: d.id, code: d.code, name: d.name }));
    const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID);
    res.json({
      success: true,
      data: {
        departments,
        roles: ALL_ROLES,
        googleConfigured,
        demoAuthEnabled: process.env.ALLOW_DEMO_AUTH === 'true',
        staffInviteRequired: process.env.ALLOW_OPEN_STAFF_REGISTRATION !== 'true'
      }
    });
  });

  // Email + Password Login (existing users only)
  router.post('/login', (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email and password are required.' }
      });
    }

    const user = repo.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'No account found for this email. Please register first.'
        },
        data: { registrationRequired: true, prefill: { email } }
      });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' }
      });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        error: { code: 'ACCOUNT_DISABLED', message: 'Your account is currently disabled.' }
      });
    }

    user.lastLoginAt = new Date().toISOString();
    repo.persist({
      table: 'app_users',
      uniqueKey: user.email,
      row: {
        catalystZuid: user.catalystZuid,
        email: user.email,
        fullName: user.fullName,
        roleKey: user.roleKey,
        organizationId: user.organizationId,
        departmentId: user.departmentId || '',
        status: user.status
      }
    });

    const token = signSessionToken(user);
    recordAudit(repo, {
      actorUser: sanitizeUser(user),
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: user.id,
      details: `Signed in via email/password (${user.roleKey})`
    });

    return res.json({
      success: true,
      data: {
        token,
        ...buildAuthPayload(repo, user)
      },
      meta: { correlationId: req.correlationId }
    });
  });

  /**
   * Google Sign-In:
   * - Requires a valid Google ID token (verified with Google tokeninfo), an active Catalyst user session,
   *   or explicit sandbox mode (ALLOW_DEMO_AUTH=true).
   * - Existing active user (with matching role) -> logs in directly & returns session token.
   * - New user OR unrecognized email OR requesting a new role -> returns REGISTRATION_REQUIRED
   *   so the frontend automatically routes to /register with pre-filled Google details.
   */
  router.post('/google', async (req, res) => {
    const { email, fullName, googleIdToken, requestedRole } = req.body || {};
    let verifiedEmail = null;
    let verifiedName = fullName;

    if (googleIdToken) {
      try {
        const resp = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(googleIdToken)}`
        );
        if (!resp.ok) {
          return res.status(401).json({
            success: false,
            error: { code: 'INVALID_GOOGLE_TOKEN', message: 'Google ID token could not be verified.' }
          });
        }
        const info = await resp.json();
        if (
          !info.email ||
          info.email_verified === 'false' ||
          info.email_verified === false ||
          (process.env.GOOGLE_CLIENT_ID && info.aud !== process.env.GOOGLE_CLIENT_ID)
        ) {
          return res.status(401).json({
            success: false,
            error: { code: 'INVALID_GOOGLE_TOKEN', message: 'Google token failed audience or email verification.' }
          });
        }
        verifiedEmail = info.email;
        verifiedName = info.name || verifiedName || info.email.split('@')[0];
      } catch (_err) {
        return res.status(401).json({
          success: false,
          error: { code: 'INVALID_GOOGLE_TOKEN', message: 'Failed to verify Google ID token.' }
        });
      }
    } else if (req.catalystApp) {
      try {
        const catalystUser = await req.catalystApp.getCurrentUser();
        if (catalystUser && catalystUser.email_id) {
          verifiedEmail = catalystUser.email_id;
          verifiedName =
            [catalystUser.first_name, catalystUser.last_name].filter(Boolean).join(' ') ||
            verifiedName ||
            verifiedEmail.split('@')[0];
        }
      } catch (_err) {
        // Not signed in via Catalyst Auth session
      }
    }

    if (!verifiedEmail && process.env.ALLOW_DEMO_AUTH === 'true') {
      verifiedEmail = email;
    }

    if (!verifiedEmail) {
      return res.status(googleIdToken || !email ? 401 : 401).json({
        success: false,
        error: {
          code: 'GOOGLE_VERIFICATION_REQUIRED',
          message: 'Verified Google ID token is required unless ALLOW_DEMO_AUTH=true is enabled in sandbox mode.'
        }
      });
    }

    const user = repo.findUserByEmail(verifiedEmail);
    if (!user || (requestedRole && user.roleKey !== requestedRole)) {
      return res.json({
        success: true,
        data: {
          status: 'REGISTRATION_REQUIRED',
          reason: !user
            ? 'New user detected. Complete registration to activate your TechCare 360 account.'
            : `Account exists with role '${user.roleKey}'. Register a new account/role to continue.`,
          prefill: {
            email: verifiedEmail,
            fullName: verifiedName || verifiedEmail.split('@')[0],
            authProvider: 'google',
            requestedRole: requestedRole || ROLES.CUSTOMER
          }
        },
        meta: { correlationId: req.correlationId }
      });
    }

    if (user.status !== 'Active') {
      return res.status(403).json({
        success: false,
        error: { code: 'ACCOUNT_DISABLED', message: 'Your account is currently disabled.' }
      });
    }

    user.lastLoginAt = new Date().toISOString();
    user.authProvider = 'google';
    repo.persist({
      table: 'app_users',
      uniqueKey: user.email,
      row: {
        catalystZuid: user.catalystZuid,
        email: user.email,
        fullName: user.fullName,
        roleKey: user.roleKey,
        organizationId: user.organizationId,
        departmentId: user.departmentId || '',
        status: user.status
      }
    });

    const token = signSessionToken(user);
    recordAudit(repo, {
      actorUser: sanitizeUser(user),
      action: 'GOOGLE_LOGIN',
      entityType: 'USER',
      entityId: user.id,
      details: `Signed in via Google (${user.roleKey})`
    });

    return res.json({
      success: true,
      data: {
        status: 'LOGGED_IN',
        token,
        ...buildAuthPayload(repo, user)
      },
      meta: { correlationId: req.correlationId }
    });
  });

  // Full Multi-Role Registration (stores user, org, and engineer profile in DB, then directs to Login)
  async function handleRegister(req, res) {
    const {
      fullName,
      email,
      password,
      roleKey: rawRoleKey = ROLES.CUSTOMER,
      organizationName,
      domain,
      departmentId = 'dept-1',
      skills = [],
      authProvider = 'local',
      staffInviteCode = ''
    } = req.body || {};

    const roleKey = normalizeRoleKey(rawRoleKey);

    if (!fullName || !email || (!password && authProvider !== 'google')) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Full name, email, and password are required.' }
      });
    }

    if (!roleKey || !ALL_ROLES.includes(roleKey)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid role selected.' }
      });
    }

    if (roleKey !== ROLES.CUSTOMER) {
      const isSuperAdminActor = req.authUser && req.authUser.roleKey === ROLES.SUPER_ADMIN;
      const openStaffMode = process.env.ALLOW_OPEN_STAFF_REGISTRATION === 'true';
      const configuredInvite = process.env.TECHCARE_STAFF_INVITE_CODE;
      const validInvite = Boolean(configuredInvite && staffInviteCode && staffInviteCode === configuredInvite);
      if (!isSuperAdminActor && !openStaffMode && !validInvite) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN_ROLE',
            message: 'Privileged staff roles require administrator provisioning or a valid staff invite code.'
          }
        });
      }
    }

    if (repo.findUserByEmail(email)) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'DUPLICATE_EMAIL',
          message: 'An account with this email is already registered. Please sign in.'
        }
      });
    }

    let targetOrgId = 'org-1';
    let createdOrg = null;

    if (roleKey === ROLES.CUSTOMER) {
      const orgTitle = (organizationName || '').trim() || `${fullName}'s Organization`;
      const orgs = repo.getCollection('organizations');
      let org = orgs.find((o) => o.name.toLowerCase() === orgTitle.toLowerCase());
      if (!org) {
        org = {
          id: `org-${Date.now()}`,
          orgCode: `ORG-${String(orgs.length + 1).padStart(3, '0')}`,
          name: orgTitle,
          domain: domain || email.split('@')[1] || 'customer.local',
          tier: 'Standard',
          status: 'Active',
          timezone: 'Asia/Kolkata',
          crmAccountId: `CRM-ACC-${Math.floor(7000 + Math.random() * 2000)}`,
          healthScore: 95,
          createdAt: new Date().toISOString()
        };
        orgs.push(org);
        createdOrg = org;
      }
      targetOrgId = org.id;
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      catalystZuid: `ZUID-${Math.floor(30000 + Math.random() * 60000)}`,
      email: String(email).trim(),
      passwordHash: hashPassword(password || `GoogleAuth@${Date.now()}`),
      authProvider,
      fullName: String(fullName).trim(),
      roleKey,
      organizationId: targetOrgId,
      departmentId: roleKey === ROLES.CUSTOMER || roleKey === ROLES.MANAGEMENT ? null : departmentId || 'dept-1',
      crmContactId: roleKey === ROLES.CUSTOMER ? `CRM-CON-${Math.floor(1000 + Math.random() * 8999)}` : null,
      deskContactId: `DSK-USR-${Math.floor(1000 + Math.random() * 8999)}`,
      isPrimaryContact: roleKey === ROLES.CUSTOMER,
      status: 'Active',
      lastLoginAt: null
    };

    repo.getCollection('users').push(newUser);

    // If registering as a Technical Engineer or Support Agent, create technician workload/skill profile
    if (roleKey === ROLES.TECHNICAL_ENGINEER || roleKey === ROLES.SUPPORT_AGENT) {
      const parsedSkills =
        Array.isArray(skills) && skills.length > 0
          ? skills.map((s) => (typeof s === 'string' ? { name: s.trim(), proficiency: 4 } : s)).filter((s) => s.name)
          : roleKey === ROLES.TECHNICAL_ENGINEER
          ? [
              { name: 'Networking', proficiency: 4 },
              { name: 'Application', proficiency: 4 }
            ]
          : [{ name: 'Customer Onboarding', proficiency: 5 }];

      repo.getCollection('technicians').push({
        id: `tech-${Date.now()}`,
        userId: newUser.id,
        departmentId: newUser.departmentId || 'dept-1',
        availability: 'Online',
        maxCapacity: 10,
        activeTicketCount: 0,
        completedCount: 0,
        avgResolutionMins: 0,
        avgFrtMins: 0,
        fcrPercent: 100,
        slaCompliancePercent: 100,
        reopenPercent: 0,
        avgCsat: 5.0,
        region: 'APAC',
        shiftStartUtc: '03:30',
        shiftEndUtc: '12:30',
        skills: parsedSkills
      });
    }

    if (createdOrg) {
      const requestedPlanCode = String((req.body && req.body.selectedPlanCode) || 'STARTER_FREE').toUpperCase();
      const chosenPlan =
        (repo.getCollection('subscriptionPlans') || []).find((p) => p.planCode === requestedPlanCode && p.isActive) ||
        (repo.getCollection('subscriptionPlans') || [])[0];
      if (chosenPlan) {
        const subCycle = req.body && req.body.billingCycle === 'annual' ? 'annual' : 'monthly';
        const subAmountPaise = subCycle === 'annual' ? chosenPlan.annualPricePaise : chosenPlan.monthlyPricePaise;
        const newSub = {
          id: `sub-${createdOrg.id}`,
          organizationId: createdOrg.id,
          organizationName: createdOrg.name,
          planCode: chosenPlan.planCode,
          planName: chosenPlan.name,
          billingCycle: subCycle,
          status: subAmountPaise > 0 && chosenPlan.trialDays > 0 ? 'Trialing' : 'Active',
          amountPaise: subAmountPaise,
          taxPaise: Math.round((subAmountPaise * 18) / 100),
          totalPaise: subAmountPaise + Math.round((subAmountPaise * 18) / 100),
          currency: 'INR',
          gstin: '',
          billingState: 'Tamil Nadu',
          billingAddress: '',
          zohoBillingSubscriptionId: `ZB-SUB-${Date.now()}`,
          trialEndsAt: chosenPlan.trialDays > 0 ? new Date(Date.now() + chosenPlan.trialDays * 86400000).toISOString() : null,
          currentPeriodStart: new Date().toISOString(),
          currentPeriodEnd: new Date(Date.now() + (subCycle === 'annual' ? 365 : 30) * 86400000).toISOString(),
          gracePeriodEndsAt: null,
          autoRenew: subAmountPaise > 0,
          lastPaymentStatus: subAmountPaise === 0 ? 'Free Tier' : 'Trial',
          updatedAt: new Date().toISOString()
        };
        repo.getCollection('subscriptionMappings').push(newSub);
        repo.getCollection('usageCounters').push({
          id: `usg-${createdOrg.id}`,
          organizationId: createdOrg.id,
          periodKey: new Date().toISOString().slice(0, 7),
          ticketsCreated: 0,
          activeUsers: 1,
          activeAgents: 0,
          storageUsedMb: 0,
          apiCallsToday: 0
        });
      }
      await repo.persist({
        table: 'organizations',
        uniqueKey: createdOrg.orgCode,
        row: {
          orgCode: createdOrg.orgCode,
          name: createdOrg.name,
          domain: createdOrg.domain,
          tier: createdOrg.tier,
          status: createdOrg.status,
          timezone: createdOrg.timezone,
          crmAccountId: createdOrg.crmAccountId,
          healthScore: createdOrg.healthScore
        }
      });
    }

    const catalystAuthSync = await repo.catalystBridge.registerAuthUser(req.catalystApp, newUser);
    if (catalystAuthSync.synced && catalystAuthSync.catalystUser?.user_details?.zuid) {
      newUser.catalystZuid = String(catalystAuthSync.catalystUser.user_details.zuid);
    }

    const dsUserSync = await repo.persist({
      table: 'app_users',
      uniqueKey: newUser.email,
      row: {
        catalystZuid: newUser.catalystZuid,
        email: newUser.email,
        fullName: newUser.fullName,
        roleKey: newUser.roleKey,
        organizationId: newUser.organizationId,
        departmentId: newUser.departmentId || '',
        status: newUser.status
      }
    });

    recordAudit(repo, {
      actorUser: sanitizeUser(newUser),
      action: 'USER_REGISTERED',
      entityType: 'USER',
      entityId: newUser.id,
      details: `Registered ${newUser.fullName} as ${newUser.roleKey}`
    });

    return res.status(201).json({
      success: true,
      data: {
        registered: true,
        redirectTo: '/login',
        user: sanitizeUser(newUser),
        organization: createdOrg || repo.findOrganizationById(targetOrgId),
        catalystSync: {
          dataStore: dsUserSync,
          auth: catalystAuthSync
        }
      },
      meta: { correlationId: req.correlationId }
    });
  }

  router.post('/register', handleRegister);

  // Backwards-compatible alias
  router.post('/register-customer', (req, res) => {
    req.body = { ...(req.body || {}), roleKey: ROLES.CUSTOMER };
    return handleRegister(req, res);
  });

  // Update Own Profile (Full Name, Department, Technician Availability/Skills, Password)
  router.patch('/profile', requireAuth, (req, res) => {
    const user = repo.findUserById(req.authUser.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'User not found.' }
      });
    }

    const { fullName, departmentId, availability, skills, currentPassword, newPassword } = req.body || {};

    if (fullName && String(fullName).trim()) {
      user.fullName = String(fullName).trim();
    }
    if (departmentId !== undefined && user.roleKey !== ROLES.CUSTOMER) {
      user.departmentId = departmentId || null;
    }

    if (newPassword) {
      if (user.authProvider === 'local' && !verifyPassword(currentPassword || '', user.passwordHash)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_PASSWORD', message: 'Current password is incorrect.' }
        });
      }
      user.passwordHash = hashPassword(newPassword);
    }

    const tech = repo.getCollection('technicians').find((t) => t.userId === user.id);
    if (tech) {
      if (availability && ['Online', 'Busy', 'Offline', 'On Leave'].includes(availability)) {
        tech.availability = availability;
      }
      if (departmentId) {
        tech.departmentId = departmentId;
      }
      if (Array.isArray(skills)) {
        tech.skills = skills
          .map((s) => (typeof s === 'string' ? { name: s.trim(), proficiency: 4 } : s))
          .filter((s) => s && s.name);
      }
    }

    repo.persist({
      table: 'app_users',
      uniqueKey: user.email,
      row: {
        catalystZuid: user.catalystZuid,
        email: user.email,
        fullName: user.fullName,
        roleKey: user.roleKey,
        organizationId: user.organizationId,
        departmentId: user.departmentId || '',
        status: user.status
      }
    });

    recordAudit(repo, {
      actorUser: sanitizeUser(user),
      action: 'PROFILE_UPDATED',
      entityType: 'USER',
      entityId: user.id,
      details: `Updated own profile (${user.fullName})`
    });

    return res.json({
      success: true,
      data: buildAuthPayload(repo, user),
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/logout', requireAuth, (req, res) => {
    if (req.authPayload && req.authPayload.jti) {
      const revoked = repo.state.revokedTokens || (repo.state.revokedTokens = {});
      revoked[req.authPayload.jti] = req.authPayload.exp || Date.now() + 24 * 60 * 60 * 1000;
      repo.persist();
    }
    recordAudit(repo, {
      actorUser: req.authUser,
      action: 'USER_LOGOUT',
      entityType: 'USER',
      entityId: req.authUser.id,
      details: `Signed out (${req.authUser.email})`
    });
    res.json({ success: true, data: { loggedOut: true }, meta: { correlationId: req.correlationId } });
  });

  // --- Email Verification Workflow ---
  router.post('/send-verification', (req, res) => {
    const { email } = req.body || {};
    const user = repo.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'No registered user found for this email.' }
      });
    }
    const token = crypto.randomBytes(16).toString('hex');
    const store = repo.state.verificationTokens || (repo.state.verificationTokens = {});
    store[token] = {
      userId: user.id,
      email: user.email,
      expiresAt: Date.now() + 30 * 60 * 1000
    };
    repo.persist();
    const zohoMailLive = Boolean(process.env.ZOHO_MAIL_ACCESS_TOKEN && process.env.ZOHO_MAIL_ACCOUNT_ID);
    return res.json({
      success: true,
      data: {
        sent: true,
        deliveryMode: zohoMailLive ? 'ZOHO_MAIL_LIVE' : 'SANDBOX_MODE',
        message: zohoMailLive
          ? `Verification link dispatched to ${user.email}.`
          : `Zoho Mail is running in sandbox mode. Verification queued.`,
        ...(process.env.NODE_ENV !== 'production' ? { sandboxVerificationToken: token } : {})
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/verify-email', (req, res) => {
    const { token } = req.body || {};
    const store = repo.state.verificationTokens || {};
    const record = token ? store[String(token).trim()] : null;
    if (!record || Date.now() > record.expiresAt) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_OR_EXPIRED_TOKEN', message: 'Verification token is invalid or expired.' }
      });
    }
    const user = repo.findUserById(record.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Account not found.' }
      });
    }
    user.emailVerified = true;
    delete store[String(token).trim()];
    repo.persist({
      table: 'app_users',
      uniqueKey: user.email,
      row: {
        catalystZuid: user.catalystZuid,
        email: user.email,
        fullName: user.fullName,
        roleKey: user.roleKey,
        organizationId: user.organizationId,
        departmentId: user.departmentId || '',
        status: user.status
      }
    });
    recordAudit(repo, {
      actorUser: sanitizeUser(user),
      action: 'EMAIL_VERIFIED',
      entityType: 'USER',
      entityId: user.id,
      details: `Verified email for ${user.email}`
    });
    return res.json({ success: true, data: { emailVerified: true, email: user.email }, meta: { correlationId: req.correlationId } });
  });

  // --- Forgot Password & Account Recovery Workflow ---
  router.post('/forgot-password', (req, res) => {
    const { email } = req.body || {};
    if (!email) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Email address is required.' }
      });
    }
    const user = repo.findUserByEmail(email);
    const zohoMailLive = Boolean(process.env.ZOHO_MAIL_ACCESS_TOKEN && process.env.ZOHO_MAIL_ACCOUNT_ID);
    let sandboxRecoveryToken = null;
    if (user) {
      const resetToken = crypto.randomBytes(16).toString('hex');
      const store = repo.state.passwordResetTokens || (repo.state.passwordResetTokens = {});
      store[resetToken] = {
        userId: user.id,
        email: user.email,
        expiresAt: Date.now() + 20 * 60 * 1000
      };
      repo.persist();
      if (process.env.NODE_ENV !== 'production') {
        sandboxRecoveryToken = resetToken;
      }
      recordAudit(repo, {
        actorUser: sanitizeUser(user),
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'USER',
        entityId: user.id,
        details: `Initiated account recovery for ${user.email}`
      });
    }
    return res.json({
      success: true,
      data: {
        accepted: true,
        deliveryMode: zohoMailLive ? 'ZOHO_MAIL_LIVE' : 'SANDBOX_MODE',
        message: 'If an account exists for that email, recovery instructions have been generated.',
        ...(sandboxRecoveryToken ? { sandboxRecoveryToken } : {})
      },
      meta: { correlationId: req.correlationId }
    });
  });

  router.post('/reset-password', (req, res) => {
    const { token, newPassword } = req.body || {};
    if (!token || !newPassword || String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Valid recovery token and a new password (min 8 chars) are required.' }
      });
    }
    const store = repo.state.passwordResetTokens || {};
    const record = store[String(token).trim()];
    if (!record || Date.now() > record.expiresAt) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_OR_EXPIRED_TOKEN', message: 'Recovery token is invalid or expired.' }
      });
    }
    const user = repo.findUserById(record.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'RESOURCE_NOT_FOUND', message: 'Account not found.' }
      });
    }
    user.passwordHash = hashPassword(newPassword);
    delete store[String(token).trim()];
    repo.persist();
    recordAudit(repo, {
      actorUser: sanitizeUser(user),
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'USER',
      entityId: user.id,
      details: `Completed password recovery for ${user.email}`
    });
    return res.json({ success: true, data: { reset: true, email: user.email }, meta: { correlationId: req.correlationId } });
  });

  return router;
}

module.exports = { createAuthRouter };
