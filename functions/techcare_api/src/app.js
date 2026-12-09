'use strict';

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { TechCareRepository } = require('./store/repository');
const { attachAuth } = require('./middleware/auth');
const { idempotencyMiddleware } = require('./middleware/idempotency');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { createAuthRouter } = require('./routes/auth');
const { createCustomersRouter } = require('./routes/customers');
const { createTicketsRouter } = require('./routes/tickets');
const { createIncidentsRouter } = require('./routes/incidents');
const { createOperationsRouter } = require('./routes/operations');
const { createGovernanceRouter } = require('./routes/governance');
const { createEnterpriseRouter } = require('./routes/enterprise');
const { createOperationsSuiteRouter } = require('./routes/operationsSuite');
const { createSubscriptionsRouter } = require('./routes/subscriptions');

function createApp(options = {}) {
  const repo = options.repo || new TechCareRepository({ persistPath: options.persistPath });
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.use((req, res, next) => {
    req.correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
    res.setHeader('X-Correlation-Id', req.correlationId);
    next();
  });

  app.use(attachAuth(repo));

  // Ensure any async Catalyst Cache / Data Store writes complete before serverless handler responds
  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }
    const origJson = res.json.bind(res);
    res.json = (body) => {
      if (!repo.hasPendingCloudSync()) {
        return origJson(body);
      }
      repo
        .flushCloudSync()
        .catch(() => {})
        .finally(() => origJson(body));
      return res;
    };
    return next();
  });

  const apiRouter = express.Router();
  apiRouter.use(idempotencyMiddleware(repo));

  apiRouter.get('/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        service: 'techcare_api',
        project: 'TECH360',
        dataStoreMode: repo.mode,
        timestamp: new Date().toISOString()
      }
    });
  });

  apiRouter.use('/auth', createAuthRouter(repo));
  apiRouter.use('/', createCustomersRouter(repo));
  apiRouter.use('/tickets', createTicketsRouter(repo));
  apiRouter.use('/', createIncidentsRouter(repo));
  apiRouter.use('/', createOperationsRouter(repo));
  apiRouter.use('/', createGovernanceRouter(repo));
  apiRouter.use('/', createEnterpriseRouter(repo));
  apiRouter.use('/', createOperationsSuiteRouter(repo));
  apiRouter.use('/', createSubscriptionsRouter(repo));

  // Support both direct `/api/v1/*` and Catalyst `/server/techcare_api/api/v1/*` paths
  app.use('/api/v1', apiRouter);
  app.use('/server/techcare_api/api/v1', apiRouter);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      data: { name: 'TechCare 360 Catalyst API', health: '/api/v1/health' }
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, repo };
}

module.exports = { createApp };
