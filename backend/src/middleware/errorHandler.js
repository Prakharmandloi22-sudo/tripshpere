const { v4: uuidv4 } = require('uuid');

function requestLogger(req, res, next) {
  req.id = req.headers['x-request-id'] || uuidv4();
  res.setHeader('x-request-id', req.id);

  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV !== 'test') {
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: duration,
        userRole: req.user ? req.user.role : 'ANONYMOUS'
      }));
    }
  });

  next();
}

function errorHandler(err, req, res, next) {
  const statusCode = err.status || err.statusCode || 500;
  const requestId = req.id || uuidv4();

  const response = {
    success: false,
    error: {
      code: err.code || (statusCode === 400 ? 'BAD_REQUEST' : statusCode === 404 ? 'NOT_FOUND' : 'INTERNAL_SERVER_ERROR'),
      message: err.message || 'An unexpected error occurred while processing the request',
      details: err.details || null
    },
    requestId
  };

  // Never expose raw stack traces in production or to public callers
  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  requestLogger,
  errorHandler
};
