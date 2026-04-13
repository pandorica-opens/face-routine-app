import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/lib/db';
import * as schema from '@/lib/auth-schema';

const authOptions = {
  database: drizzleAdapter(db, {
    provider: 'pg' as const,
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Phase 1: no email verification step
    sendResetPassword: async ({ user, url }) => {
      // TODO: wire up a real email provider (e.g. Resend)
      // For now, log the reset link to the server console
      console.log(`[DEV] Password reset link for ${user.email}: ${url}`);
    },
  },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      },
    }),
    ...(process.env.APPLE_CLIENT_ID && {
      apple: {
        clientId: process.env.APPLE_CLIENT_ID!,
        clientSecret: process.env.APPLE_CLIENT_SECRET!,
      },
    }),
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,    // 30 days (D-03: persists across device restarts)
    updateAge: 60 * 60 * 24,          // refresh token every 24h
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,                 // 5 min client-side cache
    },
  },
} satisfies Parameters<typeof betterAuth>[0];

export const auth = betterAuth(authOptions);
