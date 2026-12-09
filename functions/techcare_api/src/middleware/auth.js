'use strict';

const { zcAuth } = require('@zcatalyst/auth');
const { ROLES } = require('../config/constants');
const { verifySessionToken } = require('../utils/cryptoAuth');

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

function hasCatalystRuntimeHeaders(req) {
  return Boolean(
    req.headers['x-zc-cookie'] ||
      req.headers['x-zc-project-id'] ||
      req.headers['x-zc-admin-cred-token'] ||
      req.headers['x-zc-user-cred-token'] ||
      process.env.X_ZOHO_CATALYST_IS_LOCAL === 'true'
  );
}

function attachAuth(repo) {
  return async (req, _res, next) => {
    try {
      const allowDemoHeader = process.env.ALLOW_DEMO_AUTH === 'true';
      const demoHeaderUserId = req.headers['x-techcare-user'];
      const customTokenHeader = req.headers['x-techcare-token'];
      const authHeader = req.headers.authorization || '';

      let catalystApp = null;
      if (hasCatalystRuntimeHeaders(req) || req.headers.cookie) {
        try {
          catalystApp = await zcAuth.init(req);
          await repo.attachCatalystApp(catalystApp);
        } catch (_catalystInitErr) {
          catalystApp = null;
        }
      }

      let resolvedUser = null;
      let resolvedPayload = null;
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';
      const sessionToken = customTokenHeader ? String(customTokenHeader).trim() : bearerToken;

      if (sessionToken) {
        if (allowDemoHeader && sessionToken.startsWith('demo:')) {
          resolvedUser = repo.findUserById(sessionToken.slice('demo:'.length).trim());
        } else {
          const payload = verifySessionToken(sessionToken);
          const revoked = repo.state.revokedTokens || {};
          if (payload && payload.sub && !(payload.jti && revoked[payload.jti])) {
            resolvedUser = repo.findUserById(payload.sub);
            resolvedPayload = payload;
          }
        }
      } else if (allowDemoHeader && demoHeaderUserId) {
        resolvedUser = repo.findUserById(String(demoHeaderUserId));
      } else if (catalystApp) {
        try {
          const currentUser = await catalystApp.getCurrentUser();
          if (currentUser && currentUser.email_id) {
            resolvedUser = repo.findUserByEmail(currentUser.email_id);
          }
        } catch (_catalystUserErr) {
          // Not authenticated via Catalyst session
        }
      }

      req.appRepo = repo;
      req.catalystApp = catalystApp;
      req.authPayload = resolvedPayload;
      req.authUser = resolvedUser && resolvedUser.status === 'Active' ? sanitizeUser(resolvedUser) : null;
      next();
    } catch (err) {
      next(err);
    }
  };
}

function requireAuth(req, res, next) {
  if (!req.authUser) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Please sign in to TechCare 360.'
      },
      meta: { correlationId: req.correlationId }
    });
  }
  return next();
}

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.authUser) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
        meta: { correlationId: req.correlationId }
      });
    }
    if (!allowedRoles.includes(req.authUser.roleKey)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN_ROLE',
          message: `Role '${req.authUser.roleKey}' is not authorized to perform this action.`
        },
        meta: { correlationId: req.correlationId }
      });
    }
    return next();
  };
}

function assertOrgAccess(req, organizationId) {
  if (req.authUser.roleKey === ROLES.CUSTOMER && req.authUser.organizationId !== organizationId) {
    const err = new Error('Customers cannot access records belonging to another organization.');
    err.statusCode = 403;
    err.code = 'FORBIDDEN_ORG_ISOLATION';
    throw err;
  }
}

module.exports = {
  sanitizeUser,
  attachAuth,
  requireAuth,
  requireRoles,
  assertOrgAccess
};
