---
phase: 03
slug: routine-product-catalog
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-13
---

# Phase 03 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 4.1.4 |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `npm test -- --reporter=verbose` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- --reporter=verbose`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | REC-03 | T-03-01 | Auth check + ownership join | unit | `npm test -- tests/routine-actions.test.ts -t "editStep"` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | REC-04 | T-03-01 | Auth check + ownership join | unit | `npm test -- tests/routine-actions.test.ts -t "addStep"` | ❌ W0 | ⬜ pending |
| 03-01-03 | 01 | 1 | REC-05 | T-03-01 | Auth check + ownership join | unit | `npm test -- tests/routine-actions.test.ts -t "removeStep"` | ❌ W0 | ⬜ pending |
| 03-01-04 | 01 | 1 | REC-06 | T-03-01 | Auth check + ownership join | unit | `npm test -- tests/routine-actions.test.ts -t "pauseStep"` | ❌ W0 | ⬜ pending |
| 03-04-01 | 04 | 1 | AFF-03 | — | N/A | unit | `npm test -- tests/affiliate-utils.test.ts` | ❌ W0 | ⬜ pending |
| 03-04-02 | 04 | 1 | AFF-04 | — | N/A | unit | `npm test -- tests/affiliate-utils.test.ts -t "no affiliate"` | ❌ W0 | ⬜ pending |
| 03-04-03 | 04 | 1 | AFF-01 | — | N/A | unit | `npm test -- tests/affiliate-utils.test.ts -t "expiry"` | ❌ W0 | ⬜ pending |
| 03-05-01 | 05 | 2 | REC-09, AFF-02 | — | N/A | unit | `npm test -- tests/affiliate-badge.test.tsx` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/routine-actions.test.ts` — stubs for REC-03, REC-04, REC-05, REC-06 (Server Action logic)
- [ ] `tests/affiliate-utils.test.ts` — covers AFF-01, AFF-03, AFF-04 (pure function tests)
- [ ] `tests/affiliate-badge.test.tsx` — covers REC-09/AFF-02 (badge copy snapshot)
- [ ] Install Wave 0 deps: `npm install @tanstack/react-query vaul @radix-ui/react-dialog @radix-ui/react-alert-dialog && npm install --save-dev @tanstack/react-query-devtools`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Swipe-to-reveal gesture on iOS Safari | D-02 | Touch gesture on physical device | Open routine page on iPhone, swipe left on a step card, verify pause/remove buttons appear |
| Optimistic update rollback on network failure | D-05, D-16 | Requires simulated offline state | Open routine page, disable network in DevTools, tap edit, verify change rolls back with toast |
| Affiliate badge visibility above fold | REC-09, AFF-02 | Visual layout on real viewport | Open routine with affiliate steps on 375px viewport, verify badge is visible without scrolling within the card |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
