'use strict';

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `No API route matches ${req.method} ${req.originalUrl}`
    },
    meta: { correlationId: req.correlationId }
  });
}

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');

  if (statusCode >= 500) {
    console.error(`[${req.correlationId}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message: err.message || 'An unexpected error occurred.',
      details: err.details || []
    },
    meta: { correlationId: req.correlationId }
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
