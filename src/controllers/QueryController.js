import ragService from '../services/RAGService.js';
import logger from '../config/logger.js';
import { successResponse } from '../utils/responseFormatter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * Query Controller
 * Handles Q&A endpoints
 */

/**
 * Answer a question using RAG
 * POST /api/v1/query
 */
export const answerQuestion = asyncHandler(async (req, res) => {
  const { question, maxSources = 5 } = req.body;

  logger.info(`Received question: "${question}"`);

  // Process query through RAG pipeline
  const result = await ragService.query(question, maxSources);

  res.json(
    successResponse({
      question,
      answer: result.answer,
      sources: result.sources,
      metadata: {
        sourcesUsed: result.sources.length,
        timestamp: new Date().toISOString(),
      },
    })
  );
});
