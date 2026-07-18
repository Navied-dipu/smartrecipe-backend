import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { StatusCodes } from 'http-status-codes';
import { sendSuccess } from '../utils/apiResponse';

/**
 * GET /api/health
 * Returns the current health status of the API and its dependencies.
 */
export function getHealth(_req: Request, res: Response): void {
  const dbState = mongoose.connection.readyState;

  // Mongoose readyState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const dbStateMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const isHealthy = dbState === 1;

  sendSuccess(
    res,
    {
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: `${Math.floor(process.uptime())}s`,
      environment: process.env.NODE_ENV ?? 'development',
      services: {
        database: {
          status: dbStateMap[dbState] ?? 'unknown',
          healthy: isHealthy,
        },
      },
    },
    'Health check passed',
    isHealthy ? StatusCodes.OK : StatusCodes.SERVICE_UNAVAILABLE,
  );
}
