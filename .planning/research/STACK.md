# Stack Research: Glowify

**Researched:** 2026-04-09
**Mode:** Ecosystem
**Overall confidence:** MEDIUM-HIGH (core framework HIGH via official docs; supporting libraries MEDIUM via training data + partial verification)

---

## Frontend

### Framework: Next.js 16.2 (App Router)

**Recommendation:** Next.js with the App Router. Not Remix, not Vite SPA, not Create React App.

**Why:**
- Current stable version is 16.2 (released March 25, 2026), confirmed via nextjs.org/blog
- Turbopack is now the stable default bundler — ~400% faster dev startup, ~50% faster rendering than webpack
- React Compiler (automatic memoization) is stable as of Next.js 16 — eliminates manual `useMemo`/`useCallback` for most cases
- React 19.2 support — Server Actions, `use()` hook, async transitions
- Built-in PWA guide in official docs (`/docs/app/guides/progressive-web-apps`)
- Server Components allow keeping AI API keys, DB queries, and sensitive logic server-side without a separate backend process
- Next.js Server Actions replace many REST endpoints for mutations — reduces boilerplate significantly for a greenfield app
- Vercel deployment is frictionless; Neon and Vercel Blob integrate via Marketplace with env var injection

**Confidence:** HIGH — verified via official nextjs.org/blog

```bash
npx create-next-app@latest glowify --typescript --tailwind --app
```

---

### UI Styling: Tailwind CSS v4.0

**Recommendation:** Tailwind CSS v4.0. Not v3 (it's the previous major). Not CSS Modules. Not styled-components.

**Why:**
- v4.0 released January 22, 2025 — stable, production-ready
- CSS-first configuration (no `tailwind.config.js` required) — cleaner project root
- 3.78x faster full builds, 182x faster incremental rebuilds versus v3.4
- Built-in container queries — critical for mobile-first responsive components in a PWA
- First-party Vite plugin and PostCSS plugin — integrates cleanly with Next.js/Turbopack

**Confidence:** HIGH — verified via tailwindcss.com/blog/tailwindcss-v4

```bash
npm install tailwindcss @tailwindcss/postcss
```

---

### UI Components: shadcn/ui

**Recommendation:** shadcn/ui. Not Chakra UI. Not MUI. Not Radix directly.

**Why:**
- Copy-paste component model — you own the code, no runtime dependency to update or break
- Built on Radix UI primitives (accessibility) + Tailwind CSS — matches our stack exactly
- Includes chart components built on Recharts (area charts, line charts) — directly serves the symptom severity graphing feature
- Active community, widely adopted in 2024-2025 TypeScript/Next.js projects
- Does NOT add bundle weight for unused components

**Confidence:** MEDIUM — based on training data + ecosystem knowledge; shadcn/ui does not have a traditional versioned release

```bash
npx shadcn@latest init
npx shadcn@latest add chart card button input form
```

---

### State Management: Zustand (client) + TanStack Query v5 (server state)

**Recommendation:** Split state concern cleanly. Zustand for ephemeral client-only state (quiz progress, UI state, photo capture flow). TanStack Query for all server data (routine, tracking entries, user profile).

**Why Zustand over Redux:**
- Zero boilerplate — a store is 10 lines, not 5 files
- No Provider wrapper needed (uses module-level store)
- TypeScript-first design
- ~5KB gzipped

**Why TanStack Query over SWR or manual fetch:**
- Background refetching, cache invalidation, and optimistic updates out of the box
- Mutation hooks with rollback — critical for the offline/optimistic tracking entry pattern
- First-class support for Next.js App Router (v5 ships a `@tanstack/react-query` adapter)
- DevTools included

**Confidence:** MEDIUM — based on training data; ecosystem consensus strongly favors this pairing as of 2025

```bash
npm install zustand @tanstack/react-query @tanstack/react-query-devtools
```

---

### Data Visualization: shadcn/ui Charts (Recharts)

**Recommendation:** Use the chart components that ship with shadcn/ui (built on Recharts). Do not add a separate charting library.

**Why:**
- shadcn/ui ships Area, Line, Bar, Radar charts — covers symptom severity trends, trigger correlation heat maps
- Recharts is SVG-based, accessible, and composable
- Avoids dependency sprawl — one charting library, not two

**Confidence:** MEDIUM — shadcn/ui chart components confirmed via ui.shadcn.com/charts (docs exist); Recharts as underlying dependency is well-established

---

### Form Handling: React Hook Form + Zod

**Recommendation:** React Hook Form for form state, Zod for schema validation. Use `@hookform/resolvers` to connect them.

**Why:**
- React Hook Form avoids controlled-component re-renders — critical for the multi-step quiz UX
- Zod schemas are reusable for API validation (tRPC/Server Actions input parsing) — define once, validate everywhere
- shadcn/ui Form components are pre-built around React Hook Form

**Confidence:** MEDIUM — industry standard pairing, widely documented

```bash
npm install react-hook-form zod @hookform/resolvers
```

---

## Backend / API

### Pattern: Next.js Server Actions + Route Handlers

**Recommendation:** Use Next.js Server Actions as the primary mutation layer. Use Route Handlers (API routes) only for: webhooks, affiliate link redirect tracking, and the AI photo analysis endpoint.

**Why Server Actions over tRPC or a separate Express/Hono server:**
- Zero additional infrastructure — runs inside Next.js, deploys to Vercel Functions automatically
- Type-safe by default when called from Server or Client Components — no manual endpoint typing
- Works seamlessly with React 19 `useActionState` for progressive enhancement
- Eliminates an entire API layer for a greenfield project of this scope
- tRPC adds value when you have a truly separate API server with multiple clients — not the case here

**When to use Route Handlers instead of Server Actions:**
- Affiliate link click tracking (GET `/api/track/[affiliateId]` → redirect)
- AI analysis endpoint (POST `/api/analyze-photo`) — needs streaming response
- Webhook receivers (Stripe if monetized later)

**Confidence:** HIGH — Next.js 16 official docs and blog confirm Server Actions are stable and the recommended mutation pattern for App Router

---

### Validation: Zod (shared frontend/backend)

Define Zod schemas once in a `/lib/schemas/` directory. Import in Server Actions for input validation. Import in React Hook Form resolvers for client validation. Single source of truth.

---

## Database

### Primary Database: Neon (serverless PostgreSQL)

**Recommendation:** Neon. Not PlanetScale (MySQL, deprecated free tier). Not Supabase DB. Not SQLite. Not Vercel Postgres (sunset December 2024).

**Why Neon over alternatives:**
- Vercel Postgres was sunset in December 2024 and all existing databases migrated to Neon — confirmed via vercel.com/docs/postgres
- Neon is the official Vercel Marketplace recommended Postgres provider
- Serverless/autoscaling — scales to zero when not in use (important for early-stage startup cost control)
- Branch-based development workflow — create a database branch per PR for safe schema migrations
- Standard PostgreSQL — no vendor-specific query language lock-in

**Why PostgreSQL over MongoDB or other NoSQL:**
- Symptom tracking data is highly relational: users → tracking_entries → symptoms → triggers → products
- Correlation queries (trigger analysis) are dramatically simpler with SQL JOINs than document-based lookup
- PostgreSQL's JSONB column handles flexible quiz response storage without a separate schema migration

**Confidence:** HIGH for "use Neon" (confirmed Vercel Postgres is sunset, Neon is the replacement). MEDIUM for "PostgreSQL is right" (well-established for relational health data, but not directly verified via docs this session).

---

### ORM: Drizzle ORM

**Recommendation:** Drizzle ORM. Not Prisma. Not raw `pg`.

**Why Drizzle over Prisma:**
- Drizzle runs in Vercel Edge Runtime and Serverless Functions without connection pool issues — Prisma requires a connection pooler (PgBouncer/Prisma Accelerate) for serverless, which is extra infrastructure
- Drizzle schema is TypeScript-first: you write schema as TS code, not a Prisma SDL, so it's easier to colocate with Zod schemas
- Drizzle's query builder produces SQL you can read and debug directly
- Much smaller runtime footprint (~30KB vs Prisma's ~300KB query engine)
- Neon has first-class Drizzle integration docs

**Why not raw `pg`:**
- No type safety on query results
- Manual migration management

**Confidence:** MEDIUM — based on training data and ecosystem trends (Drizzle adoption grew significantly in 2024-2025). Prisma's serverless limitation is well-documented but versions may have changed.

```bash
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit
```

---

## Auth

### Authentication: Better Auth

**Recommendation:** Better Auth. Not Clerk. Not Auth.js/NextAuth v5.

**Why Better Auth over Clerk:**
- Clerk charges per MAU — for a wellness app with retention, costs scale with success
- Better Auth is open-source, self-hosted — zero per-user auth cost
- Better Auth stores sessions in YOUR database (Neon) — you own all user data, which matters for a health app where data deletion and portability are legal requirements (GDPR, CCPA)
- First-class Drizzle ORM adapter — schema tables generated automatically
- Supports: Email/password, Google OAuth, Apple OAuth, magic links, MFA — covers all Glowify auth requirements

**Why Better Auth over Auth.js v5 (NextAuth):**
- Better Auth has a more complete feature set out of the box (organizations, two-factor, session management)
- Auth.js v5 is still officially in "beta/RC" status as of training data cutoff; verify stability before choosing
- Better Auth has explicit Next.js App Router support with middleware helpers

**Caveat:** Better Auth is a newer library (emerged 2024). If it proves unstable during Phase 1 research, fall back to Auth.js v5 — it is more battle-tested with a larger community.

**Confidence:** MEDIUM — based on training data. Recommend verifying Better Auth's current version and stability against its GitHub releases before committing.

```bash
npm install better-auth
```

---

## Storage (Photos / Encrypted)

### Photo Storage: Vercel Blob (Private Mode)

**Recommendation:** Vercel Blob in private storage mode. Not AWS S3 directly. Not Cloudflare R2 (adds infra complexity). Not Supabase Storage.

**Why Vercel Blob:**
- AES-256 encryption at rest — confirmed via vercel.com/docs/vercel-blob/security
- Private storage mode: files are inaccessible without a valid auth token; delivered only through Vercel Functions where you enforce your own auth logic
- Hard-to-guess URLs with `addRandomSuffix: true` — defense in depth
- Backed by AWS S3 (99.999999999% durability, 99.99% availability) — confirmed via Vercel docs
- Integrates with Vercel project via Marketplace — env vars injected automatically
- Multipart upload support for large photo files
- 20 global regions for data residency compliance

**Client-Side Encryption (additional layer for before/after photos):**
Vercel Blob provides server-side AES-256 encryption. For the before/after photo vault, add client-side encryption before upload using the Web Crypto API (`window.crypto.subtle`) — encrypt with a key derived from the user's session. This ensures photos are encrypted at the client before leaving the device, giving users provable privacy even from the server operator.

```typescript
// Pattern: encrypt before upload
const key = await deriveKeyFromSession(sessionToken);
const encrypted = await window.crypto.subtle.encrypt(
  { name: 'AES-GCM', iv },
  key,
  photoArrayBuffer
);
await put(`photos/${userId}/${photoId}.enc`, encrypted, { access: 'private' });
```

**Why not Supabase Storage:**
- Would require adopting Supabase for auth + DB too (it's a platform, not just storage)
- Adds vendor coupling for a project already on Vercel/Neon

**Confidence:** HIGH for "Vercel Blob with AES-256" (confirmed via official docs). MEDIUM for "add client-side Web Crypto layer" (standard web security pattern, not Vercel-specific).

```bash
npm install @vercel/blob
```

---

## AI / ML Integration

### AI Layer: Vercel AI SDK (`ai` package)

**Recommendation:** Vercel AI SDK as the abstraction layer over AI providers. OpenAI GPT-4o as the primary model for vision + personalization. Do not build raw API calls to OpenAI directly.

**Why Vercel AI SDK:**
- Provider-agnostic abstraction — swap OpenAI for Anthropic, Google Gemini, or local models without rewriting call sites
- Streaming responses out of the box — important for the AI recommendation UX (progressive reveal)
- `useChat` and `useCompletion` React hooks for streaming chat interfaces
- `generateObject` for structured JSON output (quiz analysis → routine recommendation as typed schema)
- Image input support — send photo + symptom log → get skin analysis output
- First-class Next.js integration — works in Server Components, Route Handlers, and Server Actions

**Primary Model: OpenAI GPT-4o**
- Multimodal (text + image) — handles before/after photo analysis and routine personalization in one model
- Strong reasoning for medical-adjacent content
- Well-established content moderation for health contexts

**Use pattern for Glowify:**
1. Quiz completion → `generateObject` call → structured routine recommendation
2. Symptom log + recent photos → `generateText` call → trend analysis and suggestions
3. Photo upload → `generateObject` call → skin condition severity score (AI opt-in feature)

**Confidence:** MEDIUM — Vercel AI SDK confirmed as a Vercel product; specific version and current feature set not verified this session (WebFetch blocked for sdk.vercel.ai). Recommend checking https://sdk.vercel.ai/docs for current version before starting Phase 1.

```bash
npm install ai @ai-sdk/openai
```

---

## Analytics

### Analytics: PostHog

**Recommendation:** PostHog (cloud-hosted). Not Google Analytics 4. Not Mixpanel. Not Amplitude.

**Why PostHog:**
- Privacy-first — GDPR compliant, cookieless option, data can be self-hosted if required later
- Captures: pageviews, custom events, funnel analysis, session recording, feature flags, A/B tests — all in one SDK
- Specifically tracks what Glowify needs: quiz_started, quiz_completed, routine_viewed, tracking_entry_logged, ai_optin_clicked, affiliate_link_clicked, photo_uploaded
- Funnel analysis built-in — directly answers "what % of users complete the quiz → view routine → log first entry?"
- Free tier: 1M events/month — sufficient for early growth
- Next.js integration is a single `PostHogProvider` wrapper + `posthog.capture()` calls

**Why not Google Analytics 4:**
- GA4 requires cookie consent banners for EU users — adds friction and legal complexity for a health app targeting sensitive populations
- GA4 is session-based, not user-action-based — poor fit for engagement tracking in a single-page PWA

**Confidence:** MEDIUM — PostHog is well-established; pricing and free tier limits based on training data. Verify current limits at posthog.com/pricing.

```bash
npm install posthog-js posthog-node
```

---

## PWA Tooling

### Service Worker: Serwist (not next-pwa, not vanilla Workbox)

**Recommendation:** Serwist (`@serwist/next`). Not `next-pwa` (unmaintained). Not manually configuring Workbox.

**Why Serwist:**
- `next-pwa` has not seen meaningful updates since 2022 and is not compatible with Next.js App Router
- Serwist is the community-maintained spiritual successor to next-pwa, built on Workbox v7
- Provides a typed Next.js plugin + service worker utilities
- Handles: precaching of Next.js static assets, runtime caching strategies, background sync for offline tracking entry submission

**Web App Manifest:**
Configure in `public/manifest.json` with:
- `display: "standalone"` — true PWA install experience
- `start_url: "/"` — loads directly into the app
- Icons at 192x192 and 512x512 (maskable variants for Android adaptive icons)
- `theme_color` matching brand
- `background_color` for splash screen

**Offline strategy for Glowify:**
- Cache-first for static assets (JS, CSS, fonts, images)
- Network-first with cache fallback for API routes (routine data, tracking history)
- Background sync for symptom tracking entries created offline — sync when connection restores

**Confidence:** MEDIUM — `next-pwa` deprecation is well-known in the ecosystem. Serwist existence confirmed from training data (emerged 2023-2024). Verify current Serwist version and Next.js 16 compatibility at serwist.pages.dev before adopting.

```bash
npm install @serwist/next serwist
```

---

## Testing

### Unit + Integration: Vitest

**Recommendation:** Vitest. Not Jest. Not Mocha.

**Why Vitest over Jest:**
- Native ESM support — no transform configuration needed for modern imports
- Turbopack-compatible (Jest can have friction with the Turbopack build pipeline)
- Drop-in Jest API replacement — no new assertion syntax to learn
- Dramatically faster than Jest for large test suites (runs in parallel with Vite's esbuild)
- Next.js official docs list Vitest as a recommended testing option (confirmed via nextjs.org/docs/llms.txt)

**What to test with Vitest:**
- Zod schema validation logic (quiz schemas, tracking entry schemas)
- Trigger correlation utility functions
- Server Action logic (with mocked DB)
- shadcn/ui component rendering via `@testing-library/react`

```bash
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event jsdom
```

---

### End-to-End: Playwright

**Recommendation:** Playwright. Not Cypress. Not Selenium.

**Why Playwright over Cypress:**
- Tests on real browser engines (Chromium, Firefox, WebKit) — critical for PWA install behavior testing
- Mobile viewport emulation built-in — test the mobile-first PWA experience
- Device emulation + touch events — test camera capture flow on mobile
- Next.js official docs list Playwright as a recommended E2E option (confirmed via nextjs.org/docs/llms.txt)
- Parallel test execution across browsers

**Key E2E test scenarios for Glowify:**
- Quiz completion → routine display flow
- Symptom entry → graph update
- Photo capture → vault display
- PWA install prompt trigger
- Offline mode: entry created → synced when back online

```bash
npm install -D @playwright/test
npx playwright install
```

---

## What NOT to Use (and Why)

| Technology | Category | Why Not |
|---|---|---|
| Create React App | Framework | Dead. Unmaintained since 2023. |
| Vite SPA (React) | Framework | No SSR/Server Actions — requires separate backend server. More infra for equivalent result. |
| Remix | Framework | Good alternative, but smaller ecosystem. Next.js 16's Server Actions close the gap; Remix's main advantage (progressive enhancement) is less relevant for a PWA with auth. |
| Vercel Postgres | Database | SUNSET December 2024. Migrated to Neon. Do not use. |
| Supabase | Backend-as-a-service | Tempting as an all-in-one, but creates tight vendor coupling. Swapping DB, auth, or storage independently becomes hard. Also: Supabase auth stores data in Supabase, not your DB — complicates GDPR deletion. |
| PlanetScale | Database | Deprecated free tier (May 2024). MySQL dialect limits SQL expressiveness for complex correlation queries. |
| Prisma | ORM | Connection pooler required for serverless deployment (Prisma Accelerate, extra cost + complexity). Much larger bundle than Drizzle. |
| NextAuth v4 | Auth | Superseded by Auth.js v5. Do not start a new project on v4. |
| Clerk | Auth | Per-MAU pricing becomes significant as retention grows. Data stored on Clerk servers — complicates data deletion requirements. |
| next-pwa | PWA | Unmaintained, incompatible with Next.js App Router. |
| Redux Toolkit | State | Significant boilerplate for the problem size. Zustand + TanStack Query covers all state needs with less complexity. |
| Chakra UI / MUI | Components | Runtime style injection (v2/v5) adds JS overhead. shadcn/ui's static Tailwind approach is faster and more customizable. |
| Google Analytics 4 | Analytics | Requires cookie consent for EU users; session-based model is poor fit for PWA engagement tracking. |
| Raw OpenAI fetch calls | AI | Creates provider lock-in. Vercel AI SDK provides abstraction for free. |
| TensorFlow.js | AI | Unnecessary complexity — cloud API inference via GPT-4o is more capable and requires no model training infrastructure. |
| SQLite | Database | Cannot handle concurrent writes from Vercel Functions (multiple function instances = connection contention). PostgreSQL is the correct choice for serverless environments. |

---

## Confidence Summary

| Area | Confidence | Basis | Gaps / Verify Before Use |
|---|---|---|---|
| Next.js 16.2, App Router, Server Actions | HIGH | Official nextjs.org/blog confirmed version, features | None |
| Tailwind CSS v4.0 | HIGH | Official tailwindcss.com/blog confirmed release date, features | None |
| Vercel Postgres sunset → Neon | HIGH | Official vercel.com/docs/postgres confirmed | None |
| Vercel Blob (AES-256, private mode) | HIGH | Official vercel.com/docs/vercel-blob/security confirmed | Client-side Web Crypto layer is a pattern recommendation, not Vercel-specific |
| Neon as PostgreSQL host | HIGH | Confirmed as official Vercel Marketplace replacement for Vercel Postgres | Verify current pricing tier limits |
| shadcn/ui + Recharts charts | MEDIUM | Ecosystem knowledge; chart components confirmed to exist at ui.shadcn.com | Confirm chart component API matches Recharts v2 expectations |
| Zustand + TanStack Query v5 | MEDIUM | Strong ecosystem consensus; no direct version verification this session | Verify current versions on npm |
| Drizzle ORM | MEDIUM | Ecosystem trends 2024-2025; Neon integration well-documented | Verify current version; confirm serverless connection handling still superior to Prisma |
| Better Auth | MEDIUM | Training data (emerged 2024); not verified via official docs this session | VERIFY stability and current version at better-auth.com before adopting — this is a newer library |
| Vercel AI SDK + GPT-4o | MEDIUM | Vercel AI SDK confirmed as Vercel product; specific version not verified | Check sdk.vercel.ai for current version and image analysis capabilities |
| Serwist (@serwist/next) | MEDIUM | next-pwa deprecation well-known; Serwist as successor confirmed in training data | Verify Next.js 16 compatibility at serwist.pages.dev |
| PostHog | MEDIUM | Well-established analytics tool; pricing tier based on training data | Verify current free tier limits at posthog.com/pricing |
| Vitest + Playwright | MEDIUM | Both confirmed in Next.js official docs sitemap as recommended options | Verify current versions on npm |
| React Hook Form + Zod | MEDIUM | Industry standard pairing; widely documented | Verify current versions on npm |

---

## Installation Reference

```bash
# Create project
npx create-next-app@latest glowify --typescript --tailwind --app

# UI
npm install tailwindcss @tailwindcss/postcss
npx shadcn@latest init

# State
npm install zustand @tanstack/react-query @tanstack/react-query-devtools

# Forms + Validation
npm install react-hook-form zod @hookform/resolvers

# Database
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit

# Auth
npm install better-auth

# Storage
npm install @vercel/blob

# AI
npm install ai @ai-sdk/openai

# Analytics
npm install posthog-js posthog-node

# PWA
npm install @serwist/next serwist

# Testing
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event jsdom
npm install -D @playwright/test
npx playwright install
```

---

## Sources

| Claim | Source | Confidence |
|---|---|---|
| Next.js 16.2 current version, features | https://nextjs.org/blog (WebFetch verified) | HIGH |
| Tailwind CSS v4.0 released Jan 22 2025, CSS-first | https://tailwindcss.com/blog/tailwindcss-v4 (WebFetch verified) | HIGH |
| Vercel Postgres sunset Dec 2024, replaced by Neon | https://vercel.com/docs/postgres (WebFetch verified) | HIGH |
| Vercel Blob AES-256 at rest, private storage mode | https://vercel.com/docs/vercel-blob/security (WebFetch verified) | HIGH |
| Vercel Blob backed by AWS S3, 11 nines durability | https://vercel.com/docs/vercel-blob (WebFetch verified) | HIGH |
| Vercel TLS 1.2/1.3, forward secrecy ciphers | https://vercel.com/docs/cdn-security/encryption (WebFetch verified) | HIGH |
| Next.js officially recommends Vitest and Playwright | https://nextjs.org/docs/llms.txt (WebFetch verified) | HIGH |
| All other library recommendations | Training data, ecosystem consensus | MEDIUM |
