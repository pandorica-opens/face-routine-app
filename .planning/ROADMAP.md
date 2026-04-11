# Roadmap: Glowify

**Milestone:** v1.0 MVP
**Goal:** Deliver a privacy-first PWA where skin condition sufferers complete a quiz, receive a personalized routine, log symptoms and triggers daily, and see graphed evidence of progress — with an optional AI personalization layer and encrypted photo vault.
**Phases:** 9
**Granularity:** Fine

---

## Stack Decisions

These decisions are locked for v1.0. They inform every phase's implementation constraints.

| Layer | Choice | Key Constraint |
|-------|--------|----------------|
| Framework | Next.js 16.2, App Router, Server Actions | Server Components keep AI keys/DB queries server-side; Turbopack is default bundler |
| Styling | Tailwind CSS v4.0 (CSS-first config) | No tailwind.config.js; container queries built-in for mobile-first PWA |
| Components | shadcn/ui (Radix + Tailwind) | Copy-paste model; chart components built on Recharts — no separate charting library |
| State | Zustand (client ephemeral) + TanStack Query v5 (server state) | Offline-first writes go to IndexedDB first, not server state |
| Database | Neon (serverless PostgreSQL) + Drizzle ORM | Vercel Postgres sunset Dec 2024; Drizzle runs in Edge Runtime without connection pooler |
| Auth | Better Auth (self-hosted, Drizzle adapter) | Sessions stored in YOUR Neon DB — required for GDPR cascade deletion |
| Storage | Vercel Blob (private mode, AES-256 at rest) | Photos served only through Vercel Functions; client-side EXIF strip before upload |
| AI | Vercel AI SDK + structured output (nightly batch, not real-time) | Photos NEVER sent to LLM; input is numeric logs only |
| Analytics | PostHog (cookieless mode) | No cookie consent banner needed for EU users |
| PWA | Serwist (@serwist/next) | next-pwa is unmaintained and incompatible with App Router |
| Offline | IndexedDB via Dexie.js + manual sync queue flush | SyncManager (Background Sync API) NOT used — poor iOS Safari support |
| Forms | React Hook Form + Zod (shared frontend/backend schemas) | Single Zod schema validates both client form and Server Action input |
| Testing | Vitest (unit/integration) + Playwright (E2E) | Both confirmed in official Next.js docs |

---

## Phases

- [ ] **Phase 1: Foundation** - Auth, PWA shell, database schema, GDPR consent architecture, offline scaffolding
- [ ] **Phase 2: Quiz & Onboarding** - Skin quiz, profile construction, rule-based routine generation, routine display
- [ ] **Phase 3: Routine & Product Catalog** - Routine management, product catalog, affiliate link scaffolding, product adoption tracking
- [ ] **Phase 4: Symptom & Trigger Logging** - Daily log flow (<60s), symptom severity input, lifestyle/trigger inputs, offline sync, push notifications
- [ ] **Phase 5: Progress Graphs** - Symptom severity graphs, rolling average, calendar heatmap, weekly summary, offline graph rendering
- [ ] **Phase 6: Trigger Correlation** - Lifestyle trigger analysis, product-symptom correlation, pattern insights display
- [ ] **Phase 7: Photo Vault** - Encrypted photo capture, EXIF strip, Vercel Blob private storage, before/after comparison, offline capture
- [ ] **Phase 8: AI Personalization** - Explicit opt-in consent, nightly batch job, LLM-backed routine delta, user approval flow
- [ ] **Phase 9: Affiliate & Analytics** - Affiliate click/conversion tracking, affiliate link health checks, admin analytics dashboard, GDPR data export and deletion

---

## Phase Details

### Phase 1: Foundation
**Goal**: Stand up the authenticated, PWA-installable application shell with GDPR-compliant consent architecture and the complete database schema — everything every subsequent phase depends on.
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-09, AUTH-10, REC-10, REC-11, PRIV-01, PRIV-02, PRIV-05, PRIV-06, PRIV-07
**Success Criteria** (what must be TRUE):
  1. User can sign up with email/password, sign in with Google, sign in with Apple, and reset their password via email link — all sessions persist across device restarts
  2. During account creation, the user sees the wellness disclaimer ("Glowify is a wellness tool, not a medical service") and must explicitly acknowledge it before proceeding
  3. AI personalization consent is presented as a separate, granular opt-in screen — not bundled into account creation terms — and the user can skip it and return later
  4. The app installs as a PWA on iOS and Android home screens with a valid manifest, correct icons, and a working service worker that caches the app shell
  5. The app loads and displays cached content (routine, last log) when the device is offline
  6. Every screen that will display a recommendation or correlation result has a wellness disclaimer visible in the UI (not buried in settings)
  7. PostHog is initialized in cookieless mode — no cookie consent banner appears for EU users
**Plans**: 10 plans

Plans:
- [x] 01-01: Next.js 16.2 project scaffolding — create-next-app with TypeScript, Tailwind v4, App Router; configure Turbopack; set up Neon + Drizzle; define full DB schema (User, Profile, Routine, RoutineStep, SymptomLog, TriggerLog, PhotoEntry, AffiliateEvent, ConsentRecord)
- [x] 01-02: Better Auth setup — email/password, Google OAuth, Apple OAuth, password reset; Drizzle adapter; session persistence configuration; account detail endpoint (AUTH-01–06)
- [x] 01-03: GDPR consent architecture — ConsentRecord table (consent_type, granted_at, withdrawn_at); wellness disclaimer component (reusable, renders on every recommendation/correlation screen); AI consent screen (separate from signup); PRIV-01, PRIV-02, PRIV-05, PRIV-06, PRIV-07
- [x] 01-04: PWA shell — Serwist configuration; web app manifest (standalone, icons 192/512 maskable); app shell precaching; install prompt handling; verify installable on iOS Safari and Android Chrome
- [x] 01-05: Offline data layer — Dexie.js IndexedDB schema (mirrors server schema: logs, routine, quiz answers, pending_sync outbox); persistent storage request; sync queue flush pattern (online/offline event listeners + visibilitychange)
- [x] 01-06: UI shell — navigation layout, bottom tab bar (mobile-first), loading states, error boundaries, wellness disclaimer component wired to all recommendation surfaces; shadcn/ui init
- [x] 01-07: PostHog integration — initialize in cookieless mode; confirm no cookie banner required; wire up posthog.capture() infrastructure; ANA-01 quiz event stubs for Phase 2
- [x] 01-08: Offline routine cache — service worker Network-First strategy for routine API route with IndexedDB fallback; verify routine renders offline (REC-10); confirm recommendation copy linting rule: no "treats/cures/diagnoses/clinically proven" (REC-11)
- [x] 01-09: UAT gap closure — middleware auth redirect (session cookie check), delete stale app/page.tsx scaffold, add .claude to clinical lint skip patterns (AUTH-09, REC-11)
- [x] 01-10: Apple OAuth gap closure — add Apple socialProvider to Better Auth, Apple sign-in buttons on sign-up and sign-in pages, Apple OAuth env vars in .env.example (AUTH-03)
**UI hint**: yes

---

### Phase 2: Quiz & Onboarding
**Goal**: Users complete an 8-question skin quiz in under 3 minutes and immediately see a personalized AM/PM routine generated by the rule-based engine.
**Depends on**: Phase 1
**Requirements**: QUIZ-01, QUIZ-02, QUIZ-03, QUIZ-04, QUIZ-05, QUIZ-06, QUIZ-07, QUIZ-08, QUIZ-09, REC-01, REC-02, REC-07, REC-08
**Success Criteria** (what must be TRUE):
  1. User can complete the full quiz in under 3 minutes (8 questions maximum), with a visible step indicator ("Step 3 of 7") throughout
  2. User can select their skin conditions (acne, rosacea, eczema, combination, other), skin type, lifestyle baselines, and list existing products — and skip any non-essential question with a single tap
  3. Midway through the quiz, the user sees a preview of the routine format that motivates completion
  4. Immediately after finishing the quiz, the user sees a personalized AM routine and PM routine — each step displaying product category, specific product type, and usage instructions
  5. Routine recommendations are framed as "Starting point based on your quiz answers" (not as AI/personalized), use no clinical language, and are generated by the rule-based engine (not ML)
  6. Quiz answers are saved to the server and IndexedDB so the quiz is never repeated after account creation
  7. Analytics capture quiz_started, quiz_step_completed (per question), and quiz_completed events
**Plans**: 7 plans

Plans:
- [ ] 02-01: Quiz data model and Zod schemas — Profile schema (skin_type, conditions[], lifestyle_factors, existing_products[]); quiz_version field; Drizzle migration; IndexedDB quiz answer store
- [ ] 02-02: Quiz UI — multi-step form with React Hook Form; step progress indicator; skin condition multi-select (QUIZ-03); skin type single-select (QUIZ-04); lifestyle baselines (QUIZ-05); product list (QUIZ-06); skip affordance (QUIZ-07)
- [ ] 02-03: Quiz midpoint routine preview — teaser component shown at step 4/8 previewing the routine card format (QUIZ-08); motivational framing copy
- [ ] 02-04: Rule-based recommendation engine (server) — map skin_type + conditions[] → routine template (AM/PM step arrays); product category → product type lookup table; returns typed RoutineStep[] array; no ML (REC-07); all copy passes clinical language lint (REC-08, REC-11)
- [ ] 02-05: POST /api/routine/generate Server Action — receive Profile object; call rule engine; persist Routine + RoutineSteps to Neon; sync to IndexedDB; return routine to client
- [ ] 02-06: Routine display UI — AM/PM tab view; RoutineStep card (category, product type, instructions, "Starting point" framing badge); offline-cached rendering (REC-01, REC-02, REC-10)
- [ ] 02-07: Quiz answer persistence — save quiz answers to Profile table on completion; confirm quiz_completed write to IndexedDB; verify quiz not re-prompted on next login (QUIZ-09); wire ANA-01 quiz funnel events
**UI hint**: yes

---

### Phase 3: Routine & Product Catalog
**Goal**: Users can fully manage their routine (add, edit, pause, remove steps), and the system tracks product adoption dates for future correlation — including the affiliate link scaffolding needed before Phase 9.
**Depends on**: Phase 2
**Requirements**: REC-03, REC-04, REC-05, REC-06, REC-09, AFF-01, AFF-02, AFF-03, AFF-04
**Success Criteria** (what must be TRUE):
  1. User can edit any routine step, add a new step, remove a step (logging the removal date), and pause a step (logging the pause date) — all changes persist immediately and sync offline
  2. Routine steps with affiliate links display a visible "Affiliate link — we may earn a commission" label adjacent to the link, above the fold on the card
  3. A product recommendation appears in the routine even when no affiliate URL exists for it — good fits are never suppressed
  4. Recommendation ranking is determined solely by profile match; the affiliate URL layer is applied after ranking without reordering results
  5. Each routine step's affiliate URL is stored in the database with an expiry date and fallback URL
  6. Product adoption events (introduced, continued, paused, removed) are recorded with timestamps for correlation use in Phase 6
**Plans**: 6 plans

Plans:
- [ ] 03-01: Routine step management Server Actions — editStep, addStep, removeStep (log removal date), pauseStep (log pause date); Drizzle mutations; sync to IndexedDB (REC-03, REC-04, REC-05, REC-06)
- [ ] 03-02: Routine edit UI — inline edit affordance on step card; "Add step" flow; pause/remove with date-logged confirmation dialog; optimistic updates via TanStack Query
- [ ] 03-03: Product adoption event schema — ProductAdoptionEvent table (step_id, event_type: introduced|continued|paused|removed, occurred_at); Drizzle migration; write events on step state changes
- [ ] 03-04: Affiliate URL model — AffiliateURL table (routine_step_id, url, expires_at, fallback_url); Drizzle migration; monetization layer that selects affiliate URL for matched steps post-ranking (AFF-01, AFF-03, AFF-04)
- [ ] 03-05: Affiliate disclosure UI — "Affiliate link" label component; rendered adjacent to link, above fold on step card; visible only when affiliate_url is present (REC-09, AFF-02); recommendation copy audit for clinical language
- [ ] 03-06: Affiliate audit log — AuditLog table (step_id, profile_attributes_matched jsonb, selected_at); write on each routine generation to enable bias review (AFF-07 partial scaffold — full tracking in Phase 9)
**UI hint**: yes

---

### Phase 4: Symptom & Trigger Logging
**Goal**: Users can complete a daily log entry — symptom severity score plus lifestyle and product triggers — in under 60 seconds on mobile, with full offline support and gentle push notification reminders.
**Depends on**: Phase 3
**Requirements**: LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, LOG-06, LOG-07, LOG-08, LOG-09, LOG-10, LOG-11, LOG-12, LOG-13, LOG-14, ANA-08
**Success Criteria** (what must be TRUE):
  1. User can log a symptom severity score (1–10) for each tracked condition, add multiple symptoms per session (each with separate scores), optionally specify a body region, and add a free-text note — and the entire flow completes in under 60 seconds on a mobile screen
  2. User can log lifestyle triggers (sleep hours, stress 1–10, diet notes, environment notes) and product trigger events (introduced/continued/paused/removed) in the same session
  3. Log entries created while offline are written to IndexedDB with a client-generated UUID, and sync automatically to the server when connectivity is restored — with no duplicate entries on reconnect
  4. User can set a logging reminder cadence (daily, every 2 days, weekly) and receives at most one push notification per chosen window; notification copy reads "Quick check — how's your skin today?" — not a guilt prompt
  5. User can view, edit, or delete any individual past log entry
  6. Push notification opt-out rate is tracked as a health metric; the system monitors for exceeding 20% opt-out in month 1
**Plans**: 9 plans

Plans:
- [ ] 04-01: SymptomLog + TriggerLog Drizzle schema and indexes — (user_id, logged_at) composite index for range scans; client UUID generation (crypto.randomUUID()); pending_sync outbox table in IndexedDB
- [ ] 04-02: Daily log UI — symptom severity slider/input (1–10); multi-symptom per session; body region selector (optional); free-text note field; target: entire flow completable in <60s on 375px viewport (LOG-01, LOG-02, LOG-03, LOG-04, LOG-07)
- [ ] 04-03: Lifestyle and product trigger inputs — sleep hours, stress 1–10, diet notes, environment notes (LOG-05); product trigger event selector linking to current routine steps with introduced/continued/paused/removed status (LOG-06)
- [ ] 04-04: Offline log sync — IndexedDB write on submit; pending_sync outbox pattern; flushSyncQueue() on window online event and visibilitychange; POST /api/logs Server Action; idempotent upsert on UUID (LOG-08, LOG-09)
- [ ] 04-05: Log entry history — paginated list of past entries; tap to expand; edit and delete affordances; Server Action for update and cascade delete (LOG-13)
- [ ] 04-06: Push notification infrastructure — service worker push registration; user cadence preference (daily/every 2 days/weekly) stored in DB; notification scheduling (at most one per window); copy: "Quick check — how's your skin today?" (LOG-10, LOG-11, LOG-12)
- [ ] 04-07: Notification opt-out tracking — capture push_notification_opted_out event in PostHog; ANA-08 health metric; alert threshold comment in code for 20% opt-out review
- [ ] 04-08: Log analytics — LOG-14: PostHog events for log_submitted, log_skipped per user cohort; log cadence drop-off funnel; notification opt-out rate dashboard event
**UI hint**: yes

---

### Phase 5: Progress Graphs
**Goal**: Users can see graphed evidence that their skin is improving — symptom severity trends, rolling averages, before/after comparisons, and a weekly summary — all viewable offline.
**Depends on**: Phase 4
**Requirements**: PROG-01, PROG-02, PROG-03, PROG-04, PROG-05, PROG-06, PROG-07, PROG-08
**Success Criteria** (what must be TRUE):
  1. User sees a line graph of symptom severity over time for each tracked condition, with a 7-day rolling average overlay, switchable between 2-week / 30-day / 90-day / all-time ranges
  2. User sees a "baseline vs. now" card showing their week-1 average severity versus this week's average for each condition
  3. When the user has fewer than 14 days of data, the graph empty state shows "Log for X more days to see your first trend" — not a blank chart
  4. User receives a weekly in-app summary notification: "This week your [condition] score averaged X, down from Y when you started"
  5. User can view a calendar heatmap showing logged vs. skipped days
  6. Graphs and the calendar heatmap render from locally cached IndexedDB data when the device is offline
**Plans**: 6 plans

Plans:
- [ ] 05-01: Graph data queries — Server Action to fetch SymptomLog time series per condition per user; 7-day rolling average calculation (server-side SQL window function or client-side); range filter (14d / 30d / 90d / all); cache result to IndexedDB for offline rendering (PROG-01, PROG-02, PROG-03, PROG-08)
- [ ] 05-02: Symptom severity graph UI — shadcn/ui Line chart (Recharts); one chart per tracked condition; rolling average line overlay; range switcher; touch-friendly tap targets for data points; empty state component (PROG-05)
- [ ] 05-03: Baseline vs. now card — calculate week-1 average and current-week average per condition; delta display with directional indicator; "Starting point: X → Now: Y" framing (PROG-04)
- [ ] 05-04: Calendar heatmap — month grid view; logged days highlighted; skipped days styled differently; tap day to see that day's log summary (PROG-07)
- [ ] 05-05: Weekly in-app summary — server-side cron or Vercel cron job runs weekly per user; computes weekly average vs. baseline; creates an in-app notification record; displays in notification tray on next app open (PROG-06)
- [ ] 05-06: Graph analytics — PostHog graph_viewed event with condition and range parameters; time_on_graph tracking as proxy for progress engagement (ANA-04)
**UI hint**: yes

---

### Phase 6: Trigger Correlation
**Goal**: Users see data-backed pattern insights showing which lifestyle triggers and which specific products correlate with their flare-ups — the core differentiator of Glowify.
**Depends on**: Phase 5
**Requirements**: (No dedicated REQ-IDs — this phase delivers the core differentiator described in PROJECT.md as the "product correlation" capability. Trigger correlation is the analytical layer over LOG and PROG data. See coverage note below.)
**Success Criteria** (what must be TRUE):
  1. User sees a correlation card per identified pattern — e.g., "Your redness scores trend 35% higher in the 2 days after high-stress events" — with the lag window and direction explicitly stated
  2. User sees product-symptom correlation results — e.g., "Your breakout scores are 40% higher in the 3 days after using [Product X]" — identifying which routine products correlate with worsening
  3. Correlation insights include a data confidence indicator showing the observation count ("Based on 18 log entries — more data will improve accuracy")
  4. A wellness disclaimer is visible on every correlation result screen
  5. The correlation engine runs as a server-side batch job (not in the UI request path); results are pre-computed and stored for fast display
  6. Correlation results are used as structured input context for the AI layer in Phase 8
**Plans**: 6 plans

Plans:
- [ ] 06-01: Correlation engine (server) — Pearson correlation between TriggerLog values and SymptomLog severity; rolling 7-day and 30-day windows; lag detection (D+1, D+2 from trigger to severity); GROUP BY aggregation query (no streaming join required); store results in CorrelationResult table
- [ ] 06-02: CorrelationResult schema — Drizzle table (user_id, trigger_type, trigger_value, condition, correlation_coefficient, lag_days, observation_count, computed_at); index on (user_id, computed_at) for fast reads
- [ ] 06-03: Correlation batch job — Vercel cron job (nightly or every 48h); pulls last 90 days of SymptomLog + TriggerLog per user; runs correlation engine; upserts CorrelationResult records; only runs for users with 14+ log entries
- [ ] 06-04: Product-symptom correlation — specialized query joining ProductAdoptionEvent (introduced/removed dates) with SymptomLog severity in the days following; identifies products with significant positive or negative correlation
- [ ] 06-05: Correlation insights UI — CorrelationCard component (trigger/product name, correlation direction, percentage delta, lag window, observation count, confidence note); wellness disclaimer on all cards; max 3 cards displayed to avoid action on weak signals
- [ ] 06-06: Correlation data handoff — serialize top CorrelationResult records into structured JSON for AI layer consumption in Phase 8; confirm schema compatibility with LLM prompt structure
**UI hint**: yes

---

### Phase 7: Photo Vault
**Goal**: Users can capture encrypted skin photos, build a before/after timeline, link photos to log entries, and capture offline — with EXIF stripping, client-side compression, and Vercel Blob private storage.
**Depends on**: Phase 4
**Requirements**: PHOTO-01, PHOTO-02, PHOTO-03, PHOTO-04, PHOTO-05, PHOTO-06, PHOTO-07, PHOTO-08, PHOTO-09, PHOTO-10, PHOTO-11, PHOTO-12, PHOTO-13, AUTH-11
**Success Criteria** (what must be TRUE):
  1. User can capture a selfie using the device camera within the app (getUserMedia facingMode: user), with a fallback to file input for iOS Safari — EXIF metadata including GPS is stripped client-side before any data leaves the device
  2. Photos are compressed client-side to under 300KB (targeting 800–1200px, 75% JPEG quality) before upload, and stored in Vercel Blob private storage (AES-256 at rest)
  3. On first photo upload, the user is shown a key recovery flow and must explicitly acknowledge it before the upload proceeds
  4. User can view their photo vault as a chronological gallery and view any two photos in a side-by-side before/after comparison
  5. User can delete any photo with immediate removal from both local cache and Vercel Blob storage
  6. Photos captured offline are stored in OPFS locally and upload automatically when connectivity returns; the app warns the user when local storage exceeds 80% of quota
  7. User can link a photo to the same-day symptom log entry; all other features (logging, graphs, correlation) work without any photos uploaded
  8. User can withdraw AI personalization consent at any time from account settings without deleting their account
**Plans**: 9 plans

Plans:
- [ ] 07-01: Camera capture flow — getUserMedia({ video: { facingMode: 'user' } }); canvas.drawImage → Blob → ArrayBuffer; fallback to `<input type="file" accept="image/*" capture="user">` for iOS Safari (PHOTO-01, PHOTO-02)
- [ ] 07-02: Client-side EXIF strip + compression — piexifjs or manual EXIF removal before any processing; canvas resize to 800–1200px; JPEG quality 75%; output under 300KB; verify GPS coordinates absent in output (PHOTO-03, PHOTO-04)
- [ ] 07-03: Server-side encryption upload — upload compressed ArrayBuffer to Vercel Blob in private mode (AES-256 at rest); write PhotoEntry record to Neon; storage_ref stored; encrypted: true flag (PHOTO-05)
- [ ] 07-04: Key recovery flow — one-time acknowledgment modal on first upload: "Save this recovery code — without it, your photos cannot be restored if you lose account access"; user must tap confirm to proceed; recovery code generated and displayed once (PHOTO-06)
- [ ] 07-05: OPFS offline photo cache — write compressed photo to OPFS on capture; queue upload to Vercel Blob in pending_sync outbox; flush on connectivity return; storage quota check before each OPFS write (navigator.storage.estimate() > 80% → warn user) (PHOTO-10, PHOTO-11)
- [ ] 07-06: Photo vault gallery UI — chronological grid of thumbnails; tap to full screen; metadata overlay (date captured, linked log entry if any) (PHOTO-07)
- [ ] 07-07: Before/after comparison UI — two-photo picker from vault; side-by-side split view; swipe to compare gesture on mobile (PHOTO-08); single photo delete with Vercel Blob removal + IndexedDB cache clear + Neon record deletion (PHOTO-09)
- [ ] 07-08: Photo-log linking + AI consent withdrawal — link a photo to same-day SymptomLog entry (PHOTO-12); confirm all features work without any photos (PHOTO-13); AI consent withdrawal UI in account settings: toggle off stops future batch jobs, does not delete log data (AUTH-11)
**UI hint**: yes

---

### Phase 8: AI Personalization
**Goal**: Opted-in users with 4+ weeks of log data receive LLM-backed routine update suggestions — derived from their correlation data, framed in plain language with rationale, and requiring explicit user approval before any change is applied.
**Depends on**: Phase 6 (correlation output), Phase 7 (consent withdrawal UI)
**Requirements**: AI-01, AI-02, AI-03, AI-04, AI-05, AI-06, AI-07, AI-08, AI-09, AI-10, AI-11, AI-12, PRIV-08
**Success Criteria** (what must be TRUE):
  1. User can opt in to AI personalization via a dedicated consent screen that accurately describes what the AI does — AI does not activate until the user has at least 4 weeks of logged data
  2. User sees an "AI learning progress" indicator showing weeks of data accumulated toward the first AI recommendation (e.g., "3 of 4 weeks of data collected")
  3. A nightly batch job (Vercel cron) pulls opted-in users' symptom + trigger logs and correlation results, constructs a structured prompt, calls the LLM API via Vercel AI SDK, and produces a typed `{ changes: RoutineStepDelta[], rationale: string, confidence: 0–1 }` JSON delta — validated server-side before anything is persisted
  4. User receives a push notification when an AI routine update is ready; they see each suggested change with its plain-language rationale and confidence level before approving or rejecting — no change is ever applied silently
  5. Every AI recommendation displays its data observation count and confidence level ("Based on 34 log entries — moderate confidence") and uses "your data suggests a pattern" framing — never diagnostic language
  6. User can turn AI personalization off at any time; toggling off stops future batch jobs for that user but does not delete their log data
  7. Photos are never sent to the LLM API — AI input is numeric log data and correlation results only
  8. Aggregate anonymized insights (if ever surfaced) require a separate, distinct consent from the per-user AI personalization consent
**Plans**: 9 plans

Plans:
- [ ] 08-01: AI consent screen — standalone opt-in UI (separate from account creation); accurate description of what AI does; 4-week data gate enforced both client and server; ConsentRecord write on opt-in (AI-01, PRIV-02)
- [ ] 08-02: AI learning progress indicator — query log count and date range for opted-in user; compute weeks of data; display progress bar "3 of 4 weeks" on dashboard; hide once threshold met (AI-02, AI-03)
- [ ] 08-03: Nightly batch job infrastructure — Vercel cron job; query opted-in users with 28+ days of logs; pull SymptomLog + TriggerLog + CorrelationResult for each; build anonymized prompt context (numeric only — no photos, no PII) (AI-04, AI-11)
- [ ] 08-04: LLM integration — Vercel AI SDK generateObject call; structured output schema: `{ changes: RoutineStepDelta[], rationale: string, confidence: number }`; Zod validation of response; reject malformed output; write new Routine version (source: "ai_delta") only if confidence above threshold (AI-04, AI-05)
- [ ] 08-05: Routine delta review UI — AI recommendation card showing proposed change, plain-language rationale, confidence level, observation count; approve/reject buttons; push notification triggers card display on next app open (AI-06, AI-07, AI-08)
- [ ] 08-06: AI safety rails — all AI copy passes clinical language lint (no "treats/cures/diagnoses"); "your data suggests a pattern" framing enforced; every card shows confidence + data count (AI-09, AI-12)
- [ ] 08-07: AI off-ramp — toggle AI personalization off in account settings; flag user record (consent_ai: false); batch job skips flagged users on next run; log data untouched (AI-10)
- [ ] 08-08: Aggregate consent architecture — document and implement the separate consent gate for any future aggregate/anonymized insight feature; ConsentRecord type: "aggregate_insights" distinct from "ai_personalization" (PRIV-08)
**UI hint**: yes

---

### Phase 9: Affiliate & Analytics
**Goal**: Complete the affiliate tracking pipeline, build the admin analytics dashboard, implement the weekly affiliate URL health check, and deliver GDPR-required account deletion and data export — closing all remaining data rights obligations.
**Depends on**: Phase 8
**Requirements**: AFF-05, AFF-06, AFF-07, ANA-01, ANA-02, ANA-03, ANA-04, ANA-05, ANA-06, ANA-07, ANA-08, ANA-09, AUTH-07, AUTH-08, PRIV-03, PRIV-04
**Success Criteria** (what must be TRUE):
  1. Clicking an affiliate link fires a non-blocking analytics event before the link opens in a new tab; conversion events arrive via partner webhook and are stored separately from health data with no PII in the payload
  2. A backend job runs weekly to verify affiliate URLs return valid responses; an alert is triggered when a link returns 404 or 5xx for 2+ consecutive checks
  3. The admin analytics dashboard shows: DAU/WAU, quiz funnel (start → completion → drop-off per question), log submission rate by cohort, AI opt-in and opt-out rate, and affiliate click-to-conversion rate
  4. PostHog captures all required events: quiz funnel, routine view/edit/product click, log submission rate, graph view + time-on-graph, AI opt-in/out, photo upload/vault open, affiliate click, push notification opt-out
  5. User can request full account deletion; all of the following are deleted in the same request: account record, symptom logs, trigger logs, product logs, photo blobs in Vercel Blob, AI consent records, and user-linked analytics events — with cascade confirmed before the request completes
  6. User can request a data export and receive a ZIP file (JSON for all structured data + original image files) within 30 seconds
**Plans**: 7 plans

Plans:
- [ ] 09-01: Affiliate click tracking — GET /api/track/[affiliateId] Route Handler (redirect + fire AffiliateEvent); non-blocking PostHog affiliate_link_clicked event; no PII in payload; open affiliate URL in new tab (AFF-05, ANA-07)
- [ ] 09-02: Affiliate conversion webhook — POST /api/webhooks/affiliate Route Handler; partner webhook receives conversion signal; write AffiliateEvent (type: conversion) to Neon in separate schema from health data (AFF-05)
- [ ] 09-03: Affiliate URL health check job — Vercel cron (weekly); fetch each active affiliate URL; record HTTP status; if 404 or 5xx for 2+ consecutive checks: write alert record + send admin notification (AFF-06); audit log rationale check (AFF-07)
- [ ] 09-04: PostHog event wiring audit — confirm all ANA-01 through ANA-08 events are firing: quiz_started, quiz_step_N_completed, quiz_completed, routine_viewed, routine_edited, product_link_clicked, log_submitted, graph_viewed, ai_opted_in, ai_opted_out, photo_uploaded, photo_vault_opened, push_notification_opted_out (ANA-01–08)
- [ ] 09-05: Admin analytics dashboard — server-rendered dashboard (admin-only route); PostHog query API or direct Neon aggregation for: DAU/WAU, quiz funnel, log submission rate by cohort (weekly retention), AI opt-in/out rate, affiliate click-to-conversion rate (ANA-09)
- [ ] 09-06: Full account deletion — DELETE /api/account Server Action; cascade: Neon rows (user, profile, routine, routine_steps, symptom_logs, trigger_logs, product_adoption_events, photo_entries, consent_records, affiliate_events linked to user); Vercel Blob blob deletion for all user photos; PostHog user deletion API call; atomic transaction with cascade confirmation before response (AUTH-07, PRIV-03)
- [ ] 09-07: GDPR data export — POST /api/export Server Action; query all user data tables; fetch photo blobs from Vercel Blob; package into ZIP (structured JSON files + image files); stream ZIP response; complete within 30 seconds; test with representative data volume (AUTH-08, PRIV-04)
**UI hint**: yes

---

## Progress

**Execution Order:** 1 → 2 → 3 → 4 → 5 → 6 → 7 (parallel with 5/6) → 8 → 9

Note: Phase 7 (Photo Vault) depends on Phase 4 (logging infrastructure) but not on Phase 5 or 6. It can begin after Phase 4 completes and run in parallel with Phase 5 and 6 if needed.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 0/8 | Not started | - |
| 2. Quiz & Onboarding | 0/7 | Not started | - |
| 3. Routine & Product Catalog | 0/6 | Not started | - |
| 4. Symptom & Trigger Logging | 0/8 | Not started | - |
| 5. Progress Graphs | 0/6 | Not started | - |
| 6. Trigger Correlation | 0/6 | Not started | - |
| 7. Photo Vault | 0/8 | Not started | - |
| 8. AI Personalization | 0/8 | Not started | - |
| 9. Affiliate & Analytics | 0/7 | Not started | - |
