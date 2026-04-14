---
phase: 01-foundation
plan: "06"
subsystem: ui
tags: [shadcn-ui, tailwind-v4, lucide-react, bottom-tab-bar, pwa, error-boundary, skeleton]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: OfflineBanner, InstallPrompt, AppShellClient, globals.css brand tokens
provides:
  - shadcn/ui component library initialized (Button, Input, Skeleton, Card, Alert, Separator, Label)
  - lib/utils.ts cn() helper
  - BottomTabBar component (64px + safe-area-inset, 4 tabs, terracotta active state)
  - Authenticated app shell layout with BottomTabBar, OfflineBanner, InstallPrompt
  - Empty state pages for Home, Log, Progress tabs per UI-SPEC copy
  - Route-level error boundary (error.tsx) and skeleton loading (loading.tsx)
affects: [all UI phases 2-9, quiz, routine, logging, progress, photo-vault]

# Tech tracking
tech-stack:
  added: [shadcn/ui (manual copy, Tailwind v4 compat), lucide-react, sonner, clsx, tailwind-merge, tw-animate-css]
  patterns: [cn() helper for class merging, shadcn component variants, lucide icon imports, safe-area-inset-bottom for iOS notch, Next.js error.tsx/loading.tsx conventions]

key-files:
  created:
    - components/shell/bottom-tab-bar.tsx
    - components/shell/error-boundary.tsx
    - components/ui/button.tsx
    - components/ui/input.tsx
    - components/ui/skeleton.tsx
    - components/ui/card.tsx
    - components/ui/label.tsx
    - components/ui/separator.tsx
    - components/ui/alert.tsx
    - lib/utils.ts
    - app/(app)/page.tsx
    - app/(app)/log/page.tsx
    - app/(app)/progress/page.tsx
    - app/(app)/error.tsx
    - app/(app)/loading.tsx
  modified:
    - app/(app)/layout.tsx
    - components/shell/app-shell-client.tsx
    - app/globals.css

key-decisions:
  - "shadcn/ui initialized via CLI (succeeded with newer version) rather than manual copy — globals.css brand tokens preserved after init"
  - "AppShellClient refactored to null renderer — storage.persist() side-effect only, children/InstallPrompt moved to layout"
  - "Bottom tab bar 64px fixed + env(safe-area-inset-bottom) padding — iOS notch-aware per UI-SPEC D-08"
  - "Empty state pages use disabled Button for Phase 2 quiz placeholder — intentional, not a bug"

patterns-established:
  - "shadcn/ui: import components from @/components/ui/* (e.g., import { Button } from '@/components/ui/button')"
  - "cn() helper: import from @/lib/utils for conditional class merging"
  - "Empty states: flex-col items-center justify-center min-h-[calc(100svh-128px)] pattern for all tab content pages"
  - "lucide-react icons: always import by exact name (Home, PenLine, TrendingUp, CircleUser)"
  - "Error boundary: components/shell/error-boundary.tsx re-exported as app/(app)/error.tsx"
  - "Tab bar active state: text-primary (terracotta oklch(57% 0.12 42)) with w-1 h-1 indicator dot"

requirements-completed: [AUTH-06, PRIV-05]

# Metrics
duration: 15min
completed: 2026-04-11
---

# Phase 01 Plan 06: UI Shell (shadcn/ui Init, Bottom Tab Bar, Layouts) Summary

**shadcn/ui initialized with 7 components, terracotta bottom tab bar (64px + safe-area-inset), app shell layout with error boundary and skeleton loading for all 4 authenticated routes**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-04-11T12:00:00Z
- **Completed:** 2026-04-11T12:15:00Z
- **Tasks:** 3
- **Files modified:** 15

## Accomplishments
- shadcn/ui CLI initialized successfully with Tailwind v4 compatibility; 7 components (Button, Input, Skeleton, Card, Alert, Separator, Label) installed; Glowify brand tokens preserved in globals.css
- BottomTabBar built to exact UI-SPEC: 64px + env(safe-area-inset-bottom), Home/Log/Progress/Account tabs, terracotta (text-primary) active state with w-1 h-1 indicator dot, aria-current for a11y
- App shell layout wired with BottomTabBar, OfflineBanner, InstallPrompt, AppShellClient (storage.persist); empty states for Home/Log/Progress matching UI-SPEC copy exactly; route-level error.tsx and loading.tsx

## Task Commits

Each task was committed atomically:

1. **Task 01-06-01: Initialize shadcn/ui and install required components** - `a657a06` (feat)
2. **Task 01-06-02: Build the bottom tab bar component** - `e46cc3b` (feat)
3. **Task 01-06-03: App shell layout, empty states, error boundaries, skeleton loading** - `ccaee80` (feat)

## Files Created/Modified
- `components/shell/bottom-tab-bar.tsx` - Fixed-bottom nav with 4 tabs, safe-area-inset, terracotta active state
- `components/shell/error-boundary.tsx` - Client error boundary with reset handler
- `components/shell/app-shell-client.tsx` - Null renderer, calls storage.persist() on mount
- `components/ui/button.tsx` - shadcn Button component with variants
- `components/ui/input.tsx` - shadcn Input component
- `components/ui/skeleton.tsx` - shadcn Skeleton with animate-pulse
- `components/ui/card.tsx` - shadcn Card component
- `components/ui/label.tsx` - shadcn Label component
- `components/ui/separator.tsx` - shadcn Separator component
- `components/ui/alert.tsx` - shadcn Alert component
- `lib/utils.ts` - cn() helper using clsx + tailwind-merge
- `app/(app)/layout.tsx` - Authenticated shell: OfflineBanner + main + BottomTabBar + InstallPrompt + AppShellClient
- `app/(app)/page.tsx` - Home tab empty state ("Your routine lives here")
- `app/(app)/log/page.tsx` - Log tab empty state ("Track your skin daily")
- `app/(app)/progress/page.tsx` - Progress tab empty state ("Your progress chart will appear here")
- `app/(app)/error.tsx` - Re-exports ErrorBoundary for Next.js App Router
- `app/(app)/loading.tsx` - Skeleton loading with 3 stacked Skeleton blocks

## Decisions Made
- shadcn/ui CLI succeeded with Tailwind v4 in the newer version — no manual copy needed. globals.css was updated by init to use `@theme {}` (CSS-first Tailwind v4) rather than `:root` CSS variables, preserving all brand tokens.
- AppShellClient refactored to a null renderer — it was previously wrapping children and rendering InstallPrompt, which conflicted with the plan's architecture of putting InstallPrompt directly in layout.tsx.
- The "Start skin quiz" Button on the Home tab empty state is intentionally `disabled` — the quiz route is created in Phase 2.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Refactored AppShellClient from wrapper to null renderer**
- **Found during:** Task 01-06-03 (app shell layout)
- **Issue:** AppShellClient was previously a children-wrapping component that also rendered InstallPrompt. The plan specifies it as a null renderer (storage.persist() only) with InstallPrompt directly in layout.tsx.
- **Fix:** Removed children prop and InstallPrompt from AppShellClient; it now returns null and only runs the storage.persist() side effect.
- **Files modified:** components/shell/app-shell-client.tsx
- **Verification:** TypeScript passes, layout.tsx renders InstallPrompt independently.
- **Committed in:** ccaee80 (Task 01-06-03 commit)

---

**Total deviations:** 1 auto-fixed (1 bug fix)
**Impact on plan:** Required fix for correct architecture. No scope creep.

## Known Stubs
- `app/(app)/page.tsx` line 13: `Start skin quiz` Button with `disabled` prop — intentional placeholder for Phase 2 quiz route. Does not prevent plan goal achievement (empty state renders correctly).

## Issues Encountered
- None — shadcn CLI worked with Tailwind v4 in the current version; brand tokens survived init.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All UI patterns established for Phases 2-9: import from `@/components/ui/*`, use cn() from `@/lib/utils`, follow empty state pattern (flex-col items-center justify-center min-h-[calc(100svh-128px)])
- BottomTabBar, error boundary, skeleton loading, and app shell layout are production-ready
- Account tab (`app/(app)/account/`) already exists from Plan 01-02 — no tab page needed
- Phase 2 (Quiz & Onboarding) can wire the "Start skin quiz" button once the quiz route exists

## Self-Check: PASSED

All created files verified present. All task commits verified in git log.

---
*Phase: 01-foundation*
*Completed: 2026-04-11*
