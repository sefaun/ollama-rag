import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import 'express-async-errors';
import config from './config/index.js';
import logger from './config/logger.js';
import routes from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorHandler.js';

/**
 * Express Application Setup
 */
const app = express();

// Trust proxy (if behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: config.cors.origin,
    credentials: config.cors.credentials,
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    error: {
      message: 'Too many requests, please try again later.',
      statusCode: 429,
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
app.use(requestLogger);

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'RAG Documentation Q&A API',
    version: '1.0.0',
    status: 'running',
    apiDocs: '/api/v1',
  });
});

// API routes
app.use('/api/v1', routes);

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

export default app;
