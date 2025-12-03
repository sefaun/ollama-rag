import vectorStoreService from '../services/VectorStoreService.js';
import config from '../config/index.js';
import { successResponse } from '../utils/responseFormatter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * Health Controller
 * Handles health check and system status endpoints
 */

/**
 * Health check endpoint
 * GET /api/v1/health
 */
export const healthCheck = asyncHandler(async (req, res) => {
  const startTime = Date.now();

  // Check Ollama status
  const ollamaStatus = await vectorStoreService.checkOllamaStatus();

  // Check vector store
  let vectorStoreStatus;
  try {
    const stats = await vectorStoreService.getStats();
    vectorStoreStatus = {
      status: 'healthy',
      ...stats,
    };
  } catch (error) {
    vectorStoreStatus = {
      status: 'unhealthy',
      error: error.message,
    };
  }

  // Overall system health
  const isHealthy =
    ollamaStatus.connected &&
    ollamaStatus.hasRequiredLLM &&
    ollamaStatus.hasRequiredEmbedding &&
    vectorStoreStatus.status === 'healthy';

  const responseTime = Date.now() - startTime;

  res.status(isHealthy ? 200 : 503).json(
    successResponse({
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      responseTime: `${responseTime}ms`,
      services: {
        ollama: ollamaStatus,
        vectorStore: vectorStoreStatus,
      },
      config: {
        model: config.ollama.model,
        embeddingModel: config.ollama.embeddingModel,
        environment: config.env,
      },
    })
  );
});

/**
 * Get system statistics
 * GET /api/v1/stats
 */
export const getStats = asyncHandler(async (req, res) => {
  const vectorStats = await vectorStoreService.getStats();

  res.json(
    successResponse({
      vectorStore: vectorStats,
      config: {
        chunkSize: config.documents.chunkSize,
        chunkOverlap: config.documents.chunkOverlap,
        maxRetrievalResults: config.rag.maxRetrievalResults,
      },
    })
  );
});

/**
 * Reset vector store
 * DELETE /api/v1/reset
 */
export const resetVectorStore = asyncHandler(async (req, res) => {
  const result = await vectorStoreService.clear();

  res.json(
    successResponse(result, 'Vector store has been reset successfully')
  );
});
