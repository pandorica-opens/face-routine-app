# Phase 1: Foundation — Research

**Researched:** 2026-04-10
**Domain:** Next.js 16.2 PWA scaffold, Better Auth, Drizzle/Neon, Serwist, Dexie.js, PostHog, GDPR schema
**Confidence:** MEDIUM-HIGH (core libraries verified via npm registry + official docs; some config details ASSUMED from training)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Email/password + Google OAuth. Apple OAuth deferred.
- **D-02:** Password reset via email link (Better Auth built-in).
- **D-03:** Sessions persist across device restarts (Better Auth session config).
- **D-04:** Wellness disclaimer is a required acknowledgment step during signup — not a dismissible modal. User must tap "I understand" before account creation completes.
- **D-05:** AI personalization consent is a completely separate screen — never bundled. User can skip at signup and access later from account settings.
- **D-06:** ConsentRecord stores: consent_type (wellness_disclaimer | ai_personalization | aggregate_insights), granted_at, withdrawn_at, ip_hash (no PII), user_agent_hash. Append-only — withdrawals add a new row, not update existing.
- **D-07:** Wellness disclaimer copy: "Glowify is a wellness tool, not a medical service. Nothing here is medical advice or a diagnosis."
- **D-08:** Bottom tab bar with 4 tabs: Home, Log, Progress, Account. No top navigation bar. Mobile-first.
- **D-09:** shadcn/ui components throughout. Tailwind CSS v4.0 (CSS-first config — no tailwind.config.js).
- **D-10:** Loading states use shadcn/ui Skeleton. Error boundaries at route level.
- **D-11:** Full schema in single Drizzle migration in Phase 1 — all 9 tables: User, Profile, Routine, RoutineStep, SymptomLog, TriggerLog, PhotoEntry, AffiliateEvent, ConsentRecord.
- **D-12:** All tables have created_at/updated_at. All user-owned tables have user_id FK with cascade delete.
- **D-13:** Phase 1 offline = app shell cached by Serwist + last-fetched routine readable offline only. Full offline logging infra deferred to Phase 4.
- **D-14:** PWA manifest: standalone display mode, 192px + 512px maskable icons, theme color matching brand.
- **D-15:** Persistent storage requested via `navigator.storage.persist()` on app init (best-effort).
- **D-16:** PostHog initialized in cookieless mode. No cookie consent banner required.

### Claude's Discretion
- Exact color palette and brand tokens (within Tailwind v4 constraints)
- Specific shadcn/ui component variants
- Loading skeleton designs
- Error state copy
- Exact PBKDF2 iteration count for any Phase 1 key derivation (if needed)

### Deferred Ideas (OUT OF SCOPE)
- Full offline log sync (IndexedDB outbox + pending_sync queue) — Phase 4
- Push notification infrastructure — Phase 4
- Photo encryption key derivation — Phase 7
- Apple OAuth — post-MVP
- Aggregate consent UI — Phase 8
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can sign up with email and password | Better Auth emailAndPassword plugin; Drizzle adapter writes to Neon |
| AUTH-02 | User can sign in with Google OAuth | Better Auth socialProviders.google config; GOOGLE_CLIENT_ID/SECRET env vars |
| AUTH-04 | User can reset their password via email link | Better Auth built-in password reset; requires email provider config |
| AUTH-05 | User session persists across app closes/restarts | Better Auth session config: expiresIn, updateAge; cookie-based session |
| AUTH-06 | User can view account details | Account page route; Better Auth useSession() hook via client |
| AUTH-09 | Wellness disclaimer during account creation | Required acknowledgment step before account completes; ConsentRecord insert |
| AUTH-10 | Separate, granular AI personalization consent | Separate consent screen; ConsentRecord with type=ai_personalization |
| REC-10 | View routine while offline | Serwist Network-First caching for /api/routine; Dexie fallback in Phase 1 scope |
| REC-11 | No clinical language in recommendation copy | Linting rule for prohibited words; wellness disclaimer badge component |
| PRIV-01 | All symptom/trigger/photo data treated as GDPR Article 9 Special Category | ConsentRecord schema; cascade deletes; explicit consent before any data write |
| PRIV-02 | AI consent separate and granular from account creation | Separate ConsentRecord row; separate screen; withdrawable |
| PRIV-05 | Wellness disclaimer visible on every recommendation/correlation screen | WellnessBadge component built in Phase 1; used by all future phases |
| PRIV-06 | No cookie-dependent analytics; no cookie consent banner for EU | PostHog persistence: 'memory' config |
| PRIV-07 | Positioned as D2C wellness tool, no covered entity integration | Documented in ARCHITECTURE.md; HIPAA does not apply |
</phase_requirements>

---

## 1. Next.js 16.2 + Tailwind v4 Scaffold

### Scaffold Command

```bash
npx create-next-app@latest glowify --typescript --tailwind --app --src-dir --import-alias "@/*"
```

**Version:** Next.js 16.2 [VERIFIED: nextjs.org/blog confirmed March 25 2026; STACK.md]
**What `--tailwind` installs:** As of Next.js 16+ with Tailwind v4 support, `create-next-app` sets up Tailwind v4 with CSS-first config. [ASSUMED — verify that `create-next-app@latest` in April 2026 defaults to Tailwind v4 and not v3]

**If Tailwind v4 is NOT auto-installed by create-next-app:**
```bash
npm install tailwindcss @tailwindcss/postcss
```
Configure PostCSS manually:
```js
// postcss.config.mjs
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

### Tailwind v4 CSS-First Configuration (globals.css)

No `tailwind.config.js` is created. All config lives in `app/globals.css`:

```css
@import "tailwindcss";
@import "tw-animate-css";  /* replaces tailwindcss-animate as of March 2025 */

@theme inline {
  /* Brand tokens — Glowify warm earth palette */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-card: var(--card);
  --color-border: var(--border);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-destructive: var(--destructive);
  --color-secondary: var(--secondary);
  --color-wellness-badge-bg: var(--wellness-badge-bg);
  --color-wellness-badge-text: var(--wellness-badge-text);
  --color-offline-bg: var(--offline-bg);
  --color-offline-text: var(--offline-text);
}

:root {
  --background: oklch(98% 0.008 60);
  --foreground: oklch(19% 0.022 50);
  --card: oklch(93% 0.015 60);
  --popover: oklch(100% 0 0);
  --primary: oklch(57% 0.12 42);
  --primary-foreground: oklch(100% 0 0);
  --secondary: oklch(64% 0.07 155);
  --secondary-foreground: oklch(100% 0 0);
  --muted: oklch(89% 0.012 60);
  --muted-foreground: oklch(44% 0.025 55);
  --border: oklch(86% 0.018 60);
  --destructive: oklch(47% 0.14 25);
  --destructive-foreground: oklch(100% 0 0);
  /* Semantic */
  --wellness-badge-bg: #EAF2ED;
  --wellness-badge-text: #2D5C3E;
  --offline-bg: #FFF3CD;
  --offline-text: #7A5C00;
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: oklch(12% 0.015 50);
    --foreground: oklch(95% 0.008 50);
    --card: oklch(16% 0.018 50);
    --primary: oklch(63% 0.12 42);
    /* ... remaining dark overrides */
  }
}
```

**Key fact:** Tailwind v4 uses OKLCH color space natively. [VERIFIED: tailwindcss.com/blog/tailwindcss-v4]
**Key fact:** `tw-animate-css` replaces `tailwindcss-animate` for new projects as of March 19 2025. [VERIFIED: ui.shadcn.com/docs/changelog/2025-02-tailwind-v4]

### Turbopack (Next.js 16 default)

Turbopack is the stable default bundler in Next.js 16. This affects Serwist setup — see Section 4.

---

## 2. Drizzle ORM + Neon Setup

### Packages

```bash
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit
```

**Verified versions (npm registry, 2026-04-10):**
- `drizzle-orm`: 0.45.2 [VERIFIED: npm]
- `drizzle-kit`: 0.31.10 [VERIFIED: npm]
- `@neondatabase/serverless`: 1.0.2 [VERIFIED: npm]

### Database Connection (lib/db.ts)

Use `drizzle-orm/neon-http` for serverless/Edge Runtime. This is the correct driver for Vercel Functions and Next.js Route Handlers/Server Actions.

```typescript
// lib/db.ts
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export const db = drizzle(process.env.DATABASE_URL!, { schema });
```

**HTTP vs WebSockets:** Use `neon-http` for standard Server Actions and Route Handlers (single, non-interactive transactions — the common case). Use `neon-serverless` (WebSockets) only if you need interactive multi-statement transactions. For Phase 1, HTTP is correct. [VERIFIED: orm.drizzle.team/docs/connect-neon]

### drizzle.config.ts

```typescript
// drizzle.config.ts
import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

### Migration Commands

```bash
# Generate migration SQL from schema changes
npx drizzle-kit generate

# Push schema directly to DB (dev only, no migration file)
npx drizzle-kit push

# Run migrations (production)
npx drizzle-kit migrate
```

### Full 9-Table Schema (lib/schema.ts)

This is Phase 1's most critical output — all 9 tables in a single migration per D-11.

```typescript
import {
  pgTable, uuid, text, integer, boolean, timestamp,
  jsonb, decimal, index
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ── Timestamps helper ─────────────────────────────────────────────
const timestamps = {
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().$onUpdate(() => new Date()),
};

// ── 1. User (managed by Better Auth — do NOT hand-roll) ───────────
// Better Auth generates this table via its Drizzle adapter.
// Additional app columns added here after Better Auth migration.
// See Better Auth schema generation in Section 3.

// ── 2. Profile ────────────────────────────────────────────────────
export const profile = pgTable('profile', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  quizVersion: integer('quiz_version').default(1),
  skinType: text('skin_type'),           // 'oily' | 'dry' | 'combination' | 'sensitive' | 'normal'
  conditionTags: text('condition_tags').array(),
  answers: jsonb('answers'),             // full quiz response blob
  ...timestamps,
}, (t) => [index('profile_user_id_idx').on(t.userId)]);

// ── 3. Routine ────────────────────────────────────────────────────
export const routine = pgTable('routine', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  version: integer('version').default(1).notNull(),
  source: text('source').notNull(),      // 'quiz_rule' | 'ai_delta' | 'manual'
  active: boolean('active').default(true).notNull(),
  generatedAt: timestamp('generated_at').defaultNow().notNull(),
  ...timestamps,
}, (t) => [index('routine_user_id_idx').on(t.userId)]);

// ── 4. RoutineStep ────────────────────────────────────────────────
export const routineStep = pgTable('routine_step', {
  id: uuid('id').primaryKey().defaultRandom(),
  routineId: uuid('routine_id').notNull().references(() => routine.id, { onDelete: 'cascade' }),
  order: integer('order').notNull(),
  timeOfDay: text('time_of_day').notNull(), // 'am' | 'pm' | 'as_needed'
  productName: text('product_name').notNull(),
  productCategory: text('product_category').notNull(), // 'cleanser' | 'moisturizer' | 'treatment' | 'spf'
  instructions: text('instructions'),
  affiliateUrl: text('affiliate_url'),
  affiliateExpiry: timestamp('affiliate_expiry'),
  affiliateFallbackUrl: text('affiliate_fallback_url'),
  ...timestamps,
});

// ── 5. SymptomLog (time-series, high write) ───────────────────────
export const symptomLog = pgTable('symptom_log', {
  id: uuid('id').primaryKey(), // client-generated UUID for idempotent sync
  userId: uuid('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  loggedAt: timestamp('logged_at', { withTimezone: true }).notNull(),
  condition: text('condition').notNull(),  // 'acne' | 'redness' | 'rosacea' | etc.
  severity: integer('severity').notNull(), // 1-10
  bodyRegion: text('body_region'),
  notes: text('notes'),
  ...timestamps,
}, (t) => [index('symptom_log_user_time_idx').on(t.userId, t.loggedAt)]);

// ── 6. TriggerLog (time-series, high write) ───────────────────────
export const triggerLog = pgTable('trigger_log', {
  id: uuid('id').primaryKey(), // client-generated UUID
  userId: uuid('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  loggedAt: timestamp('logged_at', { withTimezone: true }).notNull(),
  triggerType: text('trigger_type').notNull(), // 'product' | 'food' | 'sleep' | 'stress' | 'environment'
  triggerValue: text('trigger_value').notNull(),
  quantity: decimal('quantity'),
  ...timestamps,
}, (t) => [index('trigger_log_user_time_idx').on(t.userId, t.loggedAt)]);

// ── 7. PhotoEntry ─────────────────────────────────────────────────
export const photoEntry = pgTable('photo_entry', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  takenAt: timestamp('taken_at', { withTimezone: true }).notNull(),
  storageRef: text('storage_ref'),       // Vercel Blob URL
  encrypted: boolean('encrypted').default(true).notNull(),
  encryptionKeyId: text('encryption_key_id'), // reference only, never the key
  conditionTags: text('condition_tags').array(),
  symptomLogId: uuid('symptom_log_id').references(() => symptomLog.id, { onDelete: 'set null' }),
  ...timestamps,
}, (t) => [index('photo_entry_user_time_idx').on(t.userId, t.takenAt)]);

// ── 8. AffiliateEvent ─────────────────────────────────────────────
export const affiliateEvent = pgTable('affiliate_event', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => user.id, { onDelete: 'set null' }), // nullable — may be anonymous
  sessionId: text('session_id'),
  routineStepId: uuid('routine_step_id').references(() => routineStep.id, { onDelete: 'set null' }),
  eventType: text('event_type').notNull(), // 'click' | 'conversion'
  occurredAt: timestamp('occurred_at', { withTimezone: true }).defaultNow().notNull(),
});

// ── 9. ConsentRecord (append-only) ───────────────────────────────
export const consentRecord = pgTable('consent_record', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  consentType: text('consent_type').notNull(), // 'wellness_disclaimer' | 'ai_personalization' | 'aggregate_insights'
  grantedAt: timestamp('granted_at', { withTimezone: true }),
  withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
  ipHash: text('ip_hash'),        // SHA-256 of IP, not the IP itself
  userAgentHash: text('user_agent_hash'), // SHA-256 of UA string
  // NO updatedAt — this table is append-only. Rows are never mutated.
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [index('consent_record_user_type_idx').on(t.userId, t.consentType)]);

// Export for Better Auth schema reference
export { user } from './auth-schema'; // Better Auth generates this
```

**Critical design notes:**
- `SymptomLog.id` and `TriggerLog.id` are client-generated UUIDs (not `defaultRandom()`). This enables idempotent sync — server does `INSERT ... ON CONFLICT DO NOTHING`. [VERIFIED: ARCHITECTURE.md, PITFALLS.md Pitfall 18]
- `ConsentRecord` has NO `updatedAt` — it is strictly append-only. Withdrawals insert a new row with `withdrawnAt` populated. [VERIFIED: D-06]
- Composite index on `(user_id, logged_at)` on all time-series tables — required for 30-day range scans. [VERIFIED: ARCHITECTURE.md, PITFALLS.md Pitfall 13]

---

## 3. Better Auth + Drizzle Adapter

### Package

```bash
npm install better-auth
```

**Verified version:** 1.6.2 [VERIFIED: npm registry 2026-04-10]
**Next.js 16 compatibility:** Confirmed — third-party starter templates exist for Next.js 16 + Better Auth + Drizzle. [CITED: github.com/jabirdev/nextjs-better-auth]

### Auth Instance (lib/auth.ts)

```typescript
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/lib/db';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // Phase 1 — simplify signup
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,     // 30 days — persists across restarts (D-03)
    updateAge: 60 * 60 * 24,           // refresh every 24h
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,                  // 5 min client-side cache
    },
  },
});
```

### Route Handler (app/api/auth/[...all]/route.ts)

```typescript
import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';

export const { GET, POST } = toNextJsHandler(auth);
```

[VERIFIED: better-auth.com/docs/installation]

### Client (lib/auth-client.ts)

```typescript
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
});

export const { signIn, signUp, signOut, useSession } = authClient;
```

### Schema Generation

Better Auth generates its own tables (user, session, account, verification). Run:

```bash
npx @better-auth/cli generate
npx @better-auth/cli migrate
```

Or use `drizzle-kit push` after adding Better Auth's generated schema to your schema file.

**Gotcha:** Better Auth and your app schema share the same DB. Import Better Auth's generated `user` table in your app schema for FK references — do NOT create a second `user` table. [ASSUMED — verify Better Auth CLI schema output before migration]

### Environment Variables Required

```
BETTER_AUTH_SECRET=<32+ char random string>
BETTER_AUTH_URL=https://yourapp.vercel.app
GOOGLE_CLIENT_ID=<from Google Cloud Console>
GOOGLE_CLIENT_SECRET=<from Google Cloud Console>
DATABASE_URL=<Neon connection string>
```

### Google OAuth Setup

In Google Cloud Console:
1. Create OAuth 2.0 credentials
2. Authorized redirect URI: `{BETTER_AUTH_URL}/api/auth/callback/google`

[ASSUMED — standard OAuth callback path; verify in Better Auth docs]

---

## 4. Serwist PWA Tooling

### Turbopack Path (Recommended for Next.js 16)

Next.js 16 uses Turbopack by default. Serwist 9 ships `@serwist/turbopack` for this.

```bash
npm install serwist
npm install -D @serwist/turbopack esbuild
```

**Verified versions:** serwist 9.5.7, @serwist/next 9.5.7 [VERIFIED: npm registry]
Note: `@serwist/turbopack` version must be checked separately — it may differ.

### next.config.ts (Turbopack path)

```typescript
// next.config.ts
import { withSerwist } from '@serwist/turbopack';

const nextConfig = {
  // your existing config
};

export default withSerwist(nextConfig);
```

[VERIFIED: serwist.pages.dev/docs/next/turbo]

### Service Worker (app/sw.ts)

```typescript
import { defaultCache } from 'serwist/next/browser';
import { installSerwist } from 'serwist';

installSerwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,        // activate immediately on update
  clientsClaim: true,       // take control of all open clients
  navigationPreload: true,
  runtimeCaching: defaultCache,
});
```

**Precache entries:** Serwist auto-injects `self.__SW_MANIFEST` with Next.js static assets.

### Route Handler for Turbopack (app/serwist/[path]/route.ts)

The `@serwist/turbopack` setup requires a route handler for serving the compiled service worker:

```typescript
import { createSerwistRoute } from '@serwist/turbopack/server';
export const { GET } = createSerwistRoute();
```

[VERIFIED: serwist.pages.dev/docs/next/turbo]

### Web App Manifest (public/manifest.json)

```json
{
  "name": "Glowify",
  "short_name": "Glowify",
  "description": "Track your skincare routine and skin progress",
  "display": "standalone",
  "start_url": "/",
  "background_color": "#FAF8F5",
  "theme_color": "#C16B47",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "orientation": "portrait"
}
```

Link in `app/layout.tsx`:
```tsx
<link rel="manifest" href="/manifest.json" />
```

### Turbopack Gotcha — Dev Mode

In development, Serwist service workers may not activate when running `next dev --turbopack`. Use `next build && next start` to test service worker behavior. [VERIFIED: github.com/serwist/serwist/issues/54 — feature request thread confirms dev limitation]

**Gitignore additions:**
```
public/sw.js
public/sw.js.map
public/swe-worker*.js
```

### Webpack Fallback (if Turbopack causes blockers)

If `@serwist/turbopack` proves unstable, fall back to `@serwist/next` with webpack:

```bash
npm install @serwist/next
```

```typescript
// next.config.ts
import withSerwistInit from '@serwist/next';

const withSerwist = withSerwistInit({
  swSrc: 'app/sw.ts',
  swDest: 'public/sw.js',
});

export default withSerwist({ /* nextConfig */ });
```

And run dev with `next dev --webpack`.

---

## 5. Dexie.js Offline Layer

### Package

```bash
npm install dexie
```

**Verified version:** 4.4.2 [VERIFIED: npm registry 2026-04-10]

### Schema (lib/offline-db.ts)

Phase 1 scope per D-13: app shell caching + last-fetched routine readable offline. Full sync outbox deferred to Phase 4.

```typescript
import Dexie, { type EntityTable } from 'dexie';

// ── Types ─────────────────────────────────────────────────────────
interface OfflineRoutine {
  id: string;        // matches server routine.id
  userId: string;
  data: unknown;     // serialized routine + steps
  fetchedAt: number; // Date.now()
}

// Phase 4 will add: pending_sync, offline_symptom_log, offline_trigger_log

// ── Database ──────────────────────────────────────────────────────
class GlowifyDB extends Dexie {
  routines!: EntityTable<OfflineRoutine, 'id'>;

  constructor() {
    super('glowify');
    this.version(1).stores({
      routines: 'id, userId, fetchedAt',
    });
  }
}

export const offlineDb = new GlowifyDB();
```

**Schema versioning rule:** Dexie schema versions are permanent and monotonically increasing. Phase 4 will add version 2 with new tables. Never modify version 1 stores — only add new version blocks. [ASSUMED — standard Dexie behavior; HIGH confidence]

### Persistent Storage Request

Call once on app initialization (not on every mount):

```typescript
// app/layout.tsx (client component section) or a useEffect in root
async function requestPersistentStorage() {
  if ('storage' in navigator && 'persist' in navigator.storage) {
    const granted = await navigator.storage.persist();
    // granted === true: browser will not evict this origin's storage
    // granted === false: browser may still evict under storage pressure
    // Either way — non-blocking, best-effort
  }
}
```

Call this after user logs in for the first time, not on anonymous page load. [VERIFIED: ARCHITECTURE.md — D-15]

### Next.js SSR Gotcha

Dexie uses `window.indexedDB` — it cannot be imported at module level in Server Components. Always import Dexie in Client Components or inside `useEffect`:

```typescript
'use client';
import { offlineDb } from '@/lib/offline-db'; // safe — client component
```

Or use dynamic import for conditional loading:
```typescript
const { offlineDb } = await import('@/lib/offline-db');
```

---

## 6. PostHog Cookieless Integration

### Packages

```bash
npm install posthog-js posthog-node
```

**Verified version:** posthog-js 1.367.0 [VERIFIED: npm registry 2026-04-10]

### Cookieless Configuration

PostHog cookieless mode uses `persistence: 'memory'`. This stores all PostHog state in memory only — resets when the tab closes, no localStorage, no cookies. EU users require no cookie consent banner. [VERIFIED: posthog.com/tutorials/cookieless-tracking; posthog.com/docs/libraries/js/persistence]

```typescript
// lib/posthog.ts
import posthog from 'posthog-js';

export function initPostHog() {
  if (typeof window === 'undefined') return;
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://app.posthog.com',
    persistence: 'memory',          // No cookies, no localStorage — PRIV-06
    autocapture: false,             // Explicit events only for health app
    capture_pageview: false,        // Manual pageview tracking
    disable_session_recording: true, // Privacy — no session replay
  });
}
```

### PostHog Provider (app/providers.tsx — Client Component)

```tsx
'use client';
import posthog from 'posthog-js';
import { PostHogProvider } from 'posthog-js/react';
import { useEffect } from 'react';
import { initPostHog } from '@/lib/posthog';

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    initPostHog();
  }, []);

  return (
    <PostHogProvider client={posthog}>
      {children}
    </PostHogProvider>
  );
}
```

Add to `app/layout.tsx`:
```tsx
import { Providers } from './providers';
// ...
<body>
  <Providers>{children}</Providers>
</body>
```

### Phase 1 Event Stubs (per D-16)

Wire these event stubs now so Phase 2 can call them immediately:

```typescript
// lib/analytics.ts
import posthog from 'posthog-js';

// Phase 1 stubs — wire now, emit in Phase 2
export const analytics = {
  quizStarted: () => posthog.capture('quiz_started'),
  quizStepCompleted: (step: number, total: number) =>
    posthog.capture('quiz_step_completed', { step, total }),
  quizCompleted: () => posthog.capture('quiz_completed'),
  // Phase 1 auth events
  signUpCompleted: () => posthog.capture('sign_up_completed'),
  signInCompleted: (method: 'email' | 'google') =>
    posthog.capture('sign_in_completed', { method }),
  wellnessDisclaimerAcknowledged: () =>
    posthog.capture('wellness_disclaimer_acknowledged'),
  aiConsentGranted: () => posthog.capture('ai_consent_granted'),
  aiConsentSkipped: () => posthog.capture('ai_consent_skipped'),
  pwaPInstallPromptShown: () => posthog.capture('pwa_install_prompt_shown'),
  pwaInstalled: () => posthog.capture('pwa_installed'),
};
```

### Environment Variables

```
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com
```

---

## 7. GDPR Schema Design

### ConsentRecord — Append-Only Table

The ConsentRecord design directly implements D-06 and PRIV-01/02. Key design decisions:

**Append-only semantics:** To record withdrawal, INSERT a new row with `withdrawn_at` populated. Never UPDATE an existing row. This gives a complete audit trail. [VERIFIED: D-06]

**No PII storage:** `ip_hash` is SHA-256 of the raw IP — never the IP itself. `user_agent_hash` is SHA-256 of the UA string. These satisfy legitimate interest for fraud detection without storing personal data. [ASSUMED — legal interpretation; have attorney confirm before EU launch]

**Cascade delete:** `user_id` FK has `onDelete: 'cascade'` — GDPR deletion wipes all consent records automatically. [VERIFIED: D-12]

### Consent Flow Architecture

```
Signup flow:
  1. User submits email + password
  2. Better Auth creates account
  3. App redirects to /onboarding/disclaimer
  4. User reads wellness disclaimer
  5. User taps "I understand"
  6. INSERT ConsentRecord { consent_type: 'wellness_disclaimer', granted_at: now, ip_hash, user_agent_hash }
  7. Redirect to /onboarding/ai-consent
  8. User sees AI personalization consent screen
  9a. User taps "Enable AI personalization"
      → INSERT ConsentRecord { consent_type: 'ai_personalization', granted_at: now, ... }
      → Redirect to app home
  9b. User taps "Skip for now"
      → No insert (absence = no consent)
      → Redirect to app home
```

**CRITICAL:** No symptom log, trigger log, or photo data may be written until `wellness_disclaimer` consent record exists for the user. Gate all data writes server-side. [VERIFIED: PRIV-01]

### Server-Side Consent Check

```typescript
// lib/consent.ts
import { db } from './db';
import { consentRecord } from './schema';
import { eq, and, isNull } from 'drizzle-orm';

export async function hasActiveConsent(
  userId: string,
  type: 'wellness_disclaimer' | 'ai_personalization' | 'aggregate_insights'
): Promise<boolean> {
  const record = await db
    .select()
    .from(consentRecord)
    .where(
      and(
        eq(consentRecord.userId, userId),
        eq(consentRecord.consentType, type),
        isNull(consentRecord.withdrawnAt) // not withdrawn
      )
    )
    .orderBy(consentRecord.createdAt)
    .limit(1);

  return record.length > 0 && record[0].grantedAt !== null;
}
```

### ip_hash / user_agent_hash Generation (Server Action)

```typescript
import { createHash } from 'crypto';

function hashValue(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
```

### Cascade Delete Map

All user-owned tables have `onDelete: 'cascade'` on `user_id`:

| Table | Cascade | Notes |
|-------|---------|-------|
| Profile | cascade | deleted with user |
| Routine | cascade | deleted with user |
| RoutineStep | cascade (via routine) | indirect cascade |
| SymptomLog | cascade | GDPR Article 9 data |
| TriggerLog | cascade | GDPR Article 9 data |
| PhotoEntry | cascade | DB row only — Vercel Blob deletion handled separately in Phase 9 |
| AffiliateEvent | set null | analytics row preserved, userId nulled |
| ConsentRecord | cascade | audit trail deleted with account |

**Phase 9 task:** When implementing account deletion, also call `del()` on Vercel Blob for all PhotoEntry.storageRef values before deleting the User row.

---

## 8. shadcn/ui + Tailwind v4 Compatibility

### Initialization

shadcn/ui CLI fully supports Tailwind v4 as of February 2025. [VERIFIED: ui.shadcn.com/docs/changelog/2025-02-tailwind-v4]

```bash
npx shadcn@latest init
```

The CLI detects Tailwind v4 and configures accordingly — no special flags needed. It will:
1. Write CSS variables to `app/globals.css` using `@theme inline`
2. Install `tw-animate-css` instead of `tailwindcss-animate`
3. Add `components.json` configuration file

### Breaking Change: tw-animate-css

New projects get `tw-animate-css` (not `tailwindcss-animate`). Import in globals.css:
```css
@import "tw-animate-css";
```

NOT the old plugin syntax:
```js
// OLD — do not use with Tailwind v4
plugins: [require("tailwindcss-animate")]
```

[VERIFIED: ui.shadcn.com/docs/changelog/2025-02-tailwind-v4]

### Component Installation

Phase 1 UI shell needs these components:

```bash
npx shadcn@latest add button input label form card skeleton separator badge toast
```

Also add for navigation:
```bash
npx shadcn@latest add tabs
```

### Known Issue: Validation Error on Init

Some users report `npx shadcn@latest init` failing to validate Tailwind CSS installation because it looks for `tailwind.config.js` which no longer exists in v4. [VERIFIED: github.com/shadcn-ui/ui/issues/6446]

**Workaround:** If init fails, run with `--force` flag or manually add `components.json`:
```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils"
  }
}
```

### forwardRef Removal (React 19)

shadcn/ui components in 2025 no longer use `forwardRef` (removed in React 19). Do not wrap shadcn components with `React.forwardRef` — it will cause type errors. [VERIFIED: ui.shadcn.com/docs/changelog/2025-02-tailwind-v4]

### WellnessBadge Component (Phase 1 output — used by all phases)

This component MUST be built in Phase 1 and used on every screen that shows recommendations or correlations (PRIV-05):

```tsx
// components/WellnessBadge.tsx
export function WellnessBadge() {
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
      style={{
        backgroundColor: 'var(--wellness-badge-bg)',
        color: 'var(--wellness-badge-text)',
      }}
    >
      <span aria-hidden>⚠</span>
      Wellness tool — not medical advice
    </div>
  );
}
```

---

## Key Risks & Gotchas

### Risk 1: Serwist Turbopack Instability (HIGH PROBABILITY)

`@serwist/turbopack` is newer than `@serwist/next`. If it proves unstable or incompatible with Next.js 16.2, fall back to webpack:

```json
// package.json scripts fallback
"dev": "next dev --webpack",
"dev:turbo": "next dev --turbopack"
```

**Mitigation:** Plan 04 (PWA shell) should explicitly test service worker registration in `next build && next start` before considering it done. Service workers never work in `next dev` — always test in production build.

### Risk 2: Better Auth Schema Conflicts

Better Auth generates its own `user` table. Your app schema also needs a `user` table reference for FKs. Do NOT define a second user table — import Better Auth's generated schema.

Run `npx @better-auth/cli generate` BEFORE writing any app schema FKs to see what Better Auth produces. [ASSUMED — verify CLI output]

### Risk 3: Drizzle + Better Auth Column Name Conventions

Better Auth uses camelCase column names by default; Drizzle convention is snake_case with explicit column names. Configure Better Auth Drizzle adapter with `usePlural: true` and verify column naming matches your schema. [ASSUMED — check Better Auth adapter docs for column mapping options]

### Risk 4: create-next-app Tailwind Version

`create-next-app@latest` may scaffold Tailwind v3 if the template hasn't been updated. Check `package.json` after scaffolding — if `tailwindcss` is `^3.x.x`, upgrade:

```bash
npm install tailwindcss@latest @tailwindcss/postcss@latest
npx @tailwindcss/upgrade@next
```

[ASSUMED — risk based on history of create-next-app template lag]

### Risk 5: Neon Connection String Format

Neon provides two connection strings: pooled (via PgBouncer) and direct. Use the **direct** connection for `drizzle-kit migrate/push` (migrations need direct access). Use the **pooled** connection for application runtime in serverless. Store both in env:

```
DATABASE_URL=<pooled Neon URL>          # used by app at runtime
DATABASE_URL_UNPOOLED=<direct Neon URL> # used by drizzle-kit for migrations
```

[ASSUMED — Neon standard pattern; verify in Neon dashboard]

### Risk 6: iOS Safari PWA Install Prompt

There is no `beforeinstallprompt` event on iOS Safari. The install prompt strategy must be manual — detect `!window.navigator.standalone` and show a custom "Add to Home Screen" instruction overlay. [VERIFIED: ARCHITECTURE.md, PITFALLS.md Pitfall 17]

### Risk 7: PostHog memory Persistence and Identity

`persistence: 'memory'` resets on every page reload. Users will get a new anonymous ID each session. For authenticated users, call `posthog.identify(userId)` after login to tie events to a user identity server-side. This is the only reliable identity signal in cookieless mode. [VERIFIED: posthog.com/docs/libraries/js/persistence]

---

## Confidence Summary

| Area | Confidence | Basis | Verify Before Coding |
|------|------------|-------|---------------------|
| Next.js 16.2 scaffold command | HIGH | Official blog + STACK.md | Check if `--tailwind` installs v4 |
| Tailwind v4 CSS-first globals.css | HIGH | Official tailwindcss.com docs | None |
| OKLCH color tokens | HIGH | Tailwind v4 official docs | None |
| Drizzle + Neon (neon-http driver) | HIGH | orm.drizzle.team verified | None |
| drizzle-orm 0.45.2 / drizzle-kit 0.31.10 | HIGH | npm registry 2026-04-10 | None |
| @neondatabase/serverless 1.0.2 | HIGH | npm registry 2026-04-10 | None |
| Better Auth 1.6.2 version | HIGH | npm registry 2026-04-10 | None |
| Better Auth route handler pattern | HIGH | better-auth.com/docs verified | None |
| Better Auth + Drizzle adapter config | MEDIUM | Official docs verified partially | Check column name convention |
| Better Auth CLI schema generation | MEDIUM | Docs + community | Run CLI before writing FKs |
| Serwist 9.5.7 version | HIGH | npm registry 2026-04-10 | None |
| Serwist Turbopack path | MEDIUM | serwist.pages.dev/docs/next/turbo | Test early — known dev limitation |
| @serwist/turbopack stability | LOW | New package, limited production evidence | Have webpack fallback ready |
| Dexie.js 4.4.2 | HIGH | npm registry 2026-04-10 | None |
| Dexie schema versioning | HIGH | Dexie docs + training | None |
| Dexie SSR import guard | HIGH | Next.js + IndexedDB well-known pattern | None |
| PostHog cookieless (memory persistence) | HIGH | posthog.com/tutorials/cookieless-tracking | None |
| posthog-js 1.367.0 | HIGH | npm registry 2026-04-10 | None |
| shadcn/ui Tailwind v4 compatibility | HIGH | ui.shadcn.com changelog verified | Check for init validation bug |
| tw-animate-css replacing tailwindcss-animate | HIGH | shadcn changelog March 2025 | None |
| ConsentRecord append-only design | HIGH | D-06 locked decision | Attorney review before EU launch |
| Cascade delete architecture | HIGH | D-12 locked decision + ARCHITECTURE.md | None |
| Neon pooled vs direct connection | MEDIUM | Neon standard pattern | Check Neon dashboard for both URLs |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `create-next-app@latest` defaults to Tailwind v4 in April 2026 | §1 Scaffold | Must manually install/upgrade Tailwind v4 after scaffolding |
| A2 | Better Auth Drizzle adapter uses camelCase columns matching Drizzle schema | §3 | Schema mismatch causes runtime errors; need explicit column mapping |
| A3 | Better Auth CLI generates schema compatible with `user.id` as UUID (not CUID) | §3 | FK column type mismatch breaks migration |
| A4 | `@serwist/turbopack` is production-stable with Next.js 16.2 | §4 | Must fall back to webpack for service worker; slower dev cycle |
| A5 | Google OAuth callback path is `{AUTH_URL}/api/auth/callback/google` | §3 | OAuth redirect fails; blocks Google sign-in |
| A6 | ip_hash / user_agent_hash approach satisfies GDPR legitimate interest without legal consent | §7 | Requires attorney confirmation before EU launch |
| A7 | Neon provides both pooled and direct connection strings in free tier | §2 | May need to use only one URL; drizzle-kit migrate may fail |

---

## Environment Availability

Step 2.6: SKIPPED (greenfield project — no external runtime services to audit pre-scaffold. Neon and Vercel are cloud services provisioned at deploy time, not local tools.)

---

## Sources

### Primary (HIGH confidence)
- `npm view [package] version` — all package versions verified 2026-04-10
- [Drizzle + Neon docs](https://orm.drizzle.team/docs/connect-neon) — connection setup, driver choice
- [Better Auth installation](https://www.better-auth.com/docs/installation) — route handler, Drizzle adapter, auth config
- [Serwist Turbopack guide](https://serwist.pages.dev/docs/next/turbo) — config, route handler pattern
- [shadcn/ui Tailwind v4 changelog](https://ui.shadcn.com/docs/changelog/2025-02-tailwind-v4) — tw-animate-css, forwardRef removal
- [shadcn/ui Tailwind v4 docs](https://ui.shadcn.com/docs/tailwind-v4) — @theme inline pattern
- [PostHog cookieless tracking](https://posthog.com/tutorials/cookieless-tracking) — memory persistence
- [PostHog JS persistence docs](https://posthog.com/docs/libraries/js/persistence) — persistence options

### Secondary (MEDIUM confidence)
- [Next.js 16 PWA + Serwist blog post](https://blog.logrocket.com/nextjs-16-pwa-offline-support/) — Turbopack dev limitation
- [Serwist issue #54](https://github.com/serwist/serwist/issues/54) — Turbopack dev mode limitation confirmed
- [shadcn/ui init validation bug](https://github.com/shadcn-ui/ui/issues/6446) — Tailwind v4 detection issue
- [Better Auth + Next.js 16 starter](https://github.com/jabirdev/nextjs-better-auth) — compatibility confirmed
- [Medium: Next.js + Drizzle + Neon + Better Auth](https://medium.com/@abgkcode/building-a-full-stack-application-with-next-js-drizzle-orm-neon-postgresql-and-better-auth-6d7541fba48a) — stack integration pattern

### From project research files
- `.planning/research/STACK.md` — library choices, rationale
- `.planning/research/ARCHITECTURE.md` — schema design, data flows, sync patterns
- `.planning/research/PITFALLS.md` — GDPR requirements, time-series schema, iOS PWA limitations
- `.planning/phases/01-foundation/01-CONTEXT.md` — all locked decisions D-01 through D-16
- `.planning/phases/01-foundation/01-UI-SPEC.md` — color palette (OKLCH values), component list

---

*Research date: 2026-04-10*
*Valid until: 2026-05-10 (stable libraries) — re-verify @serwist/turbopack stability before Phase 1 starts*
