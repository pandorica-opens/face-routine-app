---
phase: 01-foundation
verified: 2026-04-11T23:15:00Z
status: human_needed
score: 7/7 must-haves verified
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 6/7
  gaps_closed:
    - "User can sign in with Apple — AUTH-03 / SC1 gap closed by Plan 10"
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "Sign up with email/password and verify redirect to wellness disclaimer"
    expected: "After form submit, user lands on /onboarding/wellness-disclaimer with ShieldCheck icon and exact disclaimer copy"
    why_human: "Requires running app with DATABASE_URL configured and creating a real account"
  - test: "Sign in with Google OAuth"
    expected: "Google OAuth popup appears, completes, redirects to /onboarding/wellness-disclaimer (first login) or / (returning user)"
    why_human: "Requires Google Cloud Console credentials and real OAuth flow"
  - test: "Sign in with Apple OAuth"
    expected: "Apple OAuth popup/redirect appears, completes, redirects to /onboarding/wellness-disclaimer (first sign-up) or / (returning user)"
    why_human: "Requires Apple Developer Program credentials (APPLE_CLIENT_ID, APPLE_CLIENT_SECRET) and real OAuth flow"
  - test: "Install app as PWA on iOS Safari and Android Chrome"
    expected: "App appears as standalone on home screen with Glowify icon, correct theme color, functional service worker caching"
    why_human: "Requires physical device or emulator with production build (next build && next start)"
  - test: "Verify offline routine display"
    expected: "After loading routine while online, switch to airplane mode. App shows cached routine with amber 'Showing cached routine' indicator and OfflineBanner"
    why_human: "Requires toggling device connectivity after initial data load"
  - test: "Verify no cookie consent banner appears"
    expected: "No cookie banner, no localStorage/cookie writes from PostHog (check DevTools Application tab)"
    why_human: "Requires inspecting browser storage in DevTools after PostHog initialization"
  - test: "Password reset email flow"
    expected: "User receives reset email, clicks link, lands on /auth/reset-password/confirm with token, can set new password"
    why_human: "Requires configured email provider (Better Auth email transport)"
---

# Phase 1: Foundation Verification Report

**Phase Goal:** Stand up the authenticated, PWA-installable application shell with GDPR-compliant consent architecture and the complete database schema — everything every subsequent phase depends on.
**Verified:** 2026-04-11T23:15:00Z
**Status:** human_needed
**Re-verification:** Yes — after gap closure (Plan 10 added Apple OAuth)

## Gap Closure Summary

The single gap from the previous verification (Apple OAuth / AUTH-03) is now **closed**.

- `lib/auth.ts` line 18-23: conditional `apple:` spread inside `socialProviders` — enabled when `APPLE_CLIENT_ID` env var is present
- `app/auth/sign-up/page.tsx` lines 60-63 + 89-99: `handleAppleSignIn` handler and "Continue with Apple" button
- `app/auth/sign-in/page.tsx` lines 54-57 + 81-91: `handleAppleSignIn` handler and "Continue with Apple" button
- `.env.example` lines 6-10: all five Apple env vars documented (`APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`)
- `lib/analytics.ts` lines 19, 22: `'apple'` added to both `signUpCompleted` and `signInCompleted` type unions
- Commits: `33a372b` (auth.ts, .env.example, analytics.ts) and `4acc812` (both auth pages) — both confirmed in git log

No regressions detected on previously-passing items (manifest.json, lib/schema.ts, lib/posthog.ts, middleware.ts, app/sw.ts, lib/offline-db.ts — all still present and correct).

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can sign up with email/password, sign in with Google, sign in with Apple, and reset their password via email link — all sessions persist across device restarts | VERIFIED | Email/password: `signUp.email` with Zod validation. Google: `signIn.social({ provider: 'google' })`. Apple: `signIn.social({ provider: 'apple' })` — `handleAppleSignIn` on both auth pages, `apple:` spread in `lib/auth.ts` socialProviders. Password reset: request + confirm pages. Session: `expiresIn: 60*60*24*30`. AUTH-01 AUTH-02 AUTH-03 AUTH-04 AUTH-05 all satisfied. |
| 2 | During account creation, the user sees the wellness disclaimer and must explicitly acknowledge it before proceeding | VERIFIED | Sign-up redirects to `/onboarding/wellness-disclaimer` (line 51). Full-screen disclaimer page with exact copy and `acknowledgeWellnessDisclaimer()` server action INSERTing `consent_type='wellness_disclaimer'`. Not a modal. |
| 3 | AI personalization consent is presented as a separate, granular opt-in screen — not bundled into account creation terms — and the user can skip it and return later | VERIFIED | Separate `/onboarding/ai-consent` route. "Turn on AI personalization" calls `grantAIConsent()`. "Skip for now" navigates to `/` without writing consent. Accessible later via Account > AI Personalization link. |
| 4 | The app installs as a PWA on iOS and Android home screens with a valid manifest, correct icons, and a working service worker that caches the app shell | VERIFIED | `public/manifest.json`: `display:standalone`, `theme_color:#C16B47`, 3 icon entries. All icon PNGs present. `app/sw.ts`: Serwist with `__SW_MANIFEST` precaching. `app/layout.tsx`: `metadata.manifest = "/manifest.json"`. |
| 5 | The app loads and displays cached content (routine, last log) when the device is offline | VERIFIED | `lib/offline-db.ts`: Dexie with `routines` store. `lib/hooks/use-routine-offline.ts`: online fetch → IndexedDB fallback. `app/sw.ts`: NetworkFirst for `/api/routine` with 3s timeout, 7-day cache. `components/shell/offline-banner.tsx` displays when offline. |
| 6 | Every screen that will display a recommendation or correlation result has a wellness disclaimer visible in the UI | VERIFIED | `components/ui/wellness-badge.tsx`: compact + full variants with exact copy "Wellness tool — not medical advice", `role="note"`, CSS variables. No recommendation screens in Phase 1 — component is the Phase 1 deliverable. |
| 7 | PostHog is initialized in cookieless mode — no cookie consent banner appears for EU users | VERIFIED | `lib/posthog.ts`: `persistence:'memory'`, `autocapture:false`, `capture_pageview:false`, `disable_session_recording:true`. `PostHogProvider` wired in `app/providers.tsx`. `Providers` wraps body in `app/layout.tsx`. |

**Score:** 7/7 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `lib/schema.ts` | 9-table schema | VERIFIED | All 9 tables: user (from auth-schema), profile, routine, routineStep, symptomLog, triggerLog, photoEntry, affiliateEvent, consentRecord |
| `lib/auth.ts` | Auth config with Apple + Google + email/password | VERIFIED | Conditional `apple:` spread (lines 18-23), Google OAuth, email/password, 30-day session, cookie cache |
| `app/auth/sign-up/page.tsx` | Apple sign-in button | VERIFIED | `handleAppleSignIn` (lines 60-63), "Continue with Apple" button (lines 89-99), `provider: 'apple'`, `callbackURL: '/onboarding/wellness-disclaimer'` |
| `app/auth/sign-in/page.tsx` | Apple sign-in button | VERIFIED | `handleAppleSignIn` (lines 54-57), "Continue with Apple" button (lines 81-91), `provider: 'apple'`, `callbackURL: '/'` |
| `.env.example` | Apple OAuth env vars documented | VERIFIED | `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` all present (lines 6-10) |
| `lib/analytics.ts` | 'apple' in signUpCompleted + signInCompleted | VERIFIED | Both type unions updated: `'email' | 'google' | 'apple'` (lines 19, 22) |
| `lib/auth-client.ts` | Auth client exports | VERIFIED | `createAuthClient`, exports `signIn`, `signUp`, `signOut`, `useSession` |
| `middleware.ts` | Route protection | VERIFIED | Session cookie check, redirects to `/auth/sign-in` with callbackURL. Public paths: /auth/*, /onboarding, /dev |
| `lib/actions/consent.ts` | Consent server actions (append-only) | VERIFIED | 3 actions: acknowledgeWellnessDisclaimer, grantAIConsent, withdrawAIConsent. All use `db.insert`. SHA-256 hashing for IP/UA |
| `components/ui/wellness-badge.tsx` | Reusable WellnessBadge | VERIFIED | compact + full variants, exact copy, CSS variables, `role="note"` |
| `public/manifest.json` | PWA manifest | VERIFIED | standalone display, correct colors, 3 icon entries |
| `app/sw.ts` | Service worker with precaching + NetworkFirst | VERIFIED | Serwist, `__SW_MANIFEST`, NetworkFirst for `/api/routine` |
| `lib/offline-db.ts` | Dexie IndexedDB | VERIFIED | GlowifyDB v1, routines store, `cacheRoutineOffline`, `getCachedRoutine`, `requestPersistentStorage` |
| `lib/hooks/use-routine-offline.ts` | Offline routine hook | VERIFIED | Returns data, isLoading, isOffline, source, error. Online/cache fallback pattern. |
| `lib/posthog.ts` | PostHog cookieless init | VERIFIED | `persistence:'memory'`, autocapture off, session recording off |
| `lib/analytics.ts` | Typed analytics events + 'apple' method | VERIFIED | Apple added to both auth method type unions. Single `capture()` entry point. |
| `scripts/lint-clinical-language.mjs` | Clinical language lint | VERIFIED | 6 prohibited patterns, wired to `package.json lint:clinical` |
| `components/shell/bottom-tab-bar.tsx` | 4-tab navigation | VERIFIED | Home/Log/Progress/Account, correct icons, safe-area-inset-bottom |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| sign-up page | wellness disclaimer | `router.push('/onboarding/wellness-disclaimer')` | WIRED | Line 51 — email/password submit handler |
| sign-up page (Google) | wellness disclaimer | `signIn.social callbackURL` | WIRED | Line 57: `callbackURL: '/onboarding/wellness-disclaimer'` |
| sign-up page (Apple) | wellness disclaimer | `signIn.social callbackURL` | WIRED | Line 62: `callbackURL: '/onboarding/wellness-disclaimer'` |
| sign-in page (Apple) | home | `signIn.social callbackURL` | WIRED | Line 56: `callbackURL: '/'` |
| wellness disclaimer | AI consent | `router.push('/onboarding/ai-consent')` | WIRED | wellness-disclaimer-form.tsx |
| wellness disclaimer form | consent DB | `acknowledgeWellnessDisclaimer()` | WIRED | Server action INSERTs to consentRecord |
| AI consent form | consent DB | `grantAIConsent()` | WIRED | Called on "Turn on" button |
| middleware | sign-in redirect | `NextResponse.redirect` | WIRED | Cookie check + redirect to /auth/sign-in with callbackURL |
| app layout | Providers (PostHog) | `Providers wraps children` | WIRED | app/layout.tsx |
| Providers | identifyUser | `useSession + identifyUser` | WIRED | app/providers.tsx |
| home page | offline routine | `useRoutineOffline hook` | WIRED | app/(app)/page.tsx |
| schema.ts | auth-schema.ts | `export { user } from './auth-schema'` | WIRED | lib/schema.ts line 3 |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|--------------|--------|-------------------|--------|
| app/(app)/page.tsx | source (from useRoutineOffline) | /api/routine/[userId] | Phase 1 returns routine:null (no quiz data yet) | STATIC (intentional — Phase 2 populates) |
| app/(app)/account/page.tsx | session.user | auth.api.getSession() | Real session data from DB | FLOWING |
| app/onboarding/wellness-disclaimer/page.tsx | existing consent | db.select().from(consentRecord) | Real DB query | FLOWING |
| app/onboarding/ai-consent/page.tsx | existing consent | db.select().from(consentRecord) | Real DB query | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Apple in auth.ts socialProviders | `grep -n "apple" lib/auth.ts` | Line 19: `apple: {` inside conditional spread | PASS |
| "Continue with Apple" on sign-up | `grep "Continue with Apple" app/auth/sign-up/page.tsx` | Match found | PASS |
| "Continue with Apple" on sign-in | `grep "Continue with Apple" app/auth/sign-in/page.tsx` | Match found | PASS |
| Apple callbackURL sign-up | `grep "provider: 'apple'" app/auth/sign-up/page.tsx` | `callbackURL: '/onboarding/wellness-disclaimer'` | PASS |
| Apple callbackURL sign-in | `grep "provider: 'apple'" app/auth/sign-in/page.tsx` | `callbackURL: '/'` | PASS |
| Apple in analytics unions | `grep "'apple'" lib/analytics.ts` | Lines 19, 22: both type unions include 'apple' | PASS |
| APPLE_CLIENT_ID in .env.example | `grep "APPLE_CLIENT_ID" .env.example` | Match found (line 6) | PASS |
| No "intentionally omitted" comment | `grep "intentionally omitted" lib/auth.ts` | No match — comment removed | PASS |
| Plan 10 commits confirmed | `git log --oneline` | 33a372b (auth config), 4acc812 (auth pages) both present | PASS |
| Core artifacts regression check | `ls` manifest, schema, posthog, middleware, sw, offline-db | All 6 still present | PASS |
| PostHog cookieless | `grep "persistence" lib/posthog.ts` | `persistence: 'memory'` confirmed | PASS |
| Session 30-day expiry | `grep "expiresIn" lib/auth.ts` | `expiresIn: 60 * 60 * 24 * 30` confirmed | PASS |

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|---------------|-------------|--------|----------|
| AUTH-01 | 01-01, 01-02 | User can sign up with email and password | SATISFIED | Sign-up page with `signUp.email`, Zod validation |
| AUTH-02 | 01-01, 01-02 | User can sign in with Google OAuth | SATISFIED | `signIn.social({ provider: 'google' })` on both pages |
| AUTH-03 | 01-10 | User can sign in with Apple OAuth | SATISFIED | `signIn.social({ provider: 'apple' })` on both pages; `apple:` in `lib/auth.ts` socialProviders; commits 33a372b + 4acc812 |
| AUTH-04 | 01-01, 01-02 | User can reset their password via email link | SATISFIED | Reset request page + confirm page with token-based flow |
| AUTH-05 | 01-01, 01-02 | User session persists across device restarts | SATISFIED | 30-day session expiry, cookie cache |
| AUTH-06 | 01-02, 01-06 | User can view account details | SATISFIED | Account page shows email, member since date, settings nav |
| AUTH-09 | 01-03, 01-09 | Wellness disclaimer during account creation | SATISFIED | Full-screen disclaimer with explicit CTA acknowledgment |
| AUTH-10 | 01-03 | Separate AI personalization consent | SATISFIED | Separate `/onboarding/ai-consent` route, skippable |
| REC-10 | 01-04, 01-05, 01-08 | Routine viewable offline | SATISFIED | Dexie cache + NetworkFirst SW + useRoutineOffline hook |
| REC-11 | 01-08 | No clinical language in recommendation copy | SATISFIED | `lint-clinical-language.mjs` with 6 prohibited patterns, wired to npm scripts |
| PRIV-01 | 01-01, 01-03 | Health data treated as GDPR Article 9 | SATISFIED | ConsentRecord append-only, SHA-256 hashed IP/UA |
| PRIV-02 | 01-03 | AI consent separate from account creation | SATISFIED | Separate route, separate ConsentRecord type |
| PRIV-05 | 01-03, 01-06 | Wellness disclaimer on recommendation screens | SATISFIED | WellnessBadge component ready; no recommendation screens in Phase 1 |
| PRIV-06 | 01-03, 01-07 | Cookieless analytics, no cookie banner | SATISFIED | PostHog `persistence:'memory'` |
| PRIV-07 | 01-03 | Direct-to-consumer wellness tool (no HIPAA) | SATISFIED | Documented in consent architecture, no covered entity integration |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| app/(app)/page.tsx | 26 | Comment: "Quiz route created in Phase 2 — placeholder for now" | INFO | Intentional Phase 1 scope boundary. Button disabled. |
| app/(app)/account/page.tsx | 39 | "Coming soon" for Notifications | INFO | Intentional placeholder, not a blocker. |
| app/(app)/page.tsx | 9 | `useRoutineOffline('')` — empty userId | INFO | Documented intentional stub; Phase 2 replaces with real userId. |
| app/api/routine/[userId]/route.ts | 36 | `steps: []` — empty array | INFO | Phase 2 adds Drizzle relations to populate steps. |

All anti-patterns are intentional Phase 1 scope boundaries, not blockers.

### Human Verification Required

### 1. End-to-End Sign-Up Flow (Email/Password)

**Test:** Create a new account with email/password. Verify redirect through wellness disclaimer and AI consent to home page.
**Expected:** After sign-up, user sees full-screen wellness disclaimer, taps "I understand — let's go", sees AI consent screen, can skip or opt-in, lands on home page with tab bar.
**Why human:** Requires running app with `DATABASE_URL` and real DB.

### 2. Google OAuth Flow

**Test:** Click "Continue with Google" on sign-up page.
**Expected:** Google OAuth popup, successful auth, redirect to `/onboarding/wellness-disclaimer`.
**Why human:** Requires Google Cloud Console credentials and real OAuth flow.

### 3. Apple OAuth Flow

**Test:** Click "Continue with Apple" on sign-up page (with `APPLE_CLIENT_ID` and `APPLE_CLIENT_SECRET` set).
**Expected:** Apple OAuth redirect, successful auth, redirect to `/onboarding/wellness-disclaimer`. Sign-in redirects to `/`.
**Why human:** Requires Apple Developer Program credentials (Services ID + Key configured, `APPLE_CLIENT_SECRET` JWT pre-generated).

### 4. PWA Installation

**Test:** Open app in iOS Safari / Android Chrome from production build, install to home screen.
**Expected:** App appears standalone with Glowify icon and correct theme color. Service worker active in DevTools.
**Why human:** Requires production build (`npm run build && npm start`) and physical device or emulator.

### 5. Offline Routine Display

**Test:** Load app with a cached routine, switch to airplane mode, reload.
**Expected:** App loads from service worker cache. OfflineBanner appears. Cached routine indicator shows.
**Why human:** Requires toggling device connectivity.

### 6. PostHog Cookie Verification

**Test:** Open DevTools Application tab, check Cookies and Local Storage after app loads.
**Expected:** No PostHog cookies or localStorage entries. PostHog events fire in Network tab to api_host.
**Why human:** Requires browser DevTools inspection.

### 7. Password Reset Email Flow

**Test:** Request password reset, receive email, click link, set new password.
**Expected:** Reset email received, confirm page loads with token, new password accepted, redirect to sign-in.
**Why human:** Requires configured email transport for Better Auth.

### Gaps Summary

No gaps. All 7 observable truths are verified. The Apple OAuth gap (AUTH-03 / SC1) from the initial verification is closed by Plan 10.

**Gap closed:** Apple OAuth — `lib/auth.ts` now contains conditional `apple:` spread in `socialProviders`. Both auth pages have "Continue with Apple" buttons with correct `signIn.social({ provider: 'apple' })` calls and proper `callbackURL` values. Analytics type unions include `'apple'`. Five Apple env vars documented in `.env.example`. Two commits (`33a372b`, `4acc812`) confirmed in git log.

---

_Verified: 2026-04-11T23:15:00Z_
_Verifier: Claude (gsd-verifier)_
_Re-verification after Plan 10 gap closure_
