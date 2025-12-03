import Joi from 'joi';

/**
 * Joi validation schemas for request validation
 */

export const querySchema = Joi.object({
  question: Joi.string().min(3).max(1000).required().messages({
    'string.empty': 'Question is required',
    'string.min': 'Question must be at least 3 characters',
    'string.max': 'Question cannot exceed 1000 characters',
    'any.required': 'Question is required',
  }),
  maxSources: Joi.number().integer().min(1).max(10).default(5).messages({
    'number.min': 'maxSources must be at least 1',
    'number.max': 'maxSources cannot exceed 10',
  }),
});

export const ingestSchema = Joi.object({
  force: Joi.boolean().default(false),
  clearExisting: Joi.boolean().default(false),
});
