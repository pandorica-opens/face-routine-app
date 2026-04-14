---
plan: 01-03
status: complete
tasks_completed: 3/3
commits:
  - 8d6f5fa feat(01-03): wellness disclaimer full-screen page and form component
  - 769165d feat(01-03): consent server actions (append-only) and AI consent screen
  - 0749510 feat(01-03): WellnessBadge component (compact + full variants) with smoke test
---

# Plan 01-03 Summary: GDPR Consent Architecture

## What Was Built

### ConsentRecord Write Pattern
`lib/actions/consent.ts` — three Server Actions, all append-only INSERT:
- `acknowledgeWellnessDisclaimer()` — inserts `consent_type = 'wellness_disclaimer'` with `grantedAt`
- `grantAIConsent()` — inserts `consent_type = 'ai_personalization'` with `grantedAt`
- `withdrawAIConsent()` — inserts NEW row with `withdrawnAt` (NEVER updates existing row — D-06)
- All hash IP and UA via SHA-256 (`createHash('sha256')`) — raw values never stored (PRIV-07)

### Routes Created
- `/onboarding/wellness-disclaimer` — Server Component checks session + existing consent, renders `WellnessDisclaimerForm`. Full-screen, not modal (D-04). Redirects to `/auth/sign-up` if no session.
- `/onboarding/ai-consent` — Server Component checks session + prior AI consent decision, renders `AIConsentForm`. Redirects home if decision already made.

### Components
- `components/onboarding/wellness-disclaimer-form.tsx` — CTA: "I understand — let's go", calls `acknowledgeWellnessDisclaimer()`, navigates to `/onboarding/ai-consent`
- `components/onboarding/ai-consent-form.tsx` — "Turn on AI personalization" (grants) + "Skip for now" (no write, just navigate). Uses `Sparkles` icon (not ShieldCheck).

### WellnessBadge (`components/ui/wellness-badge.tsx`)
- Two variants: `compact` (pill) and `full` (card with copy)
- Locked copy per D-07: "Wellness tool — not medical advice"
- Uses CSS variables `--wellness-badge-bg` / `--wellness-badge-text` (set in globals.css)
- `role="note"` + `aria-label="Wellness disclaimer"`
- Import path for all downstream phases: `@/components/ui/wellness-badge`

**Note for all downstream phases (2–9):** Any recommendation or correlation surface MUST import `<WellnessBadge>` from `@/components/ui/wellness-badge`. This is a PRIV-05 requirement.

### Dev Smoke Test
`app/dev/wellness-badge-test/page.tsx` — renders both badge variants for visual verification.

## Self-Check: PASSED
- [x] `acknowledgeWellnessDisclaimer`, `grantAIConsent`, `withdrawAIConsent` all export correctly
- [x] `'use server'` directive present
- [x] `withdrawAIConsent` uses `db.insert` (no `.update()` calls anywhere)
- [x] SHA-256 hashing for ip and ua
- [x] No modal in disclaimer page
- [x] AI consent and wellness disclaimer are separate routes
- [x] "Wellness tool — not medical advice" exact copy in WellnessBadge
- [x] `npx tsc --noEmit` exits 0
