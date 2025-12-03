import { Ollama } from 'ollama';
import config from '../config/index.js';
import logger from '../config/logger.js';
import { VectorStoreError, OllamaError } from '../models/errors.js';
import fs from 'fs/promises';
import path from 'path';

/**
 * Vector Store Service
 * Manages in-memory vector database and embeddings with Ollama
 * Using simple in-memory storage instead of ChromaDB to avoid server dependency
 */
class VectorStoreService {
  constructor() {
    this.ollama = null;
    this.initialized = false;
    // Simple in-memory storage
    this.documents = [];
    this.embeddings = [];
    this.metadatas = [];
    this.ids = [];
    this.persistPath = null;
  }

  /**
   * Initialize Ollama client and load persisted data
   */
  async initialize() {
    if (this.initialized) {
      return;
    }

    try {
      logger.info('Initializing Vector Store Service...');

      // Initialize Ollama client
      this.ollama = new Ollama({ host: config.ollama.baseUrl });

      // Test Ollama connection
      try {
        await this.ollama.list();
        logger.info('Ollama connection successful');
      } catch (error) {
        throw new OllamaError(
          `Failed to connect to Ollama at ${config.ollama.baseUrl}: ${error.message}`
        );
      }

      // Setup persistence path
      const dbPath = path.resolve(process.cwd(), config.vectorDB.path);
      await fs.mkdir(dbPath, { recursive: true });
      this.persistPath = path.join(dbPath, 'vectors.json');

      // Load persisted data if exists
      try {
        const data = await fs.readFile(this.persistPath, 'utf-8');
        const parsed = JSON.parse(data);
        this.documents = parsed.documents || [];
        this.embeddings = parsed.embeddings || [];
        this.metadatas = parsed.metadatas || [];
        this.ids = parsed.ids || [];
        logger.info(`Loaded ${this.documents.length} persisted documents`);
      } catch (error) {
        // File doesn't exist or is invalid, start fresh
        logger.info('No persisted data found, starting fresh');
      }

      this.initialized = true;
      logger.info('Vector Store Service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Vector Store Service:', error);
      throw error;
    }
  }

  /**
   * Generate embeddings using Ollama
   * @param {string} text - Text to embed
   * @returns {Promise<number[]>} Embedding vector
   */
  async generateEmbedding(text) {
    try {
      const response = await this.ollama.embeddings({
        model: config.ollama.embeddingModel,
        prompt: text,
      });

      return response.embedding;
    } catch (error) {
      logger.error('Failed to generate embedding:', error);
      throw new OllamaError(
        `Failed to generate embedding: ${error.message}`
      );
    }
  }

  /**
   * Add documents to the vector store with memory optimization
   * @param {Array} documents - Array of document objects with content and metadata
   * @returns {Promise<object>} Ingestion statistics
   */
  async addDocuments(documents) {
    await this.initialize();

    if (!documents || documents.length === 0) {
      throw new VectorStoreError('No documents provided');
    }

    logger.info(`Adding ${documents.length} documents to vector store...`);

    try {
      // Very small batch size for embedding generation to reduce memory usage
      const batchSize = 2;
      let addedCount = 0;

      for (let i = 0; i < documents.length; i += batchSize) {
        const batch = documents.slice(i, i + batchSize);

        // Process each document in the batch
        const batchResults = [];
        for (const doc of batch) {
          try {
            // Generate unique ID
            const id = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // Generate embedding
            const embedding = await this.generateEmbedding(doc.content);

            batchResults.push({
              id,
              embedding,
              content: doc.content,
              metadata: doc.metadata || {}
            });

            // Small delay to prevent overwhelming Ollama
            await new Promise(resolve => setTimeout(resolve, 100));
          } catch (error) {
            logger.error(`Failed to process document: ${error.message}`);
            // Continue with other documents
          }
        }

        // Add successful results to storage
        for (const result of batchResults) {
          this.ids.push(result.id);
          this.embeddings.push(result.embedding);
          this.documents.push(result.content);
          this.metadatas.push(result.metadata);
          addedCount++;
        }

        // Persist after each batch to avoid memory buildup
        await this.persist();

        logger.info(
          `Processed batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(documents.length / batchSize)} - Added: ${batchResults.length}`
        );

        // Force garbage collection if available
        if (global.gc) {
          global.gc();
        }
      }

      logger.info(
        `Successfully added ${addedCount} documents to vector store`
      );

      return {
        documentsAdded: addedCount,
        collectionName: config.vectorDB.collectionName,
      };
    } catch (error) {
      logger.error('Failed to add documents:', error);
      throw new VectorStoreError(
        `Failed to add documents: ${error.message}`
      );
    }
  }

  /**
   * Persist data to disk
   */
  async persist() {
    try {
      const data = JSON.stringify({
        documents: this.documents,
        embeddings: this.embeddings,
        metadatas: this.metadatas,
        ids: this.ids,
      });
      await fs.writeFile(this.persistPath, data, 'utf-8');
      logger.debug('Data persisted successfully');
    } catch (error) {
      logger.error('Failed to persist data:', error);
    }
  }

  /**
   * Search for similar documents using cosine similarity
   * @param {string} query - Search query
   * @param {number} k - Number of results to return
   * @returns {Promise<Array>} Array of similar documents
   */
  async search(query, k = 5) {
    await this.initialize();

    try {
      logger.info(`Searching for: "${query}"`);

      if (this.documents.length === 0) {
        logger.warn('No documents in vector store');
        return [];
      }

      // Generate query embedding
      const queryEmbedding = await this.generateEmbedding(query);

      // Calculate cosine similarity for all documents
      const similarities = this.embeddings.map((docEmbedding, index) => {
        const similarity = this.cosineSimilarity(queryEmbedding, docEmbedding);
        return {
          index,
          similarity,
          distance: 1 - similarity, // Convert similarity to distance
        };
      });

      // Sort by similarity (highest first) and take top k
      similarities.sort((a, b) => b.similarity - a.similarity);
      const topResults = similarities.slice(0, k);

      // Format results
      const documents = topResults.map((result) => ({
        content: this.documents[result.index],
        metadata: this.metadatas[result.index] || {},
        distance: result.distance,
      }));

      logger.info(`Found ${documents.length} similar documents`);
      return documents;
    } catch (error) {
      logger.error('Search failed:', error);
      throw new VectorStoreError(`Search failed: ${error.message}`);
    }
  }

  /**
   * Calculate cosine similarity between two vectors
   * @param {number[]} vectorA
   * @param {number[]} vectorB
   * @returns {number} Similarity score (0-1)
   */
  cosineSimilarity(vectorA, vectorB) {
    if (vectorA.length !== vectorB.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      magnitudeA += vectorA[i] * vectorA[i];
      magnitudeB += vectorB[i] * vectorB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
      return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Get collection statistics
   * @returns {Promise<object>} Collection stats
   */
  async getStats() {
    await this.initialize();

    try {
      return {
        collectionName: config.vectorDB.collectionName,
        documentCount: this.documents.length,
        embeddingModel: config.ollama.embeddingModel,
      };
    } catch (error) {
      logger.error('Failed to get stats:', error);
      throw new VectorStoreError(
        `Failed to get stats: ${error.message}`
      );
    }
  }

  /**
   * Clear all documents from the collection
   * @returns {Promise<object>} Result of clear operation
   */
  async clear() {
    await this.initialize();

    try {
      logger.info('Clearing vector store...');

      // Clear in-memory storage
      this.documents = [];
      this.embeddings = [];
      this.metadatas = [];
      this.ids = [];

      // Persist empty state
      await this.persist();

      logger.info('Vector store cleared successfully');

      return {
        success: true,
        message: 'Vector store cleared',
      };
    } catch (error) {
      logger.error('Failed to clear vector store:', error);
      throw new VectorStoreError(
        `Failed to clear vector store: ${error.message}`
      );
    }
  }

  /**
   * Check if Ollama is available and has required models
   * @returns {Promise<object>} Ollama status
   */
  async checkOllamaStatus() {
    try {
      // Initialize Ollama if not done yet
      if (!this.ollama) {
        this.ollama = new Ollama({ host: config.ollama.baseUrl });
      }

      const models = await this.ollama.list();
      const modelNames = models.models.map((m) => m.name);

      const hasLLM = modelNames.some((name) =>
        name.includes(config.ollama.model)
      );
      const hasEmbedding = modelNames.some((name) =>
        name.includes(config.ollama.embeddingModel)
      );

      return {
        connected: true,
        models: modelNames,
        hasRequiredLLM: hasLLM,
        hasRequiredEmbedding: hasEmbedding,
        requiredLLM: config.ollama.model,
        requiredEmbedding: config.ollama.embeddingModel,
      };
    } catch (error) {
      return {
        connected: false,
        error: error.message,
      };
    }
  }
}

// Export singleton instance
const vectorStoreService = new VectorStoreService();
export default vectorStoreService;
