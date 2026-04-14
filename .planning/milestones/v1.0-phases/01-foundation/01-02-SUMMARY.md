---
plan: 01-02
status: complete
tasks_completed: 3/3
commits:
  - ac26a5f feat(01-02): install Better Auth, generate auth schema, wire Drizzle adapter
  - 0b23501 feat(01-02): auth route handler, client, middleware, sign-up and sign-in screens
  - d18c55a feat(01-02): password reset flow, account page skeleton, Toaster
---

# Plan 01-02 Summary: Better Auth Setup

## What Was Built

**Better Auth 1.6.2** installed and wired with Drizzle adapter (PostgreSQL/Neon).

### Auth Schema (`lib/auth-schema.ts`)
Hand-written to match `@better-auth/cli generate` output (CLI could not run without DATABASE_URL set). Contains 4 tables:
- `user` — id (text PK), name, email (unique), emailVerified, image, createdAt, updatedAt
- `session` — id, expiresAt, token (unique), userId (FK → user), ipAddress, userAgent
- `account` — id, accountId, providerId, userId (FK → user), accessToken, refreshToken, password
- `verification` — id, identifier, value, expiresAt

`lib/schema.ts` updated: placeholder `user` table removed, replaced with `export { user } from './auth-schema'`. All FK columns changed from `uuid` to `text` to match Better Auth's string IDs.

### Auth Config (`lib/auth.ts`)
- email/password enabled, `requireEmailVerification: false`
- Google OAuth wired (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)
- Apple OAuth intentionally omitted (D-01)
- Session: 30-day expiry, 24h update age, 5-min cookie cache (D-03)

### API Route (`app/api/auth/[...all]/route.ts`)
- `export const { GET, POST } = toNextJsHandler(auth)`
- `export const runtime = 'nodejs'`

### Auth Client (`lib/auth-client.ts`)
- `createAuthClient` with `NEXT_PUBLIC_APP_URL`
- Exports: `signIn`, `signUp`, `signOut`, `useSession`

### Middleware (`middleware.ts`)
- Public paths: `/auth/sign-in`, `/auth/sign-up`, `/auth/reset-password`
- Matcher excludes static assets, manifest, sw.js

### Auth Screens (4 pages)
- **Sign up** — Google OAuth + email/password form, redirects to `/onboarding/wellness-disclaimer`, no Apple button (D-01)
- **Sign in** — single "Invalid email or password" error (never reveals which field), forgot password link
- **Reset password request** — sends link via `authClient.requestPasswordReset()`, shows confirmation card
- **Reset password confirm** — reads `?token=`, updates via `authClient.resetPassword()`, Toaster on success

### Account Page (`app/(app)/account/page.tsx`)
- Server component reading session via `auth.api.getSession()`
- Shows email, "Member since [Month Year]"
- Settings nav: Privacy, Notifications (coming soon), Help, AI Personalization
- `<SignOutButton>` client component handles `signOut()` + redirect

## Pending: Database Setup
`drizzle-kit push` must be run after Neon project is created and `DATABASE_URL` is added to `.env.local`.

Google OAuth redirect URI to configure in Google Cloud Console:
```
https://{YOUR_DOMAIN}/api/auth/callback/google
```
For local dev: `http://localhost:3000/api/auth/callback/google`

## Self-Check: PASSED
- [x] `better-auth: 1.6.2` in package.json
- [x] `lib/auth-schema.ts` exports `user` table
- [x] `lib/schema.ts` re-exports user from auth-schema (no duplicate)
- [x] `lib/auth.ts` has `expiresIn: 60 * 60 * 24 * 30`
- [x] No Apple OAuth anywhere
- [x] Route handler exports `GET`, `POST`, `runtime = 'nodejs'`
- [x] `lib/auth-client.ts` exports `signIn`, `signUp`, `signOut`, `useSession`
- [x] `npx tsc --noEmit` exits 0
