---
status: diagnosed
phase: 01-foundation
source: 01-01-SUMMARY.md, 01-02-SUMMARY.md, 01-03-SUMMARY.md, 01-04-SUMMARY.md, 01-05-SUMMARY.md, 01-06-SUMMARY.md, 01-07-SUMMARY.md, 01-08-SUMMARY.md
started: 2026-04-11T00:00:00Z
updated: 2026-04-11T12:54:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Cold Start Smoke Test
expected: Kill any running server/service. Run `npm run build && npm start`. Server boots without errors. Navigating to http://localhost:3000 returns a non-error HTML page.
result: pass

### 2. Sign-up page renders
expected: `/auth/sign-up` shows a Google OAuth button and an email/password form. No Apple button present.
result: pass

### 3. Sign-in page renders
expected: `/auth/sign-in` shows email/password fields and a "Forgot password" link.
result: pass

### 4. Sign-up creates account and redirects
expected: Submitting a new email + password on `/auth/sign-up` redirects to `/onboarding/wellness-disclaimer`.
result: blocked
blocked_by: server
reason: "No .env.local with DATABASE_URL — all auth API calls return 500. DB connection required."

### 5. Sign-in with wrong credentials shows generic error
expected: Submitting incorrect credentials shows exactly one error message ("Invalid email or password") — no field-level distinction between wrong email vs wrong password.
result: blocked
blocked_by: server
reason: "No .env.local with DATABASE_URL — auth API returns 500."

### 6. Forgot password request shows confirmation
expected: Entering an email on the reset-password screen and submitting shows a confirmation card (not an error).
result: blocked
blocked_by: server
reason: "Reset password page renders correctly but submit requires DB connection."

### 7. Account page shows user info
expected: A signed-in user visiting the Account tab sees their email address and "Member since [Month Year]".
result: blocked
blocked_by: server
reason: "Account page requires active session from DB."

### 8. Sign-out redirects away from authenticated area
expected: Clicking sign-out on the account page logs the user out and redirects to `/auth/sign-in`.
result: blocked
blocked_by: server
reason: "Requires active session to test sign-out flow."

### 9. Unauthenticated access redirects to sign-in
expected: Visiting a protected route (e.g., `/`) without a session redirects to `/auth/sign-in`.
result: issue
reported: "No redirect happens. Middleware passes all requests through without session validation. Unauthenticated users can access /log, /progress, /account directly."
severity: major

### 10. Wellness disclaimer page is full-screen
expected: `/onboarding/wellness-disclaimer` renders as a full-screen page, not a modal overlay.
result: blocked
blocked_by: server
reason: "Onboarding pages crash with 500 — DB needed for session check."

### 11. Wellness disclaimer CTA advances to AI consent
expected: Clicking "I understand -- let's go" navigates to `/onboarding/ai-consent`.
result: blocked
blocked_by: server
reason: "Onboarding pages crash with 500 — DB needed for session check."

### 12. AI consent page offers grant and skip options
expected: `/onboarding/ai-consent` shows a "Turn on AI personalization" button and a "Skip for now" option.
result: blocked
blocked_by: server
reason: "Onboarding pages crash with 500 — DB needed for session check."

### 13. Skipping AI consent advances the flow
expected: Clicking "Skip for now" on `/onboarding/ai-consent` navigates forward without error.
result: blocked
blocked_by: server
reason: "Onboarding pages crash with 500 — DB needed for session check."

### 14. WellnessBadge renders correct copy
expected: `/dev/wellness-badge-test` shows both badge variants displaying "Wellness tool -- not medical advice".
result: pass

### 15. WellnessBadge compact variant renders as a pill
expected: On `/dev/wellness-badge-test`, the compact badge appears pill-shaped; the full variant renders as a card with body copy.
result: pass

### 16. App is installable (manifest present)
expected: DevTools -> Application -> Manifest shows `name`, `display: standalone`, theme color `#C16B47`, background color `#FAF8F5`, and 3 icons.
result: pass

### 17. Service worker registers in production build
expected: After `npm run build && npm start`, DevTools -> Application -> Service Workers shows an active service worker.
result: pass

### 18. Offline banner appears when network disconnected
expected: With DevTools network set to "Offline", a banner with WifiOff icon and "You're offline -- showing cached content" appears at top of app shell.
result: pass

### 19. Offline banner disappears when network restored
expected: Re-enabling network causes the offline banner to disappear without a page reload.
result: pass

### 20. Bottom tab bar visible on authenticated pages
expected: Authenticated pages show a fixed bottom navigation bar with exactly 4 tabs: Home, Log, Progress, Account.
result: pass

### 21. Active tab highlighted in terracotta
expected: The active tab label and icon appear in terracotta color; inactive tabs are muted; a small indicator dot appears under the active tab.
result: pass

### 22. Tab bar accounts for iOS safe-area-inset
expected: On a device/simulator with a home bar/notch, the tab bar content is not obscured -- padding exists below tab labels.
result: pass

### 23. Home tab empty state
expected: Home tab shows "Your routine lives here" and a "Start skin quiz" button that is visibly disabled.
result: issue
reported: "app/page.tsx shadows app/(app)/page.tsx. Visiting / renders only 'Glowify' text instead of the Home tab empty state with tab bar. The (app) group home page never loads at /."
severity: major

### 24. Log tab empty state
expected: Log tab shows "Track your skin daily".
result: pass

### 25. Progress tab empty state
expected: Progress tab shows "Your progress chart will appear here".
result: pass

### 26. Skeleton loading state
expected: Navigating to an authenticated route while loading shows skeleton/placeholder blocks before content appears.
result: pass

### 27. Error boundary shows reset option
expected: If a client-side error occurs within the app shell, an error boundary UI renders with a reset/retry control.
result: pass

### 28. No cookie consent banner
expected: No cookie consent popup or banner appears anywhere in the app (PostHog runs cookieless).
result: pass

### 29. No PostHog cookies set
expected: After navigating the app, DevTools -> Cookies shows no PostHog-related cookies.
result: pass

### 30. Routine API returns 401 for unauthenticated requests
expected: A direct fetch to `/api/routine/some-user-id` without a session returns HTTP 401 with `{ "error": "Unauthorized" }`.
result: blocked
blocked_by: server
reason: "API returns 500 (DB unreachable) instead of 401. Cannot test auth guard without DB."

### 31. Routine API returns 403 for cross-user access
expected: A signed-in user requesting `/api/routine/<another-user-id>` receives HTTP 403 with `{ "error": "Forbidden" }`.
result: blocked
blocked_by: server
reason: "Requires active session and DB connection."

### 32. Clinical language lint passes
expected: Running `npm run lint:clinical` exits with code 0 and reports no violations.
result: issue
reported: "lint:clinical fails with 56 violations. All violations are in .claude/ directory (GSD tooling files), not app source code. The lint script's SKIP_PATTERNS list includes .planning but not .claude — needs .claude added to exclusions."
severity: minor

## Summary

total: 32
passed: 18
issues: 3
pending: 0
skipped: 0
blocked: 11

## Gaps

- truth: "Unauthenticated access to protected routes redirects to /auth/sign-in"
  status: failed
  reason: "User reported: No redirect happens. Middleware passes all requests through without session validation. Unauthenticated users can access /log, /progress, /account directly."
  severity: major
  test: 9
  root_cause: "middleware.ts has no session validation — lines 11-16 return NextResponse.next() for all non-public paths without checking auth cookies"
  artifacts:
    - path: "middleware.ts"
      issue: "No session cookie check — all requests pass through unconditionally"
  missing:
    - "Add Better Auth session cookie check in middleware for non-public routes"
    - "Redirect to /auth/sign-in when session cookie is absent"
  debug_session: ""

- truth: "Home tab shows 'Your routine lives here' and a disabled 'Start skin quiz' button"
  status: failed
  reason: "User reported: app/page.tsx shadows app/(app)/page.tsx. Visiting / renders only 'Glowify' text instead of the Home tab empty state with tab bar."
  severity: major
  test: 23
  root_cause: "Stale app/page.tsx (Next.js scaffold default) shadows app/(app)/page.tsx — Next.js route resolution picks app/page.tsx over the (app) group"
  artifacts:
    - path: "app/page.tsx"
      issue: "Scaffold placeholder file that should have been deleted — renders only 'Glowify' text"
  missing:
    - "Delete app/page.tsx so app/(app)/page.tsx resolves for /"
  debug_session: ""

- truth: "npm run lint:clinical exits with code 0 and reports no violations"
  status: failed
  reason: "User reported: lint:clinical fails with 56 violations in .claude/ directory. SKIP_PATTERNS missing .claude entry."
  severity: minor
  test: 32
  root_cause: "scripts/lint-clinical-language.mjs SKIP_PATTERNS array includes .planning but not .claude — GSD tooling files contain words like 'treat' and 'diagnose' in non-medical contexts"
  artifacts:
    - path: "scripts/lint-clinical-language.mjs"
      issue: "SKIP_PATTERNS missing '.claude' entry on line 24-31"
  missing:
    - "Add '.claude' to SKIP_PATTERNS array in lint-clinical-language.mjs"
  debug_session: ""
