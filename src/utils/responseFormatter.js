/**
 * Standardized API response formatters
 */

/**
 * Success response format
 * @param {*} data - Response data
 * @param {string} message - Optional success message
 * @returns {object} Formatted response
 */
export function successResponse(data, message = null) {
  const response = {
    success: true,
    data,
  };

  if (message) {
    response.message = message;
  }

  return response;
}

/**
 * Error response format
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code
 * @param {*} details - Additional error details
 * @returns {object} Formatted error response
 */
export function errorResponse(message, statusCode = 500, details = null) {
  const response = {
    success: false,
    error: {
      message,
      statusCode,
    },
  };

  if (details) {
    response.error.details = details;
  }

  return response;
}

/**
 * Paginated response format
 * @param {Array} items - Array of items
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {number} total - Total items
 * @returns {object} Formatted paginated response
 */
export function paginatedResponse(items, page, limit, total) {
  return {
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}
