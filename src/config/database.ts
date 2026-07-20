import mongoose from 'mongoose';
import { config } from './index';
import { mongoClient } from './mongo';
import { logger } from '../utils/logger';

/**
 * Connect to MongoDB via Mongoose. Better Auth's adapter uses the shared native
 * `mongoClient` (see ./mongo), which we connect here as well so both share the
 * same cluster. Exits the process with code 1 on failure.
 */
export async function connectDB(): Promise<void> {
  try {
    mongoose.set('strictQuery', true);

    // Connect the Better Auth native client (provides the `Db` for its adapter)
    await mongoClient.connect();

    const conn = await mongoose.connect(config.mongo.uri, {
      // Mongoose 7+ uses these defaults, listed here for clarity
      dbName: 'smartrecipe',
      serverSelectionTimeoutMS: 5000,
    });

    logger.info(`✅  MongoDB connected: ${conn.connection.host}`);

    // Graceful disconnect on SIGINT / SIGTERM
    const disconnect = async (): Promise<void> => {
      await mongoose.disconnect();
      await mongoClient.close().catch(() => undefined);
      logger.info('🔌  MongoDB disconnected (process terminated)');
    };

    process.on('SIGINT', disconnect);
    process.on('SIGTERM', disconnect);
  } catch (error) {
    logger.error('❌  MongoDB connection error:', error);
    process.exit(1);
  }
}
