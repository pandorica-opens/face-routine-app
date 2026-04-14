# Phase 4: Symptom & Trigger Logging - Context

**Gathered:** 2026-04-13 (auto mode)
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can complete a daily log entry — symptom severity score plus lifestyle and product triggers — in under 60 seconds on mobile, with full offline support and gentle push notification reminders. This phase does NOT include progress graphs (Phase 5), trigger correlation (Phase 6), or photo capture (Phase 7). It ends when a user can log symptoms and triggers (online and offline), receive reminder notifications, and view/edit/delete past entries.

</domain>

<decisions>
## Implementation Decisions

### Daily Log Flow UX
- **D-01:** Single-screen log form on the Log tab (`app/(app)/log/page.tsx` — currently a placeholder). No multi-step wizard — everything visible on one scrollable screen for speed.
- **D-02:** Symptom severity input: slider (1-10) for each tracked condition from the user's profile. Multiple symptoms per session — each condition gets its own slider row.
- **D-03:** Optional body region selector per symptom (cheek, forehead, chin, etc.) — dropdown or chip selector, not required.
- **D-04:** Optional free-text note field at the bottom of the form. Single textarea, not per-symptom.
- **D-05:** Lifestyle trigger section: collapsible accordion below symptoms. Fields: sleep hours (numeric input), stress level (1-10 slider), diet notes (free text), environment notes (free text). All optional — can skip entirely.
- **D-06:** Product trigger selector: links to current routine steps from the user's active routine. Each step can be flagged as "introduced", "continued", "paused", or "removed" — mirrors ProductAdoptionEvent types from Phase 3.
- **D-07:** Submit button at bottom. On submit: write to server (or IndexedDB if offline), show success toast, reset form. Target: entire flow completable in <60 seconds on 375px mobile viewport.
- **D-08:** Log date defaults to today but user can backfill by selecting a past date. Date picker at top of form.

### Offline Sync Architecture
- **D-09:** Dexie IndexedDB version 3 upgrade: add `pendingSyncLogs` store with fields matching symptomLog + triggerLog schema. Pending entries have `synced: false` flag.
- **D-10:** Client-generated UUIDs via `crypto.randomUUID()` for all log entries — matches existing pattern from Phase 1 schema (symptomLog.id and triggerLog.id have no defaultRandom).
- **D-11:** On form submit: always write to IndexedDB first, then attempt server POST. If server succeeds, mark as synced. If server fails (offline), entry stays in pending_sync queue.
- **D-12:** Sync queue flush triggered by: (1) window `online` event, (2) `visibilitychange` when page becomes visible, (3) on app load if `wasOffline` was true. Use existing `useOfflineStatus` hook (`lib/hooks/use-offline-status.ts`).
- **D-13:** Server-side idempotent upsert on UUID — if a log with the same UUID already exists, skip insert (no duplicate entries on reconnect). This is the LOG-09 requirement.
- **D-14:** Offline indicator banner (like the routine page's cached banner) shown on log page when offline. "Logs saved locally — will sync when connected."

### Push Notification Strategy
- **D-15:** Service worker push registration using the Web Push API. User must grant notification permission explicitly — no auto-prompt on page load.
- **D-16:** User sets preferred logging reminder cadence in account settings: daily, every 2 days, or weekly. Stored in a new `notificationPreference` column on the profile table (or a new preferences table).
- **D-17:** At most one push notification per chosen window. No escalation on missed days — if user misses a log, no guilt prompt or increased frequency.
- **D-18:** Notification copy: "Quick check — how's your skin today?" (exact copy from LOG-12). Tapping opens the app to the Log tab.
- **D-19:** Push notification opt-out tracked as PostHog event (`push_notification_opted_out`) for the ANA-08 health metric. Threshold: 20% opt-out in month 1 triggers cadence review (code comment, not runtime alert).

### Log History & Editing
- **D-20:** Past log entries displayed as a paginated list below the log form on the Log tab. Most recent first. Each entry shows: date, condition scores, trigger summary.
- **D-21:** Tap an entry to expand full details (all scores, lifestyle inputs, notes, product triggers).
- **D-22:** Edit and delete via Server Actions. Edit opens a pre-filled form. Delete shows confirmation dialog (reuses `RoutineConfirmDialog` pattern from Phase 3).
- **D-23:** PostHog events: `log_submitted` on successful log, `log_edited`, `log_deleted`. Cadence tracking via `log_submitted` timestamps per user.

### Claude's Discretion
- Exact slider component implementation (shadcn Slider or custom)
- Body region chip/dropdown design
- Accordion animation for lifestyle section
- Log history pagination approach (infinite scroll vs "Load more" button)
- Exact date picker component
- Push notification scheduling implementation (Vercel cron vs client-side scheduling)
- Whether the product trigger selector is inline or in a separate section

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project context
- `.planning/PROJECT.md` — Vision, core value (progress tracking), key differentiator (product correlation)
- `.planning/REQUIREMENTS.md` — LOG-01 through LOG-14 (all logging requirements), ANA-08 (notification opt-out metric)
- `.planning/ROADMAP.md` §Phase 4 — 9 plans, success criteria, requirements coverage

### Prior phase context
- `.planning/phases/01-foundation/01-CONTEXT.md` — DB schema design (symptomLog/triggerLog tables already defined), offline strategy, PWA shell
- `.planning/phases/03-routine-product-catalog/03-CONTEXT.md` — Server Action patterns, TanStack Query optimistic updates, offline Dexie caching, confirmation dialog patterns

### Existing implementation
- `lib/schema.ts` — symptomLog table (client UUID PK, userId, loggedAt, condition, severity, bodyRegion, notes) and triggerLog table (client UUID PK, userId, loggedAt, triggerType, triggerValue, quantity)
- `lib/offline-db.ts` — Dexie v2 with routines + quizAnswers stores (needs v3 upgrade for pending_sync)
- `lib/hooks/use-offline-status.ts` — useOfflineStatus hook with isOffline/wasOffline state
- `app/(app)/log/page.tsx` — Placeholder log page (needs full replacement)
- `lib/actions/routine.ts` — Server Action pattern reference (auth check, Zod validation, Drizzle transaction)
- `lib/hooks/use-routine-mutations.ts` — TanStack Query mutation pattern reference
- `components/routine/routine-confirm-dialog.tsx` — Confirmation dialog pattern (reusable for log delete)
- `app/sw.ts` — Service worker (needs push event handler for notifications)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useOfflineStatus` hook: Already tracks online/offline state with `wasOffline` flag — designed for Phase 4 sync triggers
- `RoutineConfirmDialog`: Pause/remove dialog pattern — reusable for log entry deletion
- Server Action pattern from `lib/actions/routine.ts`: Auth check → Zod validate → Drizzle transaction
- TanStack Query mutation pattern from `use-routine-mutations.ts`: Optimistic updates with rollback
- Dexie IndexedDB setup in `lib/offline-db.ts`: Version-managed schema upgrades
- shadcn components: Slider, Dialog, AlertDialog, Drawer, Badge, Tabs all installed from Phase 3

### Established Patterns
- Server Actions for all mutations (no separate API routes for writes)
- Auth check via `auth.api.getSession({ headers: await headers() })` at top of every action
- Client-generated UUIDs for offline-safe records (already used in symptomLog/triggerLog schema)
- TanStack Query for server state management with `useQuery` + `useMutation`
- Zod schemas shared between client and server validation
- PostHog `analytics.capture()` for event tracking

### Integration Points
- `app/(app)/log/page.tsx` → replace placeholder with full log form
- `lib/offline-db.ts` → Dexie v3 upgrade adding pendingSyncLogs store
- `app/sw.ts` → add push event handler for notification display
- `lib/schema.ts` → may need notification preference column or table
- Bottom tab bar → Log tab already wired to `/log` route

</code_context>

<specifics>
## Specific Ideas

- The <60 second completion target (LOG-07) is critical — this is the daily engagement loop. Every extra tap costs retention.
- Notification copy must be exactly "Quick check — how's your skin today?" per LOG-12 — no variations, no guilt prompts.
- Offline sync must be idempotent on UUID (LOG-09) — the symptomLog and triggerLog tables already use client-generated UUID PKs with no defaultRandom().
- Product trigger events in the log form should link to the user's current routine steps — not free-text product names. This maintains data integrity for Phase 6 correlation.
- The `wasOffline` flag in useOfflineStatus was specifically designed for Phase 4 sync queue flush.

</specifics>

<deferred>
## Deferred Ideas

- Progress graphs from log data — Phase 5
- Trigger correlation analysis — Phase 6
- Photo linking to log entries — Phase 7
- AI personalization from log data — Phase 8
- Log cadence drop-off funnel analytics dashboard — Phase 9
- Notification A/B testing on copy — post-MVP

</deferred>

---

*Phase: 04-symptom-trigger-logging*
*Context gathered: 2026-04-13 (auto mode — all decisions auto-selected with recommended defaults)*
