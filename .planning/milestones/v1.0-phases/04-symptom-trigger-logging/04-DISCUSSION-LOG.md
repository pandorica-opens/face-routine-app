# Phase 4: Symptom & Trigger Logging - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-13
**Phase:** 04-symptom-trigger-logging
**Areas discussed:** Daily log flow UX, Offline sync architecture, Push notification strategy, Log history & editing
**Mode:** auto (all decisions auto-selected with recommended defaults)

---

## Daily Log Flow UX

| Option | Description | Selected |
|--------|-------------|----------|
| Single-screen form | All inputs on one scrollable page, <60s target | ✓ |
| Multi-step wizard | Step-by-step like the quiz | |
| Card-based quick entry | Tap cards for each symptom | |

**User's choice:** [auto] Single-screen form (recommended default)
**Notes:** Speed is the priority for daily engagement. Wizard adds friction.

---

## Offline Sync Architecture

| Option | Description | Selected |
|--------|-------------|----------|
| IndexedDB outbox with UUID idempotency | Write locally first, sync on reconnect, server upsert on UUID | ✓ |
| Server-only with retry queue | Only persist on server, retry failed requests | |
| Background Sync API | Use SyncManager for automatic retry | |

**User's choice:** [auto] IndexedDB outbox with UUID idempotency (recommended default)
**Notes:** Background Sync API not used per project decision (poor iOS Safari support). Dexie outbox pattern chosen.

---

## Push Notification Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Web Push with user-set cadence | Daily/every 2 days/weekly, gentle copy, max 1 per window | ✓ |
| In-app only reminders | Badge on tab, no push notifications | |
| Smart timing based on usage | Predict best time from log patterns | |

**User's choice:** [auto] Web Push with user-set cadence (recommended default)
**Notes:** Per LOG-10 through LOG-12 requirements. No escalation on missed days.

---

## Log History & Editing

| Option | Description | Selected |
|--------|-------------|----------|
| Inline list with expand/edit/delete | Paginated list below form, tap to expand | ✓ |
| Separate history page | Navigate to /log/history | |
| Calendar view with entries | Calendar heatmap with log details | |

**User's choice:** [auto] Inline list with expand/edit/delete (recommended default)
**Notes:** Calendar heatmap deferred to Phase 5 (PROG-07). Inline list keeps everything on one tab.

---

## Claude's Discretion

- Slider component implementation
- Body region UI design
- Accordion animation
- Pagination approach
- Date picker component
- Push scheduling implementation
- Product trigger section placement

## Deferred Ideas

- Progress graphs — Phase 5
- Trigger correlation — Phase 6
- Photo linking — Phase 7
- Notification A/B testing — post-MVP
