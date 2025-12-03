import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

/**
 * Recursively find all files with specified extensions in a directory
 * @param {string} dir - Directory to search
 * @param {string[]} extensions - Array of file extensions to include (e.g., ['.md', '.txt'])
 * @returns {Promise<string[]>} Array of file paths
 */
export async function findFilesRecursively(dir, extensions = []) {
  const files = [];

  if (!existsSync(dir)) {
    throw new Error(`Directory does not exist: ${dir}`);
  }

  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      // Recursively search subdirectories
      const subFiles = await findFilesRecursively(fullPath, extensions);
      files.push(...subFiles);
    } else if (entry.isFile()) {
      // Check if file has one of the allowed extensions
      const ext = path.extname(entry.name).toLowerCase();
      if (extensions.length === 0 || extensions.includes(ext)) {
        files.push(fullPath);
      }
    }
  }

  return files;
}

/**
 * Read file content with UTF-8 encoding
 * @param {string} filePath - Path to the file
 * @returns {Promise<string>} File content
 */
export async function readFileContent(filePath) {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch (error) {
    throw new Error(`Failed to read file ${filePath}: ${error.message}`);
  }
}

/**
 * Check if a path exists
 * @param {string} filePath - Path to check
 * @returns {boolean}
 */
export function pathExists(filePath) {
  return existsSync(filePath);
}

/**
 * Ensure directory exists, create if it doesn't
 * @param {string} dirPath - Directory path
 */
export async function ensureDirectory(dirPath) {
  if (!existsSync(dirPath)) {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

/**
 * Get file extension
 * @param {string} filePath - File path
 * @returns {string} Extension (e.g., '.md')
 */
export function getFileExtension(filePath) {
  return path.extname(filePath).toLowerCase();
}

/**
 * Get relative path from base directory
 * @param {string} filePath - Full file path
 * @param {string} baseDir - Base directory
 * @returns {string} Relative path
 */
export function getRelativePath(filePath, baseDir) {
  return path.relative(baseDir, filePath);
}
