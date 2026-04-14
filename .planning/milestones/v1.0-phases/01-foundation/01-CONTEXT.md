# Phase 1: Foundation - Context

**Gathered:** 2026-04-10 (assumptions mode)
**Status:** Ready for planning

<domain>
## Phase Boundary

Stand up the authenticated, PWA-installable application shell with GDPR-compliant consent architecture and the complete database schema — everything every subsequent phase depends on. This phase does NOT include the quiz, logging, progress graphs, or AI features — those come in Phases 2–9. It ends when a user can sign up, see the wellness disclaimer, opt in or out of AI personalization (separately), install the PWA, and view an offline app shell.

</domain>

<decisions>
## Implementation Decisions

### Auth & Sign-up
- **D-01:** Email/password + Google OAuth at launch. Apple OAuth deferred until after MVP ships — requires Apple Developer account, App Store Connect setup, and domain verification, which adds friction before first user.
- **D-02:** Password reset via email link (Better Auth built-in).
- **D-03:** Sessions persist across device restarts (Better Auth session config).

### GDPR Consent UX
- **D-04:** Wellness disclaimer is a required acknowledgment step during the signup flow — not a dismissible modal. User must tap "I understand" before account creation completes.
- **D-05:** AI personalization consent is a completely separate screen — never bundled into signup terms or a combined modal. User can skip it at signup and access it later from account settings.
- **D-06:** ConsentRecord table stores: consent_type (wellness_disclaimer | ai_personalization | aggregate_insights), granted_at, withdrawn_at, ip_hash (no PII), user_agent_hash. Append-only — withdrawals add a new row, not update existing.
- **D-07:** Wellness disclaimer copy: "Glowify is a wellness tool, not a medical service. Nothing here is medical advice or a diagnosis." Shown on signup AND as a persistent badge on all recommendation/correlation surfaces.

### UI Shell & Navigation
- **D-08:** Bottom tab bar with 4 tabs: **Home** (routine), **Log**, **Progress**, **Account**. No top navigation bar. Mobile-first layout optimized for one-thumb reach.
- **D-09:** shadcn/ui components throughout. Tailwind CSS v4.0 (CSS-first config — no tailwind.config.js).
- **D-10:** Loading states use shadcn/ui Skeleton components. Error boundaries at route level with a generic fallback UI.

### Database Schema
- **D-11:** Full schema defined in a single Drizzle migration in Phase 1 — all 9 tables: User, Profile, Routine, RoutineStep, SymptomLog, TriggerLog, PhotoEntry, AffiliateEvent, ConsentRecord. Not incremental per phase. This is a greenfield project so a full upfront schema is safe and prevents cross-phase migration conflicts.
- **D-12:** All tables have `created_at` and `updated_at` timestamps (Drizzle defaults). All user-owned tables have `user_id` FK with cascade delete (required for GDPR deletion).

### PWA & Offline Scope (Phase 1 only)
- **D-13:** Phase 1 offline = app shell cached by Serwist service worker + last-fetched routine readable offline. Full offline logging infra (IndexedDB outbox, sync queue) ships in Phase 4 alongside the logging feature.
- **D-14:** PWA manifest: standalone display mode, correct icons (192px + 512px maskable), theme color matching brand. Verified installable on iOS Safari and Android Chrome.
- **D-15:** Persistent storage requested via `navigator.storage.persist()` on app init (best-effort — not blocking).

### Analytics
- **D-16:** PostHog initialized in cookieless mode on app load. No cookie consent banner required for EU users. Event stubs wired for Phase 2 quiz funnel (quiz_started, quiz_step_completed, quiz_completed) so they're ready when Phase 2 ships.

### Claude's Discretion
- Exact color palette and brand tokens (within Tailwind v4 constraints)
- Specific shadcn/ui component variants (e.g., which Button variant for primary CTA)
- Loading skeleton designs
- Error state copy
- Exact PBKDF2 iteration count for any Phase 1 key derivation (if needed)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project context
- `.planning/PROJECT.md` — Vision, core value, constraints, key decisions
- `.planning/REQUIREMENTS.md` — AUTH-01 through AUTH-06, AUTH-09, AUTH-10, REC-10, REC-11, PRIV-01, PRIV-02, PRIV-05, PRIV-06, PRIV-07 (Phase 1 requirements)
- `.planning/STATE.md` — Current project state and locked stack decisions

### Research
- `.planning/research/STACK.md` — Full stack recommendations with versions (Next.js 16.2, Better Auth, Neon/Drizzle, Serwist, PostHog, Tailwind v4, shadcn/ui)
- `.planning/research/ARCHITECTURE.md` — DB schema entities, component boundaries, build order rationale
- `.planning/research/PITFALLS.md` — GDPR Special Category data classification, consent architecture requirements, wellness disclaimer patterns

### Phase roadmap
- `.planning/ROADMAP.md` §Phase 1 — 8 plans, success criteria, requirements coverage

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet — greenfield project. Phase 1 establishes all patterns.

### Established Patterns
- All patterns are being established in this phase. Downstream phases inherit:
  - shadcn/ui component conventions
  - Server Action mutation pattern (no separate API server)
  - Drizzle query patterns
  - PostHog event naming convention

### Integration Points
- Better Auth sessions → all authenticated routes in Phases 2–9
- Drizzle schema migrations → all data writes in Phases 2–9
- ConsentRecord table → AI personalization gate in Phase 8
- PostHog initialization → all analytics events in Phases 2–9
- Serwist service worker → offline logging in Phase 4, offline graphs in Phase 5

</code_context>

<specifics>
## Specific Ideas

- Wellness disclaimer must be visible as a persistent badge on ALL recommendation and correlation surfaces (not just during signup) — this is a hard requirement from the pitfalls research.
- Better Auth was chosen over Clerk specifically to keep all session/user data in Neon (required for GDPR cascade deletion in Phase 9). Do not introduce any auth middleware that stores tokens outside Neon.
- `next-pwa` is abandoned and incompatible with App Router — use Serwist (`@serwist/next`) exclusively. Do not reference next-pwa in any plan.
- Vercel Postgres was sunset December 2024 — use Neon exclusively. Any plan referencing Vercel Postgres is outdated.

</specifics>

<deferred>
## Deferred Ideas

- Full offline log sync (IndexedDB outbox + pending_sync queue) — Phase 4
- Push notification infrastructure — Phase 4
- Photo encryption key derivation — Phase 7
- Apple OAuth — post-MVP (after first users)
- Aggregate consent UI — Phase 8

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-04-10 (assumptions mode — all assumptions confirmed)*
