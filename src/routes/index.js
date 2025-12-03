import express from 'express';
import { validateBody } from '../middleware/validation.js';
import { querySchema, ingestSchema } from '../models/schemas.js';
import * as IngestController from '../controllers/IngestController.js';
import * as QueryController from '../controllers/QueryController.js';
import * as HealthController from '../controllers/HealthController.js';

const router = express.Router();

/**
 * API Routes
 * Base path: /api/v1
 */

// Health & Status Routes
router.get('/health', HealthController.healthCheck);
router.get('/stats', HealthController.getStats);
router.delete('/reset', HealthController.resetVectorStore);

// Ingestion Routes
router.post(
  '/ingest',
  validateBody(ingestSchema),
  IngestController.ingestDocuments
);
router.get('/ingest/stats', IngestController.getIngestionStats);

// Query Routes
router.post(
  '/query',
  validateBody(querySchema),
  QueryController.answerQuestion
);

// API Documentation endpoint
router.get('/', (req, res) => {
  res.json({
    message: 'RAG Documentation Q&A API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/v1/health - Check system health',
      stats: 'GET /api/v1/stats - Get system statistics',
      reset: 'DELETE /api/v1/reset - Clear vector store',
      ingest: 'POST /api/v1/ingest - Ingest documents',
      ingestStats: 'GET /api/v1/ingest/stats - Get ingestion statistics',
      query: 'POST /api/v1/query - Ask a question',
    },
    documentation: '/api/v1/docs',
  });
});

export default router;
