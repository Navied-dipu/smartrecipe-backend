import dotenv from 'dotenv';
import path from 'path';

// Load .env file from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ─── Helper: require a variable or blow up at startup ───────────────────────
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

// ─── Exported Config Object ──────────────────────────────────────────────────
export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '5000', 10),

  mongo: {
    uri: requireEnv('MONGO_URI'),
  },

  cors: {
    // Support multiple origins separated by commas
    origins: (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000').split(',').map((o) => o.trim()),
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '900000', 10),   // 15 min
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS ?? '100', 10),
  },

  isDev(): boolean {
    return this.nodeEnv === 'development';
  },

  isProd(): boolean {
    return this.nodeEnv === 'production';
  },
} as const;
