---
phase: 04
slug: symptom-trigger-logging
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-04-13
---

# Phase 04 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.4 |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | LOG-01 | — | N/A | unit | `npm test -- tests/log-schemas.test.ts` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | LOG-02 | — | N/A | unit | `npm test -- tests/log-schemas.test.ts` | ❌ W0 | ⬜ pending |
| 04-01-03 | 01 | 1 | LOG-03 | — | N/A | unit | `npm test -- tests/log-schemas.test.ts` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 1 | LOG-08 | — | N/A | unit | `npm test -- tests/log-sync.test.ts` | ❌ W0 | ⬜ pending |
| 04-02-02 | 02 | 1 | LOG-09 | T-04-01 | onConflictDoNothing on UUID | unit | `npm test -- tests/log-actions.test.ts` | ❌ W0 | ⬜ pending |
| 04-03-01 | 03 | 2 | LOG-13 | T-04-02 | IDOR check on edit/delete | unit | `npm test -- tests/log-actions.test.ts` | ❌ W0 | ⬜ pending |
| 04-06-01 | 06 | 2 | LOG-10, LOG-11 | T-04-03 | CRON_SECRET guard | unit | `npm test -- tests/push-schedule.test.ts` | ❌ W0 | ⬜ pending |
| 04-05-01 | 05 | 3 | LOG-14, ANA-08 | T-04-04 | No health data in events | manual | Manual — PostHog debug console | manual-only | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

**Note:** LOG-07 (complete daily log in <60 seconds) is a UX timing requirement verified via manual testing only — see Manual-Only Verifications below.

---

## Wave 0 Requirements

- [ ] `tests/log-schemas.test.ts` — Zod schema validation for symptomLogSchema, triggerLogSchema (LOG-01, LOG-02, LOG-03)
- [ ] `tests/log-actions.test.ts` — Server Action validation, idempotent upsert (LOG-09, LOG-13)
- [ ] `tests/log-sync.test.ts` — flushSyncQueue logic with Dexie mock (LOG-08)
- [ ] `tests/push-schedule.test.ts` — cadence eligibility logic (LOG-10, LOG-11)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| PostHog log_submitted event fires | LOG-14, ANA-08 | Requires live PostHog session | Submit log, check PostHog debug console for event |
| Push notification display | LOG-12 | Requires device with notification permission | Grant permission, set cadence, wait for notification, verify exact copy |
| Full log in <60s on mobile | LOG-07 | UX timing on real device | Open log on 375px viewport, complete all fields, time submission |
| Offline log → sync on reconnect | LOG-08 | Requires real offline/online toggle | Go offline in DevTools, submit log, go online, verify server receipt |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 10s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** ready
