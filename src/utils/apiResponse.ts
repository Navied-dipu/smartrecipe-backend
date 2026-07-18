import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';

// ─── Generic API response shape ──────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  statusCode: number;
}

/**
 * Send a successful JSON response.
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode: number = StatusCodes.OK,
): Response {
  const body: ApiResponse<T> = { success: true, message, data, statusCode };
  return res.status(statusCode).json(body);
}

/**
 * Send an error JSON response.
 */
export function sendError(
  res: Response,
  message = 'An error occurred',
  statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR,
  error?: string,
): Response {
  const body: ApiResponse = { success: false, message, error, statusCode };
  return res.status(statusCode).json(body);
}
