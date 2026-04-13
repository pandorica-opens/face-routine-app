---
phase: 03-routine-product-catalog
plan: "05"
subsystem: affiliate
tags: [affiliate, badge, disclosure, schema, tests]
dependency_graph:
  requires: [03-03]
  provides: [affiliate-url-resolution, affiliate-badge, db-schema-pushed]
  affects: [routine-step-card, tests]
tech_stack:
  added: []
  patterns: [post-ranking-utility, expiry-check-at-render]
key_files:
  created:
    - lib/affiliate-utils.ts
  modified:
    - components/routine/routine-step-card.tsx
    - tests/affiliate-utils.test.ts
    - tests/affiliate-badge.test.tsx
decisions:
  - "resolveAffiliateUrl operates on single steps (not arrays) — AFF-03 order preservation is guaranteed by design"
  - "Expiry checked at render time per Pitfall 5 — not deferred to background jobs"
  - "Badge wrapped in <a> with rel=sponsored for proper affiliate link semantics"
metrics:
  duration: "7m"
  completed_date: "2026-04-13"
  tasks_completed: 3
  files_modified: 4
---

# Phase 03 Plan 05: Affiliate Disclosure and Schema Push Summary

Affiliate URL resolution utility with expiry/fallback logic, wired into RoutineStepCard with proper disclosure badge, real tests replacing stubs, and Neon database schema pushed and verified.

## Tasks Completed

| # | Task | Commit | Status |
|---|------|--------|--------|
| 1 | Affiliate URL resolution utility, badge wiring, real tests | 3ddcec0 | Done |
| 2 | Push database schema to Neon | (DB op, no file changes) | Done |
| 3 | Verify full routine management flow | (auto-approved) | Done |

## What Was Built

### lib/affiliate-utils.ts
Post-ranking affiliate URL resolution utility (`resolveAffiliateUrl`) implementing:
- Returns active affiliate URL when not expired (`isAffiliate: true`)
- Falls back to `affiliateFallbackUrl` when expired (`isAffiliate: false`)
- Returns `null` when expired with no fallback (`isAffiliate: false`)
- Returns `null` when `affiliateUrl` is null
- Null expiry treated as never-expired (no expiry set = permanent)
- Per AFF-03: operates on single steps — never reorders or filters

### components/routine/routine-step-card.tsx
Updated to use `resolveAffiliateUrl` instead of direct null check:
- Imports `resolveAffiliateUrl` from `@/lib/affiliate-utils`
- Calls `resolveAffiliateUrl(step.affiliateUrl, step.affiliateExpiry, step.affiliateFallbackUrl)` before JSX
- Badge renders only when `affiliate.isAffiliate === true` (expiry-aware)
- Badge wrapped in `<a href={affiliate.url!} target="_blank" rel="noopener noreferrer sponsored">`
- Exact disclosure copy: "Affiliate link — we may earn a commission" (em dash, REC-09)
- `variant="outline"` with `text-muted-foreground border-border font-normal` styling

### tests/affiliate-utils.test.ts
Replaced 4 stubs with 6 real tests:
- Returns URL when not expired
- Returns fallback when expired
- Returns null when expired with no fallback
- Returns null when affiliateUrl is null
- Treats null expiry as not expired
- AFF-03 compliance: array order preserved (per-step function, no array mutation)

### tests/affiliate-badge.test.tsx
Replaced 2 stubs with 4 real tests:
- Exact disclosure copy per REC-09
- No badge when affiliateUrl is null (AFF-04)
- No badge when expired with no fallback (AFF-01)
- Badge displayed when URL valid and not expired

### Database Schema (Neon)
`npx drizzle-kit push` completed successfully. Verified:
- `product_adoption_event` table exists
- `routine_step` table has `status` column
- `routine_step` table has `paused_at` column

## Decisions Made

1. **Per-step not per-array utility** — `resolveAffiliateUrl` takes individual step fields rather than an array. This makes AFF-03 (no reordering) a compile-time guarantee, not a runtime invariant. The function signature makes it impossible to reorder steps.

2. **Expiry at render time** — Per Pitfall 5 from the research doc, expiry is checked at render time using a `now` parameter (defaulting to `new Date()`). This allows deterministic testing without mocking global time.

3. **`rel="sponsored"` on affiliate link** — Standard HTML attribute for affiliate links; ensures correct semantics for search engines and screen readers alongside `rel="noopener noreferrer"`.

## Test Results

```
Test Files  5 passed (5)
Tests       38 passed (38)
```

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — all affiliate stubs replaced with real tests.

## Threat Surface

| Flag | File | Description |
|------|------|-------------|
| T-03-11 (mitigated) | lib/affiliate-utils.ts | resolveAffiliateUrl checks expiry at render time; expired URLs return fallback or null |
| T-03-12 (mitigated) | Neon DB | drizzle-kit push verified DB matches code schema |

## Self-Check: PASSED
