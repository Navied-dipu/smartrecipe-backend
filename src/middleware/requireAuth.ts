import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { sendError } from '../utils/apiResponse';
import { AppError } from './errorHandler';
import { logger } from '../utils/logger';
import { auth } from '../config/auth';
import { fromNodeHeaders } from 'better-auth/node';

// ─── Better Auth user shape ───────────────────────────────────────────────────
// Matches the `user` document managed by Better Auth in MongoDB.
// Only the fields we rely on app-side are typed here.
export interface AuthUser {
  id: string;            // Better Auth user id (string, NOT ObjectId)
  name?: string;
  email?: string;
  image?: string | null;
}

// ─── Express Request augmentation ─────────────────────────────────────────────
// Makes `req.user` available (and typed) across the app.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * requireAuth — protects routes that need a logged-in Better Auth user.
 *
 * ── TODO (Better Auth wiring) ────────────────────────────────────────────────
 * Better Auth manages its own `session` collection and issues a session cookie
 * (default name: `better-auth_cookie`) plus an optional Bearer token. This
 * placeholder verifies the session by calling Better Auth's session API. Swap
 * the block marked `TODO: replace with real Better Auth session lookup` with:
 *
 *   import { auth } from '../config/auth'; // your betterAuth() instance
 *   const session = await auth.api.getSession({ headers: req.headers });
 *   if (!session?.user) throw new AppError('Not authenticated', 401);
 *   req.user = { id: session.user.id, name: session.user.name, ... };
 *
 * The `auth` instance itself is created in `src/config/auth.ts` (TODO: create
 * it with the MongoDB adapter). Until that exists, this falls back to reading
 * the user id from the `x-user-id` header so the endpoints are testable.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    // ── DEV-ONLY fallback: when Better Auth routes aren't mounted, allow a
    // ── trusted x-user-id header so endpoints stay testable. Remove this block
    // ── once /api/auth/* (betterAuth handler) is mounted in the app.
    if (process.env.NODE_ENV !== 'production' && req.header('x-user-id')) {
      req.user = { id: req.header('x-user-id') as string };
      next();
      return;
    }

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers)
    });

    if (!session?.user) {
      throw new AppError('Authentication required', StatusCodes.UNAUTHORIZED);
    }

    req.user = { 
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    };
    next();
  } catch (err) {
    if (err instanceof AppError) {
      sendError(_res, err.message, err.statusCode);
      return;
    }
    logger.error('requireAuth error:', err);
    sendError(_res, 'Authentication failed', StatusCodes.UNAUTHORIZED);
  }
}
