import { createApp } from '../src/app';
import { connectDB } from '../src/config/database';
import { config } from '../src/config';
import { logger } from '../src/utils/logger';

// Build the Express app once (module-level, reused across warm invocations).
const app = createApp();

// Cache the DB connection promise so we only connect on a cold start.
let dbReady: Promise<void> | null = null;
function ensureDB(): Promise<void> {
  if (!dbReady) {
    dbReady = connectDB().catch((err) => {
      dbReady = null; // allow retry on next invocation if it failed
      throw err;
    });
  }
  return dbReady;
}

/**
 * Vercel Node serverless entry.
 * Every request is forwarded here (see vercel.json rewrites) and handled by the
 * Express app. DB connection is established lazily on the first invocation.
 *
 * The handler signature matches Vercel's Node runtime: (req, res) => void|Promise.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any): Promise<void> {
  try {
    await ensureDB();
    // Delegate to Express (it's a (req, res) => void handler).
    app(req, res);
  } catch (err) {
    logger.error('Cold-start failure:', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Service unavailable' });
    }
  }
}

// Reference config so the module is initialized with env at load time.
void config.nodeEnv;
