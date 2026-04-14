# Roadmap: Glowify

## Milestones

- ✅ **v1.0 MVP** — Phases 1-4 (shipped 2026-04-14)
- 📋 **v2.0** — TBD (planned)

## Phases

<details>
<summary>✅ v1.0 MVP (Phases 1-4) — SHIPPED 2026-04-14</summary>

- [x] Phase 1: Foundation (10/10 plans) — Auth, PWA shell, database schema, GDPR consent, offline scaffolding
- [x] Phase 2: Quiz & Onboarding (5/5 plans) — Skin quiz, profile, rule-based routine generation
- [x] Phase 3: Routine & Product Catalog (5/5 plans) — Routine management, affiliate scaffolding, product adoption tracking
- [x] Phase 4: Symptom & Trigger Logging (7/7 plans) — Daily log flow, offline sync, push notifications

**Not started (deferred):**
- Phase 5: Progress Graphs (0/6 plans) — Deferred to v2.0

See [v1.0-ROADMAP.md](milestones/v1.0-ROADMAP.md) for full details.

</details>

### 📋 v2.0 (Planned)

Phases TBD — run `/gsd-new-milestone` to define.

---

## Stack Decisions

Locked decisions carried forward from v1.0:

| Layer | Choice | Key Constraint |
|-------|--------|----------------|
| Framework | Next.js 16.2, App Router, Server Actions | Server Components keep AI keys/DB queries server-side; Turbopack is default bundler |
| Styling | Tailwind CSS v4.0 (CSS-first config) | No tailwind.config.js; container queries built-in for mobile-first PWA |
| Components | shadcn/ui (Radix + Tailwind) | Copy-paste model; chart components built on Recharts |
| State | Zustand (client ephemeral) + TanStack Query v5 (server state) | Offline-first writes go to IndexedDB first |
| Database | Neon (serverless PostgreSQL) + Drizzle ORM | Drizzle runs in Edge Runtime without connection pooler |
| Auth | Better Auth (self-hosted, Drizzle adapter) | Sessions stored in Neon DB |
| Storage | Vercel Blob (private mode, AES-256 at rest) | Photos served only through Vercel Functions |
| Analytics | PostHog (cookieless mode) | No cookie consent banner needed |
| PWA | Serwist (@serwist/next) | next-pwa is unmaintained |
| Offline | IndexedDB via Dexie.js + manual sync queue flush | SyncManager NOT used — poor iOS Safari support |
| Forms | React Hook Form + Zod (shared frontend/backend schemas) | Single Zod schema validates both client and server |
| Testing | Vitest (unit/integration) + Playwright (E2E) | Both confirmed in official Next.js docs |

---

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Foundation | v1.0 | 10/10 | Complete | 2026-04-10 |
| 2. Quiz & Onboarding | v1.0 | 5/5 | Complete | 2026-04-11 |
| 3. Routine & Product Catalog | v1.0 | 5/5 | Complete | 2026-04-12 |
| 4. Symptom & Trigger Logging | v1.0 | 7/7 | Complete | 2026-04-14 |
| 5. Progress Graphs | v1.0 | 0/6 | Deferred | - |
