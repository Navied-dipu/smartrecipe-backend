import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { sendError } from '../utils/apiResponse';

/**
 * Catch-all 404 middleware — place AFTER all route definitions.
 */
export function notFound(req: Request, res: Response, _next: NextFunction): void {
  sendError(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    StatusCodes.NOT_FOUND,
  );
}
