import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/lib/db';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Phase 1: no email verification step
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
    // Apple OAuth intentionally omitted — D-01: deferred post-MVP
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,    // 30 days (D-03: persists across device restarts)
    updateAge: 60 * 60 * 24,          // refresh token every 24h
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,                 // 5 min client-side cache
    },
  },
});
