import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { sendError } from '../utils/apiResponse';
import { logger } from '../utils/logger';

// ─── Custom AppError class ────────────────────────────────────────────────────
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

// ─── Global error handler middleware ─────────────────────────────────────────
// Must have 4 parameters so Express recognises it as an error handler
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    sendError(res, err.message, StatusCodes.UNPROCESSABLE_ENTITY);
    return;
  }

  // Mongoose cast error (bad ObjectId)
  if (err.name === 'CastError') {
    sendError(res, 'Invalid resource identifier', StatusCodes.BAD_REQUEST);
    return;
  }

  // Mongoose duplicate key
  if ((err as NodeJS.ErrnoException).code === '11000') {
    sendError(res, 'Duplicate field value', StatusCodes.CONFLICT);
    return;
  }

  // Unknown / unhandled errors
  logger.error('Unhandled error:', err);
  sendError(res, 'Internal server error', StatusCodes.INTERNAL_SERVER_ERROR,
    process.env.NODE_ENV === 'development' ? err.stack : undefined);
}
