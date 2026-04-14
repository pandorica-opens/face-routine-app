---
phase: 01-foundation
plan: 10
subsystem: auth
tags: [apple-oauth, social-auth, analytics, env-config]
dependency_graph:
  requires: []
  provides: [apple-oauth-config, apple-sign-in-ui]
  affects: [lib/auth.ts, app/auth/sign-up/page.tsx, app/auth/sign-in/page.tsx, lib/analytics.ts, .env.example]
tech_stack:
  added: []
  patterns: [conditional-spread-socialProvider, static-apple-client-secret]
key_files:
  created: []
  modified:
    - lib/auth.ts
    - .env.example
    - lib/analytics.ts
    - app/auth/sign-up/page.tsx
    - app/auth/sign-in/page.tsx
decisions:
  - "Used static APPLE_CLIENT_SECRET env var approach instead of dynamic jose JWT generation — simpler, no async init complexity, user pre-generates the JWT client secret once"
  - "Apple socialProvider conditionally spread (only enabled when APPLE_CLIENT_ID env var is set) so app works without Apple credentials in development"
metrics:
  duration: ~10 minutes
  completed: "2026-04-11"
  tasks_completed: 2
  files_modified: 5
---

# Phase 01 Plan 10: Apple OAuth Integration Summary

Apple OAuth (AUTH-03 / SC1) configured in Better Auth alongside existing Google OAuth; Apple sign-in buttons added to both sign-up and sign-in pages using static pre-generated JWT client secret pattern.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Add Apple OAuth socialProvider to Better Auth config | 33a372b | lib/auth.ts, .env.example, lib/analytics.ts |
| 2 | Add Apple sign-in buttons to sign-up and sign-in pages | 4acc812 | app/auth/sign-up/page.tsx, app/auth/sign-in/page.tsx |

## What Was Built

**Task 1 — Better Auth Apple socialProvider:**
- Added conditional `apple:` spread to `socialProviders` in `lib/auth.ts` — only enabled when `APPLE_CLIENT_ID` env var is present, so development without Apple credentials continues to work
- Documented all Apple OAuth env vars in `.env.example`: `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
- Updated `lib/analytics.ts` `signUpCompleted` and `signInCompleted` method type unions from `'email' | 'google'` to `'email' | 'google' | 'apple'`

**Task 2 — Apple sign-in buttons:**
- Added `handleAppleSignIn` to `app/auth/sign-up/page.tsx` — fires `analytics.signUpCompleted('apple')` then redirects to `/onboarding/wellness-disclaimer`
- Added `handleAppleSignIn` to `app/auth/sign-in/page.tsx` — fires `analytics.signInCompleted('apple')` then redirects to `/`
- Apple button positioned after Google button, before the "or" divider, with standard Apple SVG icon (Apple logo path)
- Button className matches Google button exactly: `w-full h-[44px] flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium hover:bg-accent transition-colors`

## Decisions Made

1. **Static APPLE_CLIENT_SECRET over dynamic jose JWT generation:** Better Auth's Apple `AppleOptions` extends `ProviderOptions` which accepts `clientSecret?: string`. The plan explicitly noted this as the preferred simpler approach. User pre-generates the Apple JWT client secret (valid for 180 days max per Apple's policy) and stores it as `APPLE_CLIENT_SECRET`. This avoids async init complexity in the singleton auth pattern.

2. **Conditional spread pattern:** `...(process.env.APPLE_CLIENT_ID && { apple: { ... } })` — mirrors existing pattern conventions and allows development without Apple credentials.

## Deviations from Plan

None — plan executed exactly as written. Used the "IMPORTANT SIMPLIFICATION" static secret approach described in the plan's Task 1 action block, which the plan explicitly preferred if it compiles cleanly (it does).

## Verification Results

All 5 plan verification checks pass:
1. `grep -n "apple:" lib/auth.ts` — match found at line 19 inside socialProviders
2. `grep -n "Continue with Apple" app/auth/sign-up/page.tsx app/auth/sign-in/page.tsx` — matches on both pages
3. `grep "APPLE_CLIENT_ID" .env.example` — match found
4. `grep "'apple'" lib/analytics.ts` — matches in both signUpCompleted and signInCompleted
5. `npx tsc --noEmit` — exits 0

## Known Stubs

None — all wiring is functional. Apple OAuth will work as soon as the user sets the env vars.

## User Setup Required

Before Apple OAuth works in production, the user must:
1. Create a Services ID in Apple Developer Console (Certificates, Identifiers & Profiles → Identifiers → Services IDs)
2. Create a Key with Sign in with Apple enabled (Certificates, Identifiers & Profiles → Keys)
3. Configure return URL: `{your-domain}/api/auth/callback/apple`
4. Generate the JWT client secret (using `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` — valid 180 days max)
5. Set env vars: `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET` (the pre-generated JWT)

## Threat Surface Scan

No new security surfaces beyond what the plan's threat model covers:
- T-01-10-01: Better Auth validates Apple's id_token server-side using Apple's public keys
- T-01-10-02: `APPLE_PRIVATE_KEY` stored only in env vars; `.env.example` has empty placeholders
- T-01-10-03: JWT client secret has 180-day expiry; static approach means user manages rotation

## Self-Check: PASSED

- lib/auth.ts: FOUND (apple: entry in socialProviders)
- .env.example: FOUND (APPLE_CLIENT_ID, APPLE_CLIENT_SECRET, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY)
- lib/analytics.ts: FOUND ('apple' in both type unions)
- app/auth/sign-up/page.tsx: FOUND (Continue with Apple, provider: 'apple')
- app/auth/sign-in/page.tsx: FOUND (Continue with Apple, provider: 'apple')
- Commits: 33a372b (Task 1), 4acc812 (Task 2) — both verified in git log
