import path from 'path';
import {
  findFilesRecursively,
  readFileContent,
  getFileExtension,
  getRelativePath,
} from '../utils/fileUtils.js';
import config from '../config/index.js';
import logger from '../config/logger.js';
import { DocumentProcessingError } from '../models/errors.js';

/**
 * Document Loader Service
 * Handles loading, processing, and chunking of documentation files
 */
class DocumentLoaderService {
  constructor() {
    this.docsPath = path.resolve(process.cwd(), config.documents.docsPath);
    this.chunkSize = config.documents.chunkSize;
    this.chunkOverlap = config.documents.chunkOverlap;
    this.supportedFormats = config.documents.supportedFormats;
  }

  /**
   * Get list of files to process (without loading content)
   * @returns {Promise<Array>} Array of file paths
   */
  async getFileList() {
    try {
      logger.info(`Scanning for files in: ${this.docsPath}`);

      const files = await findFilesRecursively(
        this.docsPath,
        this.supportedFormats
      );

      if (files.length === 0) {
        throw new DocumentProcessingError(
          `No supported files found in ${this.docsPath}`
        );
      }

      return files;
    } catch (error) {
      logger.error('Error getting file list:', error);
      throw new DocumentProcessingError(
        `Failed to get file list: ${error.message}`
      );
    }
  }

  /**
   * Load all documents from the docs directory
   * @returns {Promise<Array>} Array of processed document chunks
   */
  async loadDocuments() {
    try {
      logger.info(`Loading documents from: ${this.docsPath}`);

      const files = await this.getFileList();
      logger.info(`Found ${files.length} files to process`);

      // Process each file
      const allChunks = [];
      for (const file of files) {
        try {
          const chunks = await this.processFile(file);
          allChunks.push(...chunks);
        } catch (error) {
          logger.error(`Failed to process file ${file}:`, error);
          // Continue processing other files
        }
      }

      logger.info(
        `Successfully processed ${allChunks.length} chunks from ${files.length} files`
      );

      return allChunks;
    } catch (error) {
      logger.error('Error loading documents:', error);
      throw new DocumentProcessingError(
        `Failed to load documents: ${error.message}`
      );
    }
  }

  /**
   * Process a single file
   * @param {string} filePath - Path to the file
   * @returns {Promise<Array>} Array of document chunks
   */
  async processFile(filePath) {
    const content = await readFileContent(filePath);
    const extension = getFileExtension(filePath);
    const relativePath = getRelativePath(filePath, this.docsPath);
    
    let processedContent = content;
    
    // Handle different file types
    if (extension === '.json') {
      processedContent = this.processJsonFile(content, relativePath);
    } else if (extension === '.md') {
      processedContent = this.processMarkdownFile(content, relativePath);
    }

    // Chunk the content
    const chunks = this.chunkText(processedContent);

    // Create document objects with metadata
    return chunks.map((chunk, index) => ({
      content: chunk,
      metadata: {
        source: relativePath,
        file: path.basename(filePath),
        extension,
        chunkIndex: index,
        totalChunks: chunks.length,
      },
    }));
  }

  /**
   * Process JSON file (e.g., OpenAPI spec)
   * @param {string} content - File content
   * @param {string} source - Source file path
   * @returns {string} Processed content
   */
  processJsonFile(content, source) {
    try {
      const json = JSON.parse(content);

      // For OpenAPI specs, extract relevant information
      if (json.openapi || json.swagger) {
        return this.extractOpenApiContent(json);
      }

      // For other JSON files, stringify with formatting
      return JSON.stringify(json, null, 2);
    } catch (error) {
      logger.warn(`Failed to parse JSON file ${source}, using raw content`);
      return content;
    }
  }

  /**
   * Extract readable content from OpenAPI specification
   * @param {object} spec - OpenAPI specification
   * @returns {string} Formatted content
   */
  extractOpenApiContent(spec) {
    const parts = [];

    // Add title and description
    if (spec.info) {
      parts.push(`# ${spec.info.title || 'API Documentation'}`);
      if (spec.info.description) {
        parts.push(spec.info.description);
      }
      parts.push('');
    }

    // Extract paths/endpoints
    if (spec.paths) {
      parts.push('## API Endpoints\n');
      for (const [path, methods] of Object.entries(spec.paths)) {
        for (const [method, details] of Object.entries(methods)) {
          if (typeof details === 'object') {
            parts.push(`### ${method.toUpperCase()} ${path}`);
            if (details.summary) parts.push(details.summary);
            if (details.description) parts.push(details.description);
            parts.push('');
          }
        }
      }
    }

    return parts.join('\n');
  }

  /**
   * Process Markdown file
   * @param {string} content - File content
   * @param {string} source - Source file path
   * @returns {string} Processed content
   */
  processMarkdownFile(content, source) {
    // Currently just return as-is, but could add preprocessing here
    // e.g., extract titles, clean up formatting, etc.
    return content;
  }

  /**
   * Chunk text into smaller pieces with overlap
   * @param {string} text - Text to chunk
   * @returns {string[]} Array of text chunks
   */
  chunkText(text) {
    if (!text || text.length === 0) {
      return [];
    }

    const chunks = [];
    let startIndex = 0;
    
    while (startIndex < text.length) {
      const endIndex = Math.min(startIndex + this.chunkSize, text.length);
      let chunk = text.slice(startIndex, endIndex);

      // Try to break at sentence or paragraph boundary if not at end
      if (endIndex < text.length) {
        const lastPeriod = chunk.lastIndexOf('. ');
        const lastNewline = chunk.lastIndexOf('\n');
        const breakPoint = Math.max(lastPeriod, lastNewline);

        if (breakPoint > this.chunkSize * 0.5) {
          chunk = chunk.slice(0, breakPoint + 1);
        }
      }

      const trimmedChunk = chunk.trim();
      if (trimmedChunk.length > 0) {
        chunks.push(trimmedChunk);
      }

      // Calculate next start position with overlap
      const actualChunkLength = chunk.length;
      const nextStart = startIndex + actualChunkLength - this.chunkOverlap;
      
      // Ensure we always make progress
      startIndex = Math.max(nextStart, startIndex + 1);
    }

    return chunks;
  }

  /**
   * Get statistics about documents
   * @returns {Promise<object>} Document statistics
   */
  async getStats() {
    const files = await findFilesRecursively(
      this.docsPath,
      this.supportedFormats
    );

    const stats = {
      totalFiles: files.length,
      filesByType: {},
    };

    for (const file of files) {
      const ext = getFileExtension(file);
      stats.filesByType[ext] = (stats.filesByType[ext] || 0) + 1;
    }

    return stats;
  }
}

export default DocumentLoaderService;
