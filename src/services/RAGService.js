import { Ollama } from 'ollama';
import config from '../config/index.js';
import logger from '../config/logger.js';
import vectorStoreService from './VectorStoreService.js';
import { OllamaError } from '../models/errors.js';

/**
 * RAG Service
 * Handles Retrieval Augmented Generation pipeline
 */
class RAGService {
  constructor() {
    this.ollama = new Ollama({ host: config.ollama.baseUrl });
  }

  /**
   * Answer a question using RAG
   * @param {string} question - User question
   * @param {number} maxSources - Maximum number of source documents to retrieve
   * @returns {Promise<object>} Answer with sources
   */
  async query(question, maxSources = 5) {
    try {
      logger.info(`Processing question: "${question}"`);

      // Step 1: Retrieve relevant context from vector store
      const relevantDocs = await vectorStoreService.search(
        question,
        maxSources
      );

      if (relevantDocs.length === 0) {
        return {
          answer:
            "I don't have any relevant information in the documentation to answer this question.",
          sources: [],
          context: '',
        };
      }

      // Step 2: Build context from retrieved documents
      const context = this.buildContext(relevantDocs);

      // Step 3: Generate answer using LLM
      const answer = await this.generateAnswer(question, context);

      // Step 4: Format sources
      const sources = this.formatSources(relevantDocs);

      logger.info('Successfully generated answer');

      return {
        answer,
        sources,
        context: context.substring(0, 500) + '...', // Preview of context used
      };
    } catch (error) {
      logger.error('Failed to process query:', error);
      throw error;
    }
  }

  /**
   * Build context string from relevant documents
   * @param {Array} documents - Retrieved documents
   * @returns {string} Context string
   */
  buildContext(documents) {
    const contextParts = [];
    let totalLength = 0;

    for (const doc of documents) {
      // Add document with source reference
      const source = doc.metadata?.source || 'Unknown';
      const content = `[Source: ${source}]\n${doc.content}`;

      // Check if adding this would exceed max context length
      if (totalLength + content.length > config.rag.maxContextLength) {
        break;
      }

      contextParts.push(content);
      totalLength += content.length;
    }

    return contextParts.join('\n\n---\n\n');
  }

  /**
   * Generate answer using Ollama LLM
   * @param {string} question - User question
   * @param {string} context - Retrieved context
   * @returns {Promise<string>} Generated answer
   */
  async generateAnswer(question, context) {
    const prompt = this.buildPrompt(question, context);

    try {
      logger.info('Generating answer with Ollama...');

      const response = await this.ollama.generate({
        model: config.ollama.model,
        prompt,
        stream: false,
        options: {
          temperature: config.rag.temperature,
          num_predict: 500, // Max tokens in response
        },
      });

      return response.response.trim();
    } catch (error) {
      logger.error('Failed to generate answer:', error);
      throw new OllamaError(
        `Failed to generate answer: ${error.message}`
      );
    }
  }

  /**
   * Build prompt for LLM
   * @param {string} question - User question
   * @param {string} context - Retrieved context
   * @returns {string} Formatted prompt
   */
  buildPrompt(question, context) {
    return `You are a helpful documentation assistant for the Helper API and related documentation.

Your task is to answer questions based ONLY on the provided context from the documentation.

Context from Documentation:
${context}

Question: ${question}

Instructions:
- Answer the question based on the context provided above
- Be concise and specific
- If the context doesn't contain enough information to answer the question fully, say so
- Do not make up information that isn't in the context
- Use a professional and helpful tone
- If relevant, mention which part of the documentation the information comes from

Answer:`;
  }

  /**
   * Format sources for response
   * @param {Array} documents - Retrieved documents
   * @returns {Array} Formatted sources
   */
  formatSources(documents) {
    return documents.map((doc, index) => ({
      index: index + 1,
      source: doc.metadata?.source || 'Unknown',
      file: doc.metadata?.file || 'Unknown',
      relevanceScore: (1 - doc.distance).toFixed(4), // Convert distance to similarity score
      preview: doc.content.substring(0, 200) + '...',
    }));
  }

  /**
   * Stream an answer (for future implementation)
   * @param {string} question - User question
   * @param {number} maxSources - Maximum number of source documents
   * @returns {Promise<AsyncGenerator>} Streaming response
   */
  async *streamQuery(question, maxSources = 5) {
    // Retrieve context
    const relevantDocs = await vectorStoreService.search(
      question,
      maxSources
    );
    const context = this.buildContext(relevantDocs);
    const prompt = this.buildPrompt(question, context);

    // Stream response from Ollama
    const response = await this.ollama.generate({
      model: config.ollama.model,
      prompt,
      stream: true,
      options: {
        temperature: config.rag.temperature,
      },
    });

    for await (const chunk of response) {
      yield chunk.response;
    }

    // Yield sources at the end
    yield {
      sources: this.formatSources(relevantDocs),
    };
  }

  /**
   * Test LLM connection
   * @returns {Promise<boolean>} Connection status
   */
  async testConnection() {
    try {
      await this.ollama.generate({
        model: config.ollama.model,
        prompt: 'Hello',
        stream: false,
      });
      return true;
    } catch (error) {
      logger.error('LLM connection test failed:', error);
      return false;
    }
  }
}

// Export singleton instance
const ragService = new RAGService();
export default ragService;
