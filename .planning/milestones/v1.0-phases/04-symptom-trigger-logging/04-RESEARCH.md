# Phase 4: Symptom & Trigger Logging - Research

**Researched:** 2026-04-13
**Domain:** IndexedDB offline sync, Web Push notifications, Drizzle time-series schema, React form patterns
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Single-screen log form on `app/(app)/log/page.tsx` (currently a placeholder). No multi-step wizard.
- **D-02:** Symptom severity: slider (1–10) per tracked condition from user's profile. Each condition gets its own row.
- **D-03:** Optional body region selector per symptom — dropdown or chip selector, not required.
- **D-04:** Optional free-text note field at the bottom. Single textarea, not per-symptom.
- **D-05:** Lifestyle trigger section: collapsible accordion below symptoms. Fields: sleep hours, stress level (slider), diet notes, environment notes. All optional.
- **D-06:** Product trigger selector: links to current routine steps. Each step flagged as "introduced", "continued", "paused", or "removed" — mirrors ProductAdoptionEvent types.
- **D-07:** Submit: write to server (or IndexedDB if offline), show success toast (sonner), reset form. Target: < 60 seconds on 375px.
- **D-08:** Log date defaults to today; user can backfill via date picker at top.
- **D-09:** Dexie IndexedDB version 3 upgrade: add `pendingSyncLogs` store with `synced: false` flag.
- **D-10:** Client-generated UUIDs via `crypto.randomUUID()` — matches existing schema pattern.
- **D-11:** Write to IndexedDB first on submit, then attempt server POST. If server succeeds, mark synced. If offline, stays in queue.
- **D-12:** Sync flush triggered by: `online` event, `visibilitychange` to visible, on app load if `wasOffline` was true.
- **D-13:** Server-side idempotent upsert on UUID — no duplicate entries on reconnect (LOG-09).
- **D-14:** Offline indicator banner on log page when offline: "Logs saved locally — will sync when connected."
- **D-15:** Web Push API. No auto-prompt — explicit user permission.
- **D-16:** Notification cadence: daily, every 2 days, or weekly. Stored in new `notificationPreference` column on profile table (or new preferences table).
- **D-17:** At most one push per chosen window. No escalation on missed days.
- **D-18:** Notification copy exactly: "Quick check — how's your skin today?" Tapping opens the Log tab.
- **D-19:** Push opt-out tracked as PostHog `push_notification_opted_out`. 20% threshold triggers cadence review (code comment, not runtime alert).
- **D-20:** Log history: paginated list below the form, most recent first. Shows date, condition scores, trigger summary.
- **D-21:** Tap entry to expand full details.
- **D-22:** Edit and delete via Server Actions. Edit opens pre-filled form. Delete shows confirmation dialog (reuses RoutineConfirmDialog pattern).
- **D-23:** PostHog events: `log_submitted`, `log_edited`, `log_deleted`.

### Claude's Discretion

- Exact slider component implementation (shadcn Slider or custom)
- Body region chip/dropdown design
- Accordion animation for lifestyle section
- Log history pagination approach (infinite scroll vs "Load more" button)
- Exact date picker component
- Push notification scheduling implementation (Vercel cron vs client-side scheduling)
- Whether product trigger selector is inline or in a separate section

### Deferred Ideas (OUT OF SCOPE)

- Progress graphs from log data — Phase 5
- Trigger correlation analysis — Phase 6
- Photo linking to log entries — Phase 7
- AI personalization from log data — Phase 8
- Log cadence drop-off funnel analytics dashboard — Phase 9
- Notification A/B testing on copy — post-MVP
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| LOG-01 | Symptom severity score (1–10) for each tracked condition in under 60 seconds | shadcn Slider + RHF; slider row per condition from profile.conditionTags |
| LOG-02 | Multiple symptoms per session (separate scores) | Dynamic slider rows from profile.conditionTags array |
| LOG-03 | Optional body region per symptom entry | Chip selector or select per symptom row |
| LOG-04 | Optional free-text note per log entry | Single textarea at form bottom |
| LOG-05 | Log lifestyle triggers: sleep, stress, diet notes, environment notes | Collapsible accordion section (D-05) |
| LOG-06 | Log product trigger events with introduced/continued/paused/removed flags | Query routineStep, render flag selector; write triggerLog rows with triggerType='product' |
| LOG-07 | Complete daily log in under 60 seconds on mobile | Single-screen, minimal taps, pre-filled defaults |
| LOG-08 | Log while offline; sync automatically on reconnect | Dexie pendingSyncLogs store + online/visibilitychange flush |
| LOG-09 | Client-generated UUIDs for idempotent sync | crypto.randomUUID() + server-side INSERT ON CONFLICT DO NOTHING |
| LOG-10 | Set preferred reminder cadence (daily / every 2 days / weekly) | notificationPreference stored in profile or preferences table |
| LOG-11 | At most one push per chosen window; no escalation | Vercel cron checks last notified timestamp before sending |
| LOG-12 | Exact notification copy: "Quick check — how's your skin today?" | Hard-coded in push payload |
| LOG-13 | View, edit, delete any past log entry | Server Actions for edit/delete; paginated list UI |
| LOG-14 | Analytics: log cadence, drop-off, notification opt-out rate | PostHog events: log_submitted, log_edited, log_deleted, push_notification_opted_out |
| ANA-08 | Push opt-out rate as retention health metric; 20% threshold triggers review | push_notification_opted_out PostHog event + code comment threshold |
</phase_requirements>

---

## Summary

Phase 4 builds the daily logging loop — the core retention mechanism of the app. The architecture splits across four distinct problems: (1) the form UX for rapid symptom entry, (2) offline-first write with IndexedDB sync outbox, (3) Web Push notification infrastructure for reminder cadence, and (4) log history with edit/delete. All four are well-understood problem domains with established patterns in this codebase.

The existing codebase provides strong foundations: `lib/offline-db.ts` is already at Dexie v2 and explicitly documented for Phase 4 v3 upgrade; `lib/hooks/use-offline-status.ts` has `wasOffline` built specifically for the sync flush trigger; `lib/schema.ts` has `symptomLog` and `triggerLog` with client-generated UUID PKs and no `defaultRandom()`; and the Server Action pattern in `lib/actions/routine.ts` provides the exact template to follow. No new technology needs to be introduced — only wired up.

The one new dependency is `web-push` (v3.6.7) for VAPID-based server-side push notification delivery. Push scheduling is the only area marked Claude's Discretion where a concrete recommendation is needed: Vercel cron jobs are the correct choice because client-side scheduling is unreliable (service worker push requires server-side trigger). The push subscription endpoint must be stored, and a cron job fires daily to dispatch notifications to users whose cadence window falls within the current day.

**Primary recommendation:** Use Dexie v3 upgrade for offline sync outbox, shadcn Slider for severity inputs, `web-push` + Vercel cron for push notifications, and the existing Server Action + TanStack Query mutation pattern for all writes.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Dexie | 4.4.2 (installed) | IndexedDB offline store for pendingSyncLogs | Already used in project; v3 upgrade is pre-planned |
| web-push | 3.6.7 | Server-side VAPID push notification delivery | Standard Node.js push library; only server-side option for Web Push |
| @types/web-push | 3.6.4 | TypeScript types for web-push | Pairs with web-push |
| @radix-ui/react-slider | 1.3.6 | Symptom severity slider (1–10) | Accessible, unstyled; pairs with shadcn pattern already in codebase |
| @radix-ui/react-accordion | 1.2.12 | Collapsible lifestyle trigger section | Accessible; consistent with existing radix component usage |
| @radix-ui/react-select | 2.2.6 | Body region selector per symptom | Accessible; consistent with existing radix usage |
| react-day-picker | 9.14.0 | Date picker for log date / backfill | shadcn/ui Calendar uses this; lightweight, accessible |
| react-hook-form | 7.72.1 (installed) | Form state management | Already in package.json |
| zod | 4.3.6 (installed) | Schema validation shared client/server | Already in package.json |
| sonner | 2.0.7 (installed) | Toast notifications for submit success/error | Already in package.json, already used |

[VERIFIED: npm registry for web-push 3.6.7, @radix-ui/react-slider 1.3.6, @radix-ui/react-accordion 1.2.12, @radix-ui/react-select 2.2.6, react-day-picker 9.14.0]
[VERIFIED: package.json for Dexie 4.4.2, react-hook-form 7.72.1, zod 4.3.6, sonner 2.0.7]

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| TanStack Query | 5.99.0 (installed) | Server state for log list queries | Log history fetch + invalidation after mutations |
| posthog-js | 1.367.0 (installed) | Analytics event capture | log_submitted, log_edited, log_deleted, push_notification_opted_out |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| web-push (server VAPID) | Firebase Cloud Messaging | FCM is third-party; adds data sharing with Google. web-push is self-hosted, aligns with privacy posture |
| Vercel cron | Client-side setTimeout/SW push scheduling | Client scheduling unreliable — user must have tab open. Cron is the only reliable server-push trigger |
| react-day-picker | Native `<input type="date">` | Native date picker UX varies greatly on iOS/Android; react-day-picker gives consistent UX |
| shadcn Slider (Radix) | Custom `<input type="range">` | Custom range inputs lack accessible focus/ARIA; Radix Slider is better for accessibility |

### Installation

```bash
npm install web-push @types/web-push @radix-ui/react-slider @radix-ui/react-accordion @radix-ui/react-select react-day-picker
```

Note: shadcn CLI should be used to generate the component wrappers for Slider, Accordion, Select, and Calendar so they follow the established pattern in `components/ui/`.

---

## Architecture Patterns

### Recommended Project Structure

```
app/(app)/log/
├── page.tsx                    # Replace placeholder — full log form + history
├── _components/
│   ├── log-form.tsx            # Main form component (RHF + Zod)
│   ├── symptom-rows.tsx        # Dynamic slider rows from profile.conditionTags
│   ├── lifestyle-accordion.tsx # Collapsible lifestyle section
│   ├── product-trigger-section.tsx  # Product flag selectors from routine steps
│   ├── log-date-picker.tsx     # Date picker at top of form
│   ├── log-history-list.tsx    # Paginated history below form
│   ├── log-entry-card.tsx      # Expandable entry card
│   └── offline-banner.tsx      # "Logs saved locally..." banner

lib/
├── offline-db.ts               # Upgrade to Dexie v3 — add pendingSyncLogs store
├── hooks/
│   ├── use-offline-status.ts   # Existing — use wasOffline for sync trigger
│   ├── use-log-mutations.ts    # New — TanStack Query mutations for log CRUD
│   ├── use-log-sync.ts         # New — flushSyncQueue() with online/visibilitychange
│   └── use-log-history.ts      # New — paginated log history query
├── actions/
│   └── log.ts                  # New — submitLog, editLog, deleteLog, upsertPushSubscription
├── schemas/
│   └── log.ts                  # New — Zod schemas: symptomLogSchema, triggerLogSchema
app/
├── api/
│   ├── log/route.ts            # POST log sync endpoint (idempotent upsert by UUID)
│   └── push/
│       ├── subscribe/route.ts  # POST — save push subscription to DB
│       └── send/route.ts       # POST — Vercel cron target, sends pending notifications
app/sw.ts                       # Add push event handler
lib/schema.ts                   # Add pushSubscription table + notificationPreference column
```

### Pattern 1: Dexie v3 Upgrade — pendingSyncLogs store

The existing `lib/offline-db.ts` is at version 2. Version 3 adds the pending sync outbox. Dexie versions are monotonically increasing and immutable — the v1 and v2 blocks must remain unchanged.

```typescript
// Source: lib/offline-db.ts — extend existing pattern

interface PendingSyncLog {
  id: string;           // client-generated UUID — matches server symptomLog.id / triggerLog.id
  type: 'symptom' | 'trigger';
  userId: string;
  loggedAt: number;     // Date.now()
  payload: unknown;     // symptomLog or triggerLog row data
  synced: boolean;      // false = pending, true = confirmed synced (can be pruned)
  createdAt: number;    // Date.now()
}

// Version 3 block — add AFTER existing version(2) block, never modify existing blocks
this.version(3).stores({
  routines: 'id, userId, fetchedAt',
  quizAnswers: 'userId, completedAt',
  pendingSyncLogs: 'id, userId, synced, createdAt',
});
```

[VERIFIED: lib/offline-db.ts — existing v1 and v2 patterns confirmed, v3 is the correct next version]

### Pattern 2: IndexedDB-First Submit with Server Flush

The "write offline first, then sync" pattern from D-11:

```typescript
// Source: D-11 decision, consistent with lib/hooks/use-routine-offline.ts pattern

async function submitLog(formData: LogFormData, userId: string): Promise<void> {
  const symptomId = crypto.randomUUID();
  const triggerId = crypto.randomUUID();
  const loggedAt = formData.date ?? new Date();

  // 1. Always write to IndexedDB first
  const { offlineDb } = await import('@/lib/offline-db');
  await offlineDb.pendingSyncLogs.bulkAdd([
    { id: symptomId, type: 'symptom', userId, loggedAt: loggedAt.getTime(),
      payload: buildSymptomPayload(formData, symptomId, userId, loggedAt),
      synced: false, createdAt: Date.now() },
    // ... trigger entries
  ]);

  // 2. Attempt server write — if navigator.onLine
  if (navigator.onLine) {
    try {
      await flushSyncQueue(userId);
    } catch {
      // Silently swallow — offline queue will handle on next online event
    }
  }
}
```

### Pattern 3: Server-Side Idempotent Upsert (LOG-09)

The `symptomLog` and `triggerLog` tables use client UUIDs as PKs with no `defaultRandom()`. The server upsert must handle conflicts:

```typescript
// Source: lib/actions/log.ts — Drizzle onConflictDoNothing pattern
import { onConflictDoNothing } from 'drizzle-orm/pg-core';

await db
  .insert(symptomLog)
  .values(entries)
  .onConflictDoNothing(); // UUID PK conflict = already synced, skip
```

[VERIFIED: lib/schema.ts — symptomLog.id and triggerLog.id both use .primaryKey() with no .defaultRandom()]

### Pattern 4: Sync Queue Flush Hook

```typescript
// Source: D-12 decisions + lib/hooks/use-offline-status.ts pattern

export function useLogSync(userId: string) {
  const { wasOffline } = useOfflineStatus();

  const flushSyncQueue = useCallback(async () => {
    const { offlineDb } = await import('@/lib/offline-db');
    const pending = await offlineDb.pendingSyncLogs
      .where({ userId, synced: false })
      .toArray();
    if (pending.length === 0) return;

    // Batch POST to /api/log
    const res = await fetch('/api/log', {
      method: 'POST',
      body: JSON.stringify({ entries: pending }),
    });
    if (res.ok) {
      const ids = pending.map(e => e.id);
      await offlineDb.pendingSyncLogs
        .where('id').anyOf(ids)
        .modify({ synced: true });
    }
  }, [userId]);

  // Trigger on: online event (via wasOffline), visibilitychange
  useEffect(() => {
    if (wasOffline) flushSyncQueue();
  }, [wasOffline, flushSyncQueue]);

  useEffect(() => {
    const handleVisible = () => {
      if (document.visibilityState === 'visible') flushSyncQueue();
    };
    document.addEventListener('visibilitychange', handleVisible);
    return () => document.removeEventListener('visibilitychange', handleVisible);
  }, [flushSyncQueue]);

  return { flushSyncQueue };
}
```

### Pattern 5: Web Push — Service Worker Handler

Push events must be handled in `app/sw.ts` outside of Serwist's API (Serwist does not handle push events). The handler is added alongside the existing `serwist.addEventListeners()` call.

```typescript
// Source: app/sw.ts — add AFTER serwist.addEventListeners()
// Web Push spec: https://www.w3.org/TR/push-api/

self.addEventListener('push', (event: PushEvent) => {
  const data = event.data?.json() ?? {};
  const title = data.title ?? 'Glowify';
  const options: NotificationOptions = {
    body: data.body ?? 'Quick check — how\'s your skin today?',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url: data.url ?? '/log' },
    tag: 'daily-log-reminder',    // replaces previous notification (no stacking)
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/log';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(url) && 'focus' in client) return client.focus();
      }
      return clients.openWindow(url);
    })
  );
});
```

[VERIFIED: Serwist docs confirm push events must be added manually; Web Push API spec pattern]

### Pattern 6: Push Notification Scheduling — Vercel Cron

Client's Discretion area. Recommendation: Vercel cron job (defined in `vercel.json`) hits `app/api/push/send/route.ts` daily. The cron route queries users whose `lastNotifiedAt` + cadence interval <= now, sends push, updates `lastNotifiedAt`.

```json
// vercel.json (create if absent)
{
  "crons": [
    {
      "path": "/api/push/send",
      "schedule": "0 18 * * *"
    }
  ]
}
```

```typescript
// app/api/push/send/route.ts — guarded by CRON_SECRET
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  // Query eligible users → send push via web-push → update lastNotifiedAt
}
```

[ASSUMED: Vercel cron availability on current Vercel plan. Vercel free tier supports cron jobs — verify in deployment settings]

### Pattern 7: VAPID Key Generation and Storage

VAPID keys are generated once, stored as environment variables:

```bash
# Generate VAPID keys — run once, store in .env.local
node -e "const webpush = require('web-push'); const keys = webpush.generateVAPIDKeys(); console.log(JSON.stringify(keys, null, 2));"
```

```typescript
// In push send route:
webpush.setVapidDetails(
  'mailto:support@glowify.app',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);
```

[VERIFIED: web-push 3.6.7 npm registry — API stable since v3]

### Anti-Patterns to Avoid

- **Calling `headers()` inside useMutation**: Next.js `headers()` only works in Server Actions and Route Handlers — never in client hooks.
- **Reading navigator.onLine without checking typeof window**: Will crash during SSR. Always gate with `typeof window !== 'undefined'` or use `useEffect`.
- **Storing VAPID private key client-side**: VAPID_PRIVATE_KEY must be server-only env var (no NEXT_PUBLIC_ prefix).
- **Requesting notification permission on page load**: Browsers suppress auto-prompts. Must be tied to explicit user action (button click) per D-15.
- **Using SyncManager (Background Sync API)**: Decision already locked to manual Dexie queue — SyncManager is unreliable on iOS Safari. Do not introduce it.
- **Modifying Dexie version 1 or 2 blocks**: Dexie schema versions are permanent. Only add new version blocks.
- **Writing triggerLog entries for "continued"**: Phase 3 pattern (`resumeStep`) does NOT write a ProductAdoptionEvent for "continued". The log form's "continued" flag on a product is metadata only — check whether it needs its own triggerLog row or just annotates a symptomLog session.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Accessible 1–10 slider | Custom `<input type="range">` with ARIA | `@radix-ui/react-slider` via shadcn | Range inputs lack keyboard focus styles, thumb sizing, ARIA by default |
| Push notification delivery | Custom fetch to push endpoint | `web-push` npm package | VAPID signing, TTL, encryption of the push payload are non-trivial; misimplemented = silent delivery failure |
| Offline detection | Custom polling | Existing `useOfflineStatus` hook | Already implemented, already tracks `wasOffline` for sync trigger |
| IndexedDB raw API | Direct `window.indexedDB` calls | Dexie 4.x (already installed) | Raw IndexedDB API has complex transaction handling; Dexie normalizes it |
| Date formatting | Manual date string manipulation | `Date.toLocaleDateString()` / `Intl.DateTimeFormat` | Timezone edge cases; format varies by locale |
| Form state for dynamic sliders | Custom useState for each slider | react-hook-form `useFieldArray` | RHF handles dynamic field arrays (one slider per condition) cleanly |

**Key insight:** Push notification delivery requires VAPID signing, proper encryption of the push message payload, and correct Content-Encoding headers. This is exactly what `web-push` handles — a single `sendNotification()` call replaces ~150 lines of crypto code.

---

## Common Pitfalls

### Pitfall 1: Dexie Version Collision

**What goes wrong:** Adding a new `this.version(3)` block but keeping the same `stores()` config as v2 causes Dexie to throw `VersionError` if the browser already has v2 open in another tab.

**Why it happens:** Dexie requires all stores from previous versions to be redeclared in each new version block (unless upgrading a table's indexes).

**How to avoid:** Always include all existing stores in new version blocks. Only add new stores — never remove. `quizAnswers` and `routines` must appear in version 3's `.stores()`.

**Warning signs:** `Uncaught VersionError: The requested version (3) is less than the existing version (2)` in browser console.

### Pitfall 2: Push Subscription Staleness

**What goes wrong:** Browser push subscriptions expire or are revoked (user clears site data, browser reinstall). The server tries to send to a stale subscription endpoint, gets a 410 Gone, and keeps retrying.

**Why it happens:** Web Push subscriptions are not permanent. Each `PushSubscription` has an `expirationTime` and can be invalidated server-side.

**How to avoid:** Check `pushSubscription.expirationTime` on re-subscribe. On 410 Gone response from push service, delete the subscription from the database. Re-subscribe on next app open if subscription is null or expired.

**Warning signs:** `webpush.sendNotification()` throwing `WebPushError` with status 410 or 404.

### Pitfall 3: Offline UUID Not Matching Server UUID

**What goes wrong:** Client generates UUID in `crypto.randomUUID()`, writes to IndexedDB. On sync, server inserts row. Client tries to update IndexedDB record as `synced: true` but uses a different UUID reference.

**Why it happens:** If the form generates a new UUID on each retry rather than persisting the original, duplicates occur.

**How to avoid:** Generate UUID once before writing to IndexedDB. Use that same UUID as the server payload's `id`. Never regenerate on retry.

**Warning signs:** Duplicate log entries appearing in history after sync.

### Pitfall 4: Notification Permission Prompt Dismissed

**What goes wrong:** User dismisses (not denies) the notification permission prompt. `Notification.permission` becomes `'default'` again on next page load, but browsers throttle re-prompting.

**Why it happens:** Some browsers treat dismiss as a soft block and suppress future prompts.

**How to avoid:** Store permission state in the database once granted. Don't re-prompt if previously dismissed — show a settings CTA instead. Check `Notification.permission` before prompting.

### Pitfall 5: Server Action in Offline Path

**What goes wrong:** Using a Server Action directly for log submit means it fails immediately when offline, with no offline fallback.

**Why it happens:** Server Actions require network connectivity — they're HTTP POST calls under the hood.

**How to avoid:** The log submit path must use D-11 pattern: write IndexedDB first, then call a client fetch to the API route (not a Server Action). Reserve Server Actions for edit/delete operations which require connectivity anyway (user sees history entries, which implies they're online).

### Pitfall 6: conditionTags Array Null on New Users

**What goes wrong:** `profile.conditionTags` is `text('condition_tags').array()` with no `.notNull()` — it can be null for users who skipped the quiz.

**Why it happens:** Quiz completion is not mandatory in the Phase 2 implementation.

**How to avoid:** Null-guard `conditionTags` in the symptom row renderer. Show a "Complete your profile to track conditions" message if null, with a link to the quiz/settings.

---

## Code Examples

### Dexie v3 Upgrade with PendingSyncLogs

```typescript
// Source: lib/offline-db.ts — verified against existing v1/v2 pattern

interface PendingSyncLog {
  id: string;        // crypto.randomUUID() — matches server PK
  type: 'symptom' | 'trigger';
  userId: string;
  payload: unknown;
  synced: boolean;
  createdAt: number;
}

// In GlowifyDB constructor — AFTER existing version(2) block:
this.version(3).stores({
  routines: 'id, userId, fetchedAt',
  quizAnswers: 'userId, completedAt',
  pendingSyncLogs: 'id, userId, synced, createdAt',  // compound index for flush query
});
```

### Server Action Pattern for Log Submit (online path)

```typescript
// Source: lib/actions/log.ts — mirrors lib/actions/routine.ts pattern

'use server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { symptomLog, triggerLog } from '@/lib/schema';
import { headers } from 'next/headers';
import { submitLogSchema } from '@/lib/schemas/log';

export async function submitLog(rawInput: unknown): Promise<LogResult> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) return { success: false, error: 'Not authenticated' };

  const parsed = submitLogSchema.safeParse(rawInput);
  if (!parsed.success) return { success: false, error: 'Invalid input.' };

  const { symptoms, triggers, loggedAt, notes } = parsed.data;
  const userId = session.user.id;

  await db.transaction(async (tx) => {
    if (symptoms.length > 0) {
      await tx.insert(symptomLog).values(
        symptoms.map(s => ({ ...s, userId, loggedAt, notes }))
      ).onConflictDoNothing();  // UUID idempotency
    }
    if (triggers.length > 0) {
      await tx.insert(triggerLog).values(
        triggers.map(t => ({ ...t, userId, loggedAt }))
      ).onConflictDoNothing();
    }
  });

  return { success: true };
}
```

### web-push Subscription Storage Schema

```typescript
// New table to add to lib/schema.ts

export const pushSubscription = pgTable('push_subscription', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),   // subscription.keys.p256dh
  auth: text('auth').notNull(),       // subscription.keys.auth
  expirationTime: timestamp('expiration_time', { withTimezone: true }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
    .$onUpdate(() => new Date()),
}, (t) => [
  index('push_sub_user_idx').on(t.userId),
]);

// notificationPreference — add to profile table (new column)
// notificationCadence: 'daily' | 'every_2_days' | 'weekly'
// lastNotifiedAt: timestamp
```

### Push Notification Send (Vercel Cron Route)

```typescript
// Source: web-push 3.6.7 API pattern
import webpush from 'web-push';

webpush.setVapidDetails(
  'mailto:support@glowify.app',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
);

const payload = JSON.stringify({
  title: 'Glowify',
  body: 'Quick check — how\'s your skin today?',
  url: '/log',
});

try {
  await webpush.sendNotification(
    { endpoint, keys: { p256dh, auth } },
    payload,
    { TTL: 86400 }  // 24 hours — expire if device offline
  );
  await db.update(profile).set({ lastNotifiedAt: new Date() })
    .where(eq(profile.userId, userId));
} catch (err) {
  if ((err as WebPushError).statusCode === 410) {
    // Subscription gone — delete from DB
    await db.delete(pushSubscription).where(eq(pushSubscription.endpoint, endpoint));
  }
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| SyncManager (Background Sync API) | Manual Dexie queue + online event | iOS Safari never shipped SyncManager | SyncManager is unreliable cross-platform; Dexie queue is the safe standard |
| FCM (Firebase) for push | Web Push API + VAPID | 2016 standardization | Self-hosted, no third-party dependency, works in Chrome/Firefox/Safari (iOS 16.4+) |
| `input[type=range]` for sliders | Radix UI Slider | ~2022 | Accessible, styleable, consistent |
| Redux for form state | react-hook-form + Zod | ~2021 | Dramatically less boilerplate; native Zod integration |

**Deprecated/outdated:**
- `next-pwa`: Abandoned — project already uses Serwist (correct replacement)
- `idb` package: Raw IndexedDB wrapper — project already uses Dexie (superset, better DX)
- Workbox BackgroundSyncPlugin for log sync: Unreliable on iOS; Dexie manual queue is the established project pattern

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Vercel cron is available on current Vercel plan | Architecture Patterns (Pattern 6) | Push scheduling needs alternative (e.g., Upstash QStash, or per-session client scheduling as degraded fallback) |
| A2 | iOS Safari 16.4+ Web Push support is sufficient for target users | Push Notification section | Older iOS devices won't receive push notifications; notify-on-open fallback may be needed |
| A3 | `profile.conditionTags` correctly reflects user's tracked conditions from Phase 2 quiz | LOG-01 / LOG-02 symptom rows | If conditionTags is null for any user, symptom form shows nothing; null guard required |

---

## Open Questions (RESOLVED)

1. **[RESOLVED] notificationPreference storage location: new column on `profile` or new `userPreferences` table?**
   - What we know: D-16 says "profile table or a new preferences table" — left unresolved
   - What's unclear: Whether a preferences table is warranted for a single column
   - Resolution: Add `notificationCadence` and `lastNotifiedAt` columns directly to the `profile` table to minimize schema complexity. Only create a separate preferences table if Phase 5+ adds >3 more preference columns.

2. **[RESOLVED] Product trigger "continued" flag — should it write a triggerLog row?**
   - What we know: D-06 says the form mirrors ProductAdoptionEvent types. Phase 3 `resumeStep` does NOT write an event for "continued" (only introduced/paused/removed do).
   - What's unclear: Whether a "continued" flag in the log form should write `triggerLog` row (for Phase 6 correlation) or just be display metadata.
   - Resolution: Write a `triggerLog` row with `triggerType: 'product'` and `triggerValue: routineStepId` for all four states including "continued". Phase 6 correlation needs the signal; omitting it now creates a data gap.

3. **[RESOLVED] Log history pagination: infinite scroll vs "Load more" button?**
   - What we know: Left to Claude's Discretion
   - Resolution: "Load more" button. Infinite scroll on a page that also has a form above it causes jarring scroll restoration. "Load more" is predictable, accessible, and simpler to implement correctly.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | web-push crypto operations | ✓ | v25.9.0 | — |
| Vercel cron | Push notification scheduling | [ASSUMED] | — | Upstash QStash or client-side degraded mode |

**Missing dependencies with no fallback:**
- None blocking — web-push is an npm install away; Vercel cron is configuration only

**Missing dependencies with fallback:**
- Vercel cron: If not available on plan, use Upstash QStash (free tier, same HTTP POST trigger pattern) as fallback

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 4.1.4 |
| Config file | vitest.config.ts |
| Quick run command | `npm test` |
| Full suite command | `npm test` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| LOG-01 | Severity score 1–10 validation | unit | `npm test -- tests/log-schemas.test.ts` | ❌ Wave 0 |
| LOG-02 | Multiple symptoms per session schema | unit | `npm test -- tests/log-schemas.test.ts` | ❌ Wave 0 |
| LOG-07 | Form submits with only required fields | unit | `npm test -- tests/log-schemas.test.ts` | ❌ Wave 0 |
| LOG-08 | Offline sync queue write | unit | `npm test -- tests/log-sync.test.ts` | ❌ Wave 0 |
| LOG-09 | Idempotent UUID insert (onConflictDoNothing) | unit | `npm test -- tests/log-actions.test.ts` | ❌ Wave 0 |
| LOG-13 | Edit/delete schema validation | unit | `npm test -- tests/log-actions.test.ts` | ❌ Wave 0 |
| LOG-14 / ANA-08 | PostHog event fired on submit | manual | Manual — PostHog debug console | manual-only |
| LOG-10/11 | Push scheduling cadence logic | unit | `npm test -- tests/push-schedule.test.ts` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `npm test`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `tests/log-schemas.test.ts` — Zod schema validation for symptomLogSchema, triggerLogSchema (REQ LOG-01, LOG-02, LOG-07)
- [ ] `tests/log-actions.test.ts` — Server Action validation paths, idempotent upsert behavior (REQ LOG-09, LOG-13)
- [ ] `tests/log-sync.test.ts` — flushSyncQueue logic, Dexie mock (REQ LOG-08)
- [ ] `tests/push-schedule.test.ts` — cadence eligibility logic: given lastNotifiedAt + cadence, returns correct boolean (REQ LOG-10, LOG-11)

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | auth.api.getSession at top of every Server Action — existing pattern |
| V3 Session Management | yes | Better Auth (existing) |
| V4 Access Control | yes | userId from session only — never from client payload (IDOR prevention) |
| V5 Input Validation | yes | Zod schemas shared client/server for all log inputs |
| V6 Cryptography | yes | web-push VAPID signing (library handles); never hand-roll |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| IDOR on log edit/delete | Elevation of Privilege | Verify `symptomLog.userId === session.user.id` before update/delete — same as `verifyStepOwnership` in routine.ts |
| Push subscription spoofing | Spoofing | Validate subscription endpoint belongs to authenticated user before saving; userId from session, not payload |
| CRON endpoint abuse | Tampering | Guard `/api/push/send` with `CRON_SECRET` env var checked against Authorization header |
| Log UUID collision / injection | Tampering | `onConflictDoNothing()` makes UUID conflicts safe; Zod validates UUID format before any DB write |
| Health data exposure in analytics | Information Disclosure | PostHog events must contain no symptom scores or trigger values — only event type + timestamp (ANA-07 pattern) |

---

## Sources

### Primary (HIGH confidence)
- `lib/offline-db.ts` — Verified Dexie v1/v2 pattern, confirmed v3 is next version
- `lib/schema.ts` — Verified symptomLog/triggerLog use client UUID PKs with no defaultRandom()
- `lib/hooks/use-offline-status.ts` — Verified wasOffline flag exists and is designed for Phase 4
- `lib/actions/routine.ts` — Verified Server Action pattern (auth → Zod → Drizzle transaction)
- `package.json` — Verified all existing dependency versions
- npm registry (direct fetch) — web-push 3.6.7, @radix-ui/react-slider 1.3.6, @radix-ui/react-accordion 1.2.12, @radix-ui/react-select 2.2.6, react-day-picker 9.14.0
- Serwist docs (serwist.pages.dev) — Confirmed push events must be added manually outside Serwist API

### Secondary (MEDIUM confidence)
- Serwist background sync documentation — BackgroundSyncPlugin pattern verified via official docs
- Web Push API (W3C) — push/notificationclick event handler pattern

### Tertiary (LOW confidence)
- Vercel cron availability on free tier — ASSUMED; verify in deployment dashboard

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified against npm registry and installed package.json
- Architecture: HIGH — all patterns derived from existing codebase or official docs
- Pitfalls: HIGH — derived from codebase analysis and verified API behavior
- Push scheduling (Vercel cron): MEDIUM — functional pattern is correct; plan availability is ASSUMED

**Research date:** 2026-04-13
**Valid until:** 2026-05-13 (30 days — stable libraries)
