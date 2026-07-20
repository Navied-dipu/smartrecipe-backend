import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { mongoClient, mongoDb } from './mongo';

export const auth = betterAuth({
  database: mongodbAdapter(mongoDb, {
    client: mongoClient, // Required for Atlas replicaSet transactions
  }),
  emailAndPassword: {
    enabled: true,
  },
  secret: process.env.BETTER_AUTH_SECRET as string,
  baseURL: process.env.BETTER_AUTH_URL,
  // The frontend proxies /api/* (incl. /api/auth/*) to this backend via Next.js
  // rewrites, so the browser only ever sees localhost:3000. Cookies must be
  // host-scoped (no Domain) and sameSite: lax so they are forwarded on the
  // proxied same-site requests. `secure` is auto-disabled because baseURL is http.
  advanced: {
    cookiePrefix: 'better-auth',
    defaultCookieAttributes: {
      sameSite: 'lax',
      httpOnly: true,
      secure: false,
      path: '/',
    },
  },
  trustedOrigins: [
    // Support comma-separated origins, e.g. "http://localhost:3000,https://smartrecipe.vercel.app"
    ...(process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000')
      .split(',')
      .map((o) => o.trim()),
  ],
});
