const logger = require('../config/logger');

module.exports = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }

  if (err.code === 11000) {
    statusCode = 409;
    const dupKey = Object.keys(err.keyValue)[0];
    message = `Duplicate value for "${dupKey}": "${err.keyValue[dupKey]}"`;
  }

  if (err.isJoi) {
    statusCode = 400;
    message = err.details.map(d => d.message).join(', ');
  }

  logger.error({
    message: err.message,
    stack: err.stack,
    statusCode,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    requestId: req.id,
  });

  res.status(statusCode).json({
    message: statusCode < 500 ? message : 'Internal Server Error',
    requestId: req.id,
  });
};
