import { ValidationError } from '../models/errors.js';

/**
 * Validation middleware factory
 * Creates middleware that validates request data against a Joi schema
 */
export function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false, // Return all errors
      stripUnknown: true, // Remove unknown properties
    });

    if (error) {
      const errorMessage = error.details
        .map((detail) => detail.message)
        .join(', ');

      return next(new ValidationError(errorMessage));
    }

    // Replace request property with validated value (includes defaults)
    req[property] = value;
    next();
  };
}

/**
 * Validate request body
 */
export function validateBody(schema) {
  return validate(schema, 'body');
}

/**
 * Validate query parameters
 */
export function validateQuery(schema) {
  return validate(schema, 'query');
}

/**
 * Validate route parameters
 */
export function validateParams(schema) {
  return validate(schema, 'params');
}
