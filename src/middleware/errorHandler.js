import logger from '../config/logger.js';
import config from '../config/index.js';
import { AppError } from '../models/errors.js';
import { errorResponse } from '../utils/responseFormatter.js';

/**
 * Global error handling middleware
 * Catches all errors and formats them consistently
 */
export function errorHandler(err, req, res, next) {
  // Log error
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  // Default error values
  let statusCode = 500;
  let message = 'Internal Server Error';
  let details = null;

  // Handle known errors
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === 'ValidationError') {
    // Joi validation errors
    statusCode = 400;
    message = 'Validation Error';
    details = err.details?.map((d) => d.message) || err.message;
  } else if (err.name === 'SyntaxError' && err.status === 400) {
    // JSON parsing errors
    statusCode = 400;
    message = 'Invalid JSON in request body';
  }

  // In production, don't leak error details
  if (config.isProduction && statusCode === 500) {
    message = 'An unexpected error occurred';
    details = null;
  } else if (config.isDevelopment) {
    // In development, include stack trace
    details = {
      message: err.message,
      stack: err.stack,
      ...(details && { validation: details }),
    };
  }

  // Send error response
  res.status(statusCode).json(errorResponse(message, statusCode, details));
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req, res) {
  logger.warn(`404 - Route not found: ${req.method} ${req.path}`);

  res.status(404).json(
    errorResponse(
      `Route ${req.method} ${req.path} not found`,
      404
    )
  );
}

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
