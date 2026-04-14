# Phase 3: Routine & Product Catalog - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-13
**Phase:** 03-routine-product-catalog
**Areas discussed:** Step editing UX, Product adoption tracking, Affiliate link display, Offline sync for edits
**Mode:** auto (all decisions auto-selected with recommended defaults)

---

## Step Editing UX

| Option | Description | Selected |
|--------|-------------|----------|
| Inline editing on step cards | Tap card to expand edit form, swipe for pause/remove | ✓ |
| Dedicated edit screen | Navigate to /routine/edit/[stepId] for each step | |
| Modal-based editing | Open a modal dialog for each step edit | |

**User's choice:** [auto] Inline editing on step cards (recommended default)
**Notes:** Keeps user in context on routine page. Swipe-to-reveal for destructive actions with confirmation dialog.

---

## Product Adoption Tracking

| Option | Description | Selected |
|--------|-------------|----------|
| Silent background logging | Log events to DB, no user-facing UI | ✓ |
| Visible event timeline | Show product history on step cards | |
| User-prompted logging | Ask user to confirm each state change event | |

**User's choice:** [auto] Silent background logging (recommended default)
**Notes:** Data exists for Phase 6 correlation. No user-facing timeline in Phase 3.

---

## Affiliate Link Display

| Option | Description | Selected |
|--------|-------------|----------|
| Small badge below product name | Visible but not dominant, outline variant | ✓ |
| Banner at top of step card | More prominent, takes card space | |
| Inline text after product name | Least intrusive, may be missed | |

**User's choice:** [auto] Small badge below product name (recommended default)
**Notes:** Per REC-09, must say "Affiliate link — we may earn a commission". Above the fold.

---

## Offline Sync for Edits

| Option | Description | Selected |
|--------|-------------|----------|
| Optimistic UI, require connectivity | TanStack Query mutations with rollback on failure | ✓ |
| Full offline outbox | Queue mutations offline, sync on reconnect | |
| Block edits when offline | Show "connect to edit" message | |

**User's choice:** [auto] Optimistic UI, require connectivity (recommended default)
**Notes:** Full offline sync ships in Phase 4. Phase 3 updates Dexie cache after successful mutations.

---

## Claude's Discretion

- Swipe gesture implementation
- Bottom sheet component choice
- Edit form layout
- Toast notification copy
- Animation/transition details

## Deferred Ideas

- Routine step reordering via drag-and-drop — potential backlog item
- Full offline mutation sync — Phase 4
- Affiliate click tracking — Phase 9
