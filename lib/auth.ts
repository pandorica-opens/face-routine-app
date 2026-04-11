import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/lib/db';

const authOptions = {
  database: drizzleAdapter(db, {
    provider: 'pg' as const,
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

type AuthInstance = ReturnType<typeof betterAuth<typeof authOptions>>;

let _auth: AuthInstance | undefined;

function getAuth(): AuthInstance {
  if (!_auth) {
    _auth = betterAuth(authOptions);
  }
  return _auth;
}

export const auth = new Proxy({} as AuthInstance, {
  get(_target, prop) {
    return Reflect.get(getAuth(), prop);
  },
});
