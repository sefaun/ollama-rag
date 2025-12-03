import app from './src/app.js';
import config from './src/config/index.js';
import logger from './src/config/logger.js';

/**
 * Server Entry Point
 */

let server;

/**
 * Start the server
 */
function startServer() {
  const { port, host } = config.server;

  server = app.listen(port, host, () => {
    logger.info(`🚀 Server started successfully`);
    logger.info(`📍 Environment: ${config.env}`);
    logger.info(`🌐 Server running on http://${host}:${port}`);
    logger.info(`📚 API Documentation: http://${host}:${port}/api/v1`);
    logger.info(`💚 Health Check: http://${host}:${port}/api/v1/health`);
    logger.info('');
    logger.info('📝 Available endpoints:');
    logger.info(`   POST   /api/v1/ingest - Ingest documents`);
    logger.info(`   POST   /api/v1/query - Ask questions`);
    logger.info(`   GET    /api/v1/health - Health check`);
    logger.info(`   GET    /api/v1/stats - Statistics`);
    logger.info(`   DELETE /api/v1/reset - Reset vector store`);
    logger.info('');
    logger.info('⚙️  Configuration:');
    logger.info(`   Ollama URL: ${config.ollama.baseUrl}`);
    logger.info(`   LLM Model: ${config.ollama.model}`);
    logger.info(`   Embedding Model: ${config.ollama.embeddingModel}`);
    logger.info(`   Docs Path: ${config.documents.docsPath}`);
    logger.info('');
  });

  // Handle server errors
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      logger.error(`Port ${port} is already in use`);
    } else {
      logger.error('Server error:', error);
    }
    process.exit(1);
  });
}

// Start the server
startServer();
