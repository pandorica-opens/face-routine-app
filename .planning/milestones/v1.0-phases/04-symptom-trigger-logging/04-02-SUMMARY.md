---
phase: 04-symptom-trigger-logging
plan: "02"
subsystem: log-ui
tags: [log, form, slider, ui, shadcn, zod, react-hook-form]
dependency_graph:
  requires: [04-01]
  provides: [log-form-ui, condition-slider-row, log-date-picker, log-schema]
  affects: [04-03, 04-04, 04-05]
tech_stack:
  added:
    - shadcn Slider (Radix SliderPrimitive)
    - shadcn Accordion (Radix AccordionPrimitive)
    - shadcn Select (Radix SelectPrimitive)
    - shadcn Popover (Radix PopoverPrimitive)
    - shadcn Calendar (react-day-picker)
  patterns:
    - react-hook-form + zodResolver for client-side form validation
    - Server component auth check + profile fetch, client wrapper for form state
    - crypto.randomUUID() for client-generated symptom entry IDs
key_files:
  created:
    - components/log/condition-slider-row.tsx
    - components/log/log-date-picker.tsx
    - components/log/log-form.tsx
    - components/log/log-page-client.tsx
    - lib/schemas/log.ts
    - components/ui/slider.tsx
    - components/ui/accordion.tsx
    - components/ui/select.tsx
    - components/ui/popover.tsx
    - components/ui/calendar.tsx
  modified:
    - app/(app)/log/page.tsx
decisions:
  - "Client wrapper (LogPageClient) separates server fetch from client form state — avoids 'use client' on page server component"
  - "onSubmit stubs console.log in this plan; real Dexie/server wiring deferred to Plan 05"
  - "submitLogSchema validates only touched conditions (severity !== undefined); untouched sliders are excluded from payload"
metrics:
  duration_minutes: 3
  completed_date: "2026-04-13"
  tasks_completed: 2
  files_created: 10
  files_modified: 1
---

# Phase 04 Plan 02: Log Form UI Summary

**One-liner:** Symptom logging form with per-condition severity sliders (1-10), date picker (30-day backfill), optional body region Select and notes textarea, wired to Zod validation via react-hook-form.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Install shadcn components + ConditionSliderRow + LogDatePicker | a75d13a | components/ui/{slider,accordion,select,popover,calendar}.tsx, components/log/condition-slider-row.tsx, components/log/log-date-picker.tsx |
| 2 | LogForm + log page wiring | 8b6cbb1 | components/log/log-form.tsx, components/log/log-page-client.tsx, lib/schemas/log.ts, app/(app)/log/page.tsx |

## What Was Built

### ConditionSliderRow (`components/log/condition-slider-row.tsx`)
- Severity slider (1–10, integer steps) per tracked condition with numeric readout ("--" when untouched)
- `aria-label="{Condition} severity, {value} out of 10"` on Slider for accessibility
- Optional body region Select (Cheek / Forehead / Chin / Neck / Other)
- All interactive elements meet 44px min touch target

### LogDatePicker (`components/log/log-date-picker.tsx`)
- Popover-wrapped Calendar (shadcn/react-day-picker)
- Defaults to today; disables future dates and dates > 30 days ago
- Formatted display: `toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })`

### LogForm (`components/log/log-form.tsx`)
- Maps `conditions[]` prop to ConditionSliderRow stack
- Heading changes: "Today's Log" vs "Log for Apr 11" based on selected date
- Submit CTA changes: "Save today's log" vs "Save log for Apr 11"
- Submit button disabled until at least one severity slider is touched (LOG-07)
- Empty conditions state: "Complete your skin quiz to start logging symptoms." with /quiz link (LOG-01)
- Optional notes textarea (max 500 chars) with character counter
- Zod validation via submitLogSchema before calling onSubmit prop
- Form resets (sliders clear, notes clear) on successful submit; date stays today
- Placeholder comments mark where Plan 03 lifestyle accordion and product trigger selector will be inserted

### Log Schema (`lib/schemas/log.ts`)
- `submitLogSchema`: logDate, symptoms array (min 1), note optional
- `symptomEntrySchema`: id (UUID), condition, severity (1-10 int), bodyRegion optional
- Exported `SubmitLogData` and `SymptomEntry` types

### Log Page (`app/(app)/log/page.tsx`)
- Server component with `auth.api.getSession` → redirect to /auth/sign-in if unauthenticated (T-04-04)
- Fetches `profile.conditionTags` via Drizzle; null-guards to empty array
- Passes conditions to `LogPageClient` client wrapper

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

| File | Stub | Reason |
|------|------|--------|
| components/log/log-page-client.tsx | `onSubmit` stubs `console.log` | Real Dexie IndexedDB + server sync wired in Plan 05 (useLogMutations) |

The stub is intentional per plan frontmatter (`key_links` notes "Stub console.log in this plan — real submit wired by Plan 05").

## Threat Surface Scan

No new surface beyond plan's threat model. T-04-03 mitigated (Zod client-side validation in log-form.tsx). T-04-04 mitigated (auth check + redirect in log/page.tsx).

## Self-Check: PASSED

All created files exist on disk. Both task commits (a75d13a, 8b6cbb1) verified in git log.
