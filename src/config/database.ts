import mongoose from 'mongoose';
import { config } from './index';
import { logger } from '../utils/logger';

/**
 * Connect to MongoDB via Mongoose.
 * Exits the process with code 1 on failure so the container/PM2 can restart.
 */
export async function connectDB(): Promise<void> {
  try {
    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(config.mongo.uri, {
      // Mongoose 7+ uses these defaults, listed here for clarity
      serverSelectionTimeoutMS: 5000,
    });

    logger.info(`✅  MongoDB connected: ${conn.connection.host}`);

    // Graceful disconnect on SIGINT / SIGTERM
    const disconnect = async (): Promise<void> => {
      await mongoose.disconnect();
      logger.info('🔌  MongoDB disconnected (process terminated)');
    };

    process.on('SIGINT', disconnect);
    process.on('SIGTERM', disconnect);
  } catch (error) {
    logger.error('❌  MongoDB connection error:', error);
    process.exit(1);
  }
}
