import DocumentLoaderService from '../services/DocumentLoaderService.js';
import vectorStoreService from '../services/VectorStoreService.js';
import logger from '../config/logger.js';
import { successResponse } from '../utils/responseFormatter.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * Ingest Controller
 * Handles document ingestion endpoints
 */

/**
 * Ingest all documents from docs folder with memory optimization
 * POST /api/v1/ingest
 */
export const ingestDocuments = asyncHandler(async (req, res) => {
  const { clearExisting = false } = req.body || {};

  logger.info('Starting document ingestion...', { clearExisting });

  // Clear existing documents if requested
  if (clearExisting) {
    await vectorStoreService.clear();
  }

  const documentLoader = new DocumentLoaderService();
  let totalProcessed = 0;
  let totalFiles = 0;

  try {
    // Get file list first to avoid loading all at once
    const files = await documentLoader.getFileList();
    totalFiles = files.length;
    
    if (files.length === 0) {
      return res.json(successResponse({ totalProcessed: 0, totalFiles: 0 }, 'No files found to process'));
    }

    logger.info(`Found ${files.length} files to process individually`);

    // Process files one by one to minimize memory usage
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      logger.info(`Processing file ${i + 1}/${files.length}: ${file}`);
      
      try {
        // Process single file
        const chunks = await documentLoader.processFile(file);
        
        if (chunks.length > 0) {
          // Process chunks in small batches
          const chunkBatchSize = 10;
          for (let j = 0; j < chunks.length; j += chunkBatchSize) {
            const chunkBatch = chunks.slice(j, j + chunkBatchSize);
            await vectorStoreService.addDocuments(chunkBatch);
            totalProcessed += chunkBatch.length;
            
            // Force garbage collection after each chunk batch
            if (global.gc) {
              global.gc();
            }
          }
        }
        
        logger.info(`File completed. Chunks: ${chunks.length}, Total processed: ${totalProcessed}`);
      } catch (error) {
        logger.error(`Failed to process file ${file}:`, error);
      }
    }

    // Get final stats
    const finalStats = await vectorStoreService.getStats();

    logger.info('Document ingestion completed', { totalProcessed, totalFiles });

    res.json(
      successResponse(
        {
          documentsAdded: totalProcessed,
          totalDocumentsInStore: finalStats.documentCount,
          filesProcessed: totalFiles,
          chunksProcessed: totalProcessed,
        },
        'Documents ingested successfully'
      )
    );
  } catch (error) {
    logger.error('Document ingestion failed:', error);
    throw error;
  }
});

/**
 * Get ingestion statistics
 * GET /api/v1/ingest/stats
 */
export const getIngestionStats = asyncHandler(async (req, res) => {
  const documentLoader = new DocumentLoaderService();
  const fileStats = await documentLoader.getStats();
  const vectorStats = await vectorStoreService.getStats();

  res.json(
    successResponse({
      files: fileStats,
      vectorStore: vectorStats,
    })
  );
});
