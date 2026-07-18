import { createApp } from './app';
import { connectDB } from './config/database';
import { config } from './config';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  // 1. Connect to MongoDB first — fail fast if unreachable
  await connectDB();

  // 2. Build Express app
  const app = createApp();

  // 3. Start HTTP server
  const server = app.listen(config.port, () => {
    logger.info(`🚀  SmartRecipe API running on port ${config.port} [${config.nodeEnv}]`);
    logger.info(`📍  Health check → http://localhost:${config.port}/api/health`);
  });

  // ─── Graceful shutdown ──────────────────────────────────────────────────
  const gracefulShutdown = (signal: string): void => {
    logger.warn(`⚠️   ${signal} received — shutting down gracefully…`);
    server.close(() => {
      logger.info('🔒  HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGINT',  () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

  // Catch unhandled promise rejections (fail loud in dev)
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Rejection:', reason);
    if (config.isProd()) process.exit(1);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
