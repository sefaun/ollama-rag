/**
 * Custom error classes for better error handling
 */

export class AppError extends Error {
  constructor(message, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed') {
    super(message, 400);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

export class OllamaError extends AppError {
  constructor(message = 'Ollama service error') {
    super(message, 503);
  }
}

export class VectorStoreError extends AppError {
  constructor(message = 'Vector store error') {
    super(message, 500);
  }
}

export class DocumentProcessingError extends AppError {
  constructor(message = 'Document processing error') {
    super(message, 500);
  }
}
