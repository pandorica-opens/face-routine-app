# Phase 1: Foundation - Discussion Log (Assumptions Mode)

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions captured in CONTEXT.md — this log preserves the analysis.

**Date:** 2026-04-10
**Phase:** 01-foundation
**Mode:** assumptions
**Areas analyzed:** Auth & Sign-up, GDPR Consent UX, UI Shell & Navigation, Database Schema, PWA & Offline Scope, Analytics

## Assumptions Presented

### Auth & Sign-up
| Assumption | Confidence | Evidence |
|------------|-----------|----------|
| Email/password + Google OAuth at launch; Apple OAuth deferred | Likely | ROADMAP.md plan 01-02; Apple OAuth setup complexity |
| Password reset via email link | Confident | Better Auth built-in capability |
| Sessions persist across device restarts | Confident | Better Auth session config |

### GDPR Consent UX
| Assumption | Confidence | Evidence |
|------------|-----------|----------|
| Wellness disclaimer = required acknowledgment during signup (not dismissible) | Confident | PITFALLS.md GDPR requirements |
| AI personalization consent = separate screen, never bundled | Confident | ROADMAP.md plan 01-03; PITFALLS.md |
| ConsentRecord append-only (withdrawals add new row) | Confident | GDPR compliance pattern |

### UI Shell & Navigation
| Assumption | Confidence | Evidence |
|------------|-----------|----------|
| Bottom tab bar, 4 tabs: Home / Log / Progress / Account | Likely | ROADMAP.md plan 01-06; mobile-first PWA standard |
| shadcn/ui + Tailwind v4 throughout | Confident | STACK.md locked decisions |

### Database Schema
| Assumption | Confidence | Evidence |
|------------|-----------|----------|
| Full 9-table schema in single Phase 1 migration | Confident | ROADMAP.md plan 01-01 explicit |
| All tables have created_at, updated_at, user_id with cascade delete | Confident | GDPR deletion cascade requirement (Phase 9) |

### PWA & Offline Scope
| Assumption | Confidence | Evidence |
|------------|-----------|----------|
| Phase 1 offline = app shell + last routine only; full offline logging in Phase 4 | Likely | ROADMAP.md phase plan separation |
| Serwist (not next-pwa) for service worker | Confident | STACK.md — next-pwa abandoned |

### Analytics
| Assumption | Confidence | Evidence |
|------------|-----------|----------|
| PostHog cookieless mode, no cookie banner | Confident | STACK.md |

## Corrections Made

No corrections — all assumptions confirmed by user.

## External Research

No external research performed — all information sourced from existing research documents (STACK.md, ARCHITECTURE.md, PITFALLS.md) written during project initialization.
