---
status: partial
phase: 04-symptom-trigger-logging
source: [04-VERIFICATION.md]
started: 2026-04-14T01:15:00Z
updated: 2026-04-14T01:15:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. Confirm Drizzle schema live
expected: Run SELECT against information_schema.tables and information_schema.columns to confirm push_subscription table and notification_cadence/last_notified_at columns exist in Neon.
result: [pending]

### 2. Full log flow mobile timing
expected: Complete a log entry on a 375px viewport and confirm it completes under 60 seconds.
result: [pending]

### 3. Offline log submission and sync
expected: Use DevTools Network offline mode, submit a log, go back online, confirm sync.
result: [pending]

### 4. Push notification end-to-end
expected: After fixing CR-01/CR-02/CR-03 and confirming schema live, trigger the cron and verify exact notification copy.
result: [pending]

### 5. PostHog analytics events
expected: Confirm events fire with only metadata (no health data leakage).
result: [pending]

### 6. Fix three critical code bugs before production
expected: CR-01 (CRON_SECRET auth bypass), CR-02 (push subscribe response not checked), CR-03 (VAPID non-null assertions) — all in push notification path.
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
