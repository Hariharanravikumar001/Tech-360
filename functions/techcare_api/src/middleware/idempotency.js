'use strict';

function idempotencyMiddleware(repo) {
  return (req, res, next) => {
    if (req.method !== 'POST') return next();
    const key = req.headers['idempotency-key'];
    if (!key) return next();

    const scopedKey = `${req.authUser ? req.authUser.id : 'anon'}:${req.originalUrl}:${key}`;
    const store = repo.state.idempotencyKeys || {};
    if (store[scopedKey]) {
      const cached = store[scopedKey];
      return res.status(cached.statusCode).json(cached.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        repo.state.idempotencyKeys[scopedKey] = {
          statusCode: res.statusCode,
          body,
          createdAt: new Date().toISOString()
        };
        repo.persist();
      }
      return originalJson(body);
    };

    return next();
  };
}

module.exports = {
  idempotencyMiddleware
};
