import { toNodeHandler } from 'better-auth/node';
import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import apiRoutes from './routes';
import { auth } from './config/auth';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { requestLogger } from './middleware/requestLogger';

export function createApp(): Application {
  const app = express();

  // ─── Security headers ────────────────────────────────────────────────────
  app.use(helmet());

  // ─── CORS ────────────────────────────────────────────────────────────────
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. Postman, mobile apps, same-origin)
        if (!origin || config.cors.origins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS policy: origin '${origin}' not allowed`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );

  // ─── Rate limiting ───────────────────────────────────────────────────────
  app.use(
    '/api',
    rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.max,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests, please try again later.' },
    }),
  );

  // ─── Body parsing ────────────────────────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // ─── Request logging ─────────────────────────────────────────────────────
  app.use(requestLogger);

  // ─── Better Auth handler ─────────────────────────────────────────────────
  // Serves /api/auth/* (sign-up, sign-in, session, callback, etc.). Must run
  // after the body parser and BEFORE the API routes so auth endpoints resolve.
  // `app.use` (not the `*` wildcard) is the most reliable form on Express 4.
  app.use("/api/auth", toNodeHandler(auth));

  // ─── API routes ──────────────────────────────────────────────────────────
  app.use('/api', apiRoutes);

  // ─── 404 handler ─────────────────────────────────────────────────────────
  app.use(notFound);

  // ─── Global error handler ────────────────────────────────────────────────
  app.use(errorHandler);

  return app;
}
