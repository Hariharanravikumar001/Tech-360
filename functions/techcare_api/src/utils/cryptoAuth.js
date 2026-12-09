'use strict';

const crypto = require('crypto');

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

function getTokenSecret() {
  if (process.env.TECHCARE_TOKEN_SECRET) {
    return process.env.TECHCARE_TOKEN_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('TECHCARE_TOKEN_SECRET environment variable must be configured in production.');
  }
  return EPHEMERAL_DEV_SECRET;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function signSessionToken(user) {
  const payload = {
    jti: crypto.randomUUID(),
    sub: user.id,
    roleKey: user.roleKey,
    organizationId: user.organizationId,
    iat: Date.now(),
    exp: Date.now() + 24 * 60 * 60 * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getTokenSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getTokenSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch (_err) {
    return null;
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken
};
