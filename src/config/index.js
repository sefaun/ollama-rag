import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Centralized configuration management
 * All environment variables are validated and have default values
 */
const config = {
  // Environment
  env: process.env.NODE_ENV || 'development',
  isDevelopment: process.env.NODE_ENV !== 'production',
  isProduction: process.env.NODE_ENV === 'production',

  // Server Configuration
  server: {
    port: parseInt(process.env.PORT, 10) || 3000,
    host: process.env.HOST || '0.0.0.0',
  },

  // Ollama Configuration
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama3.2',
    embeddingModel: process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text',
    timeout: parseInt(process.env.OLLAMA_TIMEOUT, 10) || 120000, // 2 minutes
  },

  // Vector Database Configuration
  vectorDB: {
    path: process.env.VECTOR_DB_PATH || './data/chromadb',
    collectionName: process.env.COLLECTION_NAME || 'documentation',
  },

  // Document Processing
  documents: {
    docsPath: process.env.DOCS_PATH || './docs',
    chunkSize: parseInt(process.env.CHUNK_SIZE, 10) || 1000,
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP, 10) || 200,
    supportedFormats: ['.md', '.txt', '.json'],
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    dir: process.env.LOG_DIR || './logs',
    maxFiles: '14d', // Keep logs for 14 days
    maxSize: '20m', // Max 20MB per log file
  },

  // RAG Configuration
  rag: {
    maxRetrievalResults: parseInt(process.env.MAX_RETRIEVAL_RESULTS, 10) || 5,
    maxContextLength: parseInt(process.env.MAX_CONTEXT_LENGTH, 10) || 4000,
    temperature: parseFloat(process.env.TEMPERATURE) || 0.7,
  },

  // Rate Limiting
  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
  },

  // CORS
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  },
};

// Validation
const validateConfig = () => {
  const required = [
    'ollama.baseUrl',
    'ollama.model',
    'ollama.embeddingModel',
  ];

  for (const key of required) {
    const keys = key.split('.');
    let value = config;
    for (const k of keys) {
      value = value[k];
    }
    if (!value) {
      throw new Error(`Missing required configuration: ${key}`);
    }
  }
};

validateConfig();

export default config;
