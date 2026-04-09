# Architecture Research: Glowify

**Domain:** Health/wellness PWA with AI personalization and encrypted photo vault
**Researched:** 2026-04-09
**Overall confidence:** HIGH (core browser APIs verified via MDN; AI layer MEDIUM due to rapidly evolving provider landscape)

---

## System Components

### Component Map (Seven Bounded Modules)

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (Browser)                         │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │  Quiz Engine  │  │ Routine UI   │  │  Tracking Dashboard  │ │
│  │ (Rule/ML mix) │  │(Recs display)│  │  (charts + logger)   │ │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘ │
│         │                 │                       │             │
│         └─────────────────┼───────────────────────┘            │
│                           │                                     │
│               ┌───────────▼───────────┐                        │
│               │    Offline Data Layer  │                        │
│               │  (IndexedDB via Dexie) │                        │
│               └───────────┬───────────┘                        │
│                           │                                     │
│  ┌────────────────────────┼──────────────────────────────────┐ │
│  │              Photo Vault Module                            │ │
│  │   Camera API → SubtleCrypto (AES-GCM) → OPFS             │ │
│  └────────────────────────┬──────────────────────────────────┘ │
│                           │                                     │
│               ┌───────────▼───────────┐                        │
│               │   Service Worker       │                        │
│               │  (Cache + Sync Queue)  │                        │
│               └───────────┬───────────┘                        │
└───────────────────────────┼─────────────────────────────────────┘
                            │ HTTPS (online only)
┌───────────────────────────┼─────────────────────────────────────┐
│                       SERVER / BACKEND                          │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │  API Gateway  │  │  AI Service  │  │  Analytics + Affiliate│ │
│  │ (Auth, Routes)│  │(Orchestrator)│  │  (events, clicks)    │ │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────────┘ │
│         │                 │                                     │
│  ┌──────▼─────────────────▼────────┐                          │
│  │          Postgres (Supabase)     │                          │
│  │  users | routines | events | logs│                          │
│  └──────────────────────────────────┘                          │
│                                                                 │
│  ┌──────────────────────────────────┐                          │
│  │    Encrypted Photo Storage       │                          │
│  │  Supabase Storage (server-side   │                          │
│  │  AES-256 at rest, RLS policies)  │                          │
│  └──────────────────────────────────┘                          │
└─────────────────────────────────────────────────────────────────┘
```

### Component Definitions

| Component | Responsibility | Boundary Rule |
|-----------|---------------|---------------|
| Quiz Engine | Collects initial profile (skin type, conditions, lifestyle, products). Outputs a Profile object. | Runs entirely client-side. No network required. |
| Recommendation Engine | Maps Profile + Trigger data to routine recommendations. Rule-based core, AI-enhanced layer on top. | Server-side. Client calls an endpoint; never exposes model internals to client. |
| Offline Data Layer | Local persistence for daily log entries, routine state, quiz answers. Dexie.js over IndexedDB. | Client only. Service worker owns sync scheduling. |
| Photo Vault Module | Camera capture, client-side AES-GCM encryption, OPFS write, async upload of ciphertext. | Encryption key never leaves client. Server stores only ciphertext. |
| Service Worker | App shell caching, offline fetch intercepts, sync queue management for log entries. | Separate thread. Communicates with main thread via `postMessage`. |
| AI Service (server) | Ingests anonymized symptom/trigger/routine data. Calls LLM API (Claude or OpenAI). Returns updated recommendation deltas. | Stateless per-request. Never receives decrypted photos. |
| Analytics + Affiliate | Tracks page events, product link clicks, conversions. Separate from health data pipeline. | No PII. Click + session ID only. |

---

## Data Model (Key Entities and Relationships)

### Core Entities

```
User
  id (uuid)
  email
  created_at
  skin_types[]       -- e.g. ["oily", "sensitive"]
  conditions[]       -- e.g. ["acne", "rosacea"]
  consent_ai (bool)
  data_deletion_requested_at

Profile (from Quiz)
  user_id (FK)
  quiz_version
  answers (jsonb)    -- raw quiz responses
  skin_type
  condition_tags[]
  lifestyle_factors  -- sleep, diet, stress baseline
  created_at
  updated_at

Routine
  id (uuid)
  user_id (FK)
  version            -- increments when AI updates it
  steps[]            -- ordered list of RoutineStep
  source             -- "quiz_rule" | "ai_delta" | "manual"
  generated_at
  active (bool)

RoutineStep
  id (uuid)
  routine_id (FK)
  order
  time_of_day        -- "am" | "pm" | "as_needed"
  product_name
  product_category   -- cleanser | moisturizer | treatment | SPF
  affiliate_url
  instructions

SymptomLog             -- TIME SERIES, high write volume
  id (uuid)
  user_id (FK)
  logged_at (timestamptz)   -- PRIMARY time-series key
  condition              -- e.g. "acne" | "redness"
  severity (1-10)
  body_region            -- e.g. "cheek_left" | "forehead"
  notes

TriggerLog             -- TIME SERIES, correlates with SymptomLog
  id (uuid)
  user_id (FK)
  logged_at (timestamptz)
  trigger_type       -- "product" | "food" | "sleep" | "stress" | "environment"
  trigger_value      -- e.g. product name, food name, hours of sleep
  quantity           -- optional numeric for sleep hours, stress 1-10

PhotoEntry
  id (uuid)
  user_id (FK)
  taken_at (timestamptz)
  storage_ref        -- pointer to OPFS (local) or Supabase (remote)
  encrypted (bool)
  encryption_key_id  -- reference to derived key (never the key itself)
  thumbnail_hash     -- perceptual hash for dedup only
  condition_tags[]
  symptom_log_id (FK nullable)  -- optional link to same-day log

AffiliateEvent
  id (uuid)
  user_id (FK nullable)   -- may be anonymous
  session_id
  routine_step_id (FK)
  event_type         -- "click" | "conversion"
  occurred_at
```

### Key Relationships and Indexing Strategy

For time-series queries (the most frequent read pattern after initial load):

- `SymptomLog` and `TriggerLog` are indexed on `(user_id, logged_at)` — supports range scans for "last 30 days" views
- `TriggerLog.logged_at` aligned to daily buckets enables day-level join to `SymptomLog` for correlation
- Correlation analysis query: "For all days where trigger X was logged, what was average severity Y?" — this is a GROUP BY aggregation, not a streaming join, so batch is correct

Locally (IndexedDB), maintain a `pending_sync` store as a simple outbox table — log entries written offline are inserted here and cleared on successful server write.

---

## Data Flow

### Flow 1: Daily Log Entry (Offline-Capable)

```
User opens app (online or offline)
  → React UI → log form
  → writes to IndexedDB (Dexie): SymptomLog + TriggerLog entry
  → marks entry in pending_sync outbox
  → if online: Service Worker flush outbox to API → Postgres
  → if offline: stays in IndexedDB; sync fires when connectivity returns
```

### Flow 2: Photo Capture and Vault Storage

```
User taps "Add Photo"
  → getUserMedia({ video: { facingMode: "environment" } })
  → canvas.drawImage(videoEl, ...) → Blob → ArrayBuffer
  → SubtleCrypto.generateKey (AES-GCM 256-bit)
  → SubtleCrypto.encrypt(key, iv, photoBuffer) → ciphertext
  → OPFS write (local cache, immediate)
  → async upload of ciphertext + IV to Supabase Storage (when online)
  → PhotoEntry record written to DB (storage_ref, encrypted: true)
  → Key stored in client-only secure store (see Photo Encryption section)
```

### Flow 3: Quiz to Routine Generation

```
User completes quiz
  → Profile built client-side
  → POST /api/routine/generate { profile }
  → Recommendation Engine (server)
     → Rule engine maps conditions + skin type → base routine template
     → Returns RoutineSteps array
  → Client renders routine
  → Routine saved to Postgres and synced to IndexedDB
```

### Flow 4: AI Personalization Loop (Async, Batch)

```
Nightly job (server cron or Supabase edge function):
  → Pull last 30 days of SymptomLog + TriggerLog for consenting users
  → Run correlation heuristics (no LLM needed for pure math)
  → If significant pattern found: call LLM API with structured prompt
     → Input: anonymized symptom trajectory, current routine, detected triggers
     → Output: { recommendation_delta, rationale, confidence }
  → If delta confidence > threshold: write new Routine version (source: "ai_delta")
  → Push notification to client: "Your routine has been updated"
  → Client fetches updated routine on next open
```

Rationale for batch over real-time: LLM calls are expensive and slow. Daily logs are low-frequency data that improves meaningfully over days, not minutes. Batch is correct for this domain.

### Flow 5: Affiliate Click Tracking

```
User taps product link in routine
  → Client fires AffiliateEvent (click) via POST /api/events (non-blocking)
  → Opens affiliate URL in new tab
  → Conversion tracked via partner webhook (server-side)
  → AffiliateEvent stored in Postgres, separate schema from health data
```

---

## AI Personalization Architecture Options

### Option A: API-Based LLM (Recommended)

Use Claude claude-sonnet-4-6 or OpenAI GPT-4o as the reasoning layer. Feed structured user data as context.

**How it works:**
- Server constructs a structured prompt: symptom trend (serialized JSON), current routine, detected trigger correlations
- LLM outputs structured JSON: `{ changes: RoutineStepDelta[], rationale: string, confidence: 0-1 }`
- Use structured output / JSON mode to guarantee parseable responses
- Server validates delta before persisting

**Why this is correct for Glowify:**
- No ML infrastructure to maintain
- Dermatology knowledge is already baked into frontier models
- Personalization is reasoning over the user's own numeric data, not pattern matching across millions of users
- Context window (200K tokens for Claude) is more than sufficient for a user's log history

**Constraints:**
- API latency (~1-3s) is acceptable in batch/async; not acceptable in real-time UI
- Cost: at batch frequency (nightly, only for opted-in users), cost is negligible
- Privacy: send only anonymized, numeric data to LLM API — never photos, never identifying info

**Confidence:** MEDIUM — LLM provider pricing and model capabilities shift frequently. Verify current models at implementation time.

### Option B: Rule-Based ML (Fallback / Hybrid Core)

Correlation engine implemented server-side in Python or TypeScript:
- Pearson correlation between trigger_value and severity for each user
- Rolling 7-day and 30-day windows
- Threshold-based alerts: "High correlation between [product X] and severity spikes"

This runs without any external API, provides the logic backbone, and its output feeds Option A as structured context.

**Recommendation:** Build Option B first (rules + correlation math). Add Option A on top as the interpretation and recommendation layer. This means the system is functional without AI, and the AI enhances rather than replaces.

### Option C: Fine-Tuned Model (Avoid)

Fine-tuning a dermatology model requires labeled medical data, regulatory consideration, and ongoing maintenance. The user base is too small at launch for fine-tuning to outperform a prompted frontier model. Avoid for v1.

---

## Photo Encryption Architecture Options

### Option A: Client-Side Encryption (Recommended for Privacy-First)

**Key derivation:**
```
User password / passphrase
  → SubtleCrypto.deriveKey (PBKDF2, 600,000 iterations, SHA-256)
  → AES-GCM 256-bit key (never leaves browser)
```

**Encryption flow:**
```
Photo ArrayBuffer
  → SubtleCrypto.encrypt({ name: "AES-GCM", iv: crypto.getRandomValues(12) }, key, buffer)
  → ciphertext blob + IV stored in OPFS (local)
  → ciphertext + IV uploaded to Supabase Storage
  → Server sees only ciphertext — cannot decrypt
```

**Key storage challenge:** PBKDF2-derived keys must be re-derived on each session from the user's password. Storing the raw key in `localStorage` defeats the purpose. Options:
1. Re-derive key from password on login (best security, slight friction)
2. Store wrapped key in IndexedDB: `SubtleCrypto.wrapKey` using a session-scoped key (medium security, seamless UX)

**Verdict on Option A:** Correct for a privacy-first wellness product. Users control their data. Even a Supabase storage breach exposes only ciphertext. The trade-off is key recovery — if the user forgets their passphrase, photos are unrecoverable. Make this explicit in UX.

### Option B: Server-Side Encryption with KMS

Photos uploaded in plaintext over HTTPS; server encrypts using AES-256 before writing to storage. Key managed in AWS KMS or Supabase Vault.

**Trade-off:** Simpler to implement. Easier key recovery. But: server can decrypt. For a health/wellness app with photos of skin conditions, this is a meaningful privacy regression. Legal exposure under GDPR/CCPA is higher.

**Verdict on Option B:** Acceptable for MVP if client-side encryption is too complex at launch. Can migrate to Option A later (re-encrypt existing photos on user re-authentication).

### Recommended Hybrid Approach

- Launch with server-side encryption (Option B) behind Supabase RLS row-level policies
- Migrate to client-side encryption (Option A) in a later phase, communicated as a "privacy upgrade"
- This sequences complexity correctly: get the vault working before adding crypto complexity

---

## PWA Offline Strategy

### What Must Work Offline

| Feature | Offline Behavior |
|---------|-----------------|
| Daily symptom logging | Write to IndexedDB → sync queue → upload when online |
| View routine | Cached in IndexedDB + service worker cache |
| View symptom charts | Render from IndexedDB data |
| Photo capture | Encrypt + write to OPFS → upload when online |
| Quiz | Runs fully client-side |
| AI routine updates | Online-only; show "last updated" timestamp |

### Service Worker Caching Strategy

**App Shell (Cache First):** All static assets (JS bundles, CSS, icons, fonts) — precached at install, versioned with build hash.

**API Responses (Network First with fallback):** Routine data, user profile — try network; on failure serve last cached response.

**User-generated data (IndexedDB, not Cache API):** Logs, photo metadata — never in Cache API; always IndexedDB with Dexie.

### Sync Queue Pattern (No reliance on SyncManager)

**Important:** The Background Sync API (`SyncManager`) is NOT baseline and has poor iOS Safari support. Do not rely on it.

**Instead, use online/offline event listeners + retry on app foreground:**

```
window.addEventListener('online', flushSyncQueue)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') flushSyncQueue()
})
```

`flushSyncQueue` reads the `pending_sync` IndexedDB table, POSTs each entry, then deletes on success. Simple, portable, works on all browsers.

### Storage Quota Management

- Request persistent storage on first meaningful user action: `navigator.storage.persist()`
- Check quota before each photo write: `navigator.storage.estimate()`
- Warn user when local storage > 80% of quota
- Provide "clear local cache" option in settings (clears synced logs from IndexedDB, not unsynced)
- Chrome/Edge: ~60% of disk; Safari (PWA on home screen): ~60% of disk — generous for photo storage

---

## Suggested Build Order

Dependencies drive this order. Each phase must be complete before the next becomes unblocked.

### Phase 1: Data Layer + Auth Foundation
**Must exist before anything else.**
- Supabase project: auth, Postgres schema (User, Profile, RoutineStep)
- IndexedDB schema via Dexie (offline-first structure)
- Service Worker: app shell caching only (no sync logic yet)

**Unblocks:** Every other component depends on identity and storage.

### Phase 2: Quiz + Rule-Based Routine Generation
**Must exist before AI layer can be trained/evaluated.**
- Quiz UI (client-side, offline capable)
- Profile object construction
- Rule engine (server): conditions + skin type → routine template
- Routine display UI

**Unblocks:** Users must have routines before symptom tracking is meaningful. Quiz data becomes the AI's baseline.

### Phase 3: Symptom Tracking + Daily Logging
**Must exist before correlation engine.**
- Log entry UI (symptom + trigger form)
- IndexedDB write with sync queue
- Sync queue flush logic (online/offline events)
- Chart rendering from IndexedDB data

**Unblocks:** Without log data, there is nothing for the AI to learn from.

### Phase 4: Trigger Correlation (Rule-Based)
**Must exist before AI personalization adds value.**
- Server-side correlation job (Pearson / rolling window)
- Correlation results surfaced in dashboard UI ("Your skin reacts to X")
- Routine update recommendations flagged (not yet AI-driven)

**Unblocks:** This is the structured context the AI layer will consume. It also delivers value independently.

### Phase 5: Photo Vault
**Independent of AI; can be parallelized with Phase 4.**
- Camera capture via getUserMedia + canvas
- Server-side AES-256 encryption + Supabase Storage (MVP path)
- PhotoEntry DB record
- Photo gallery UI (before/after comparison)
- OPFS local cache for offline access

**Unblocks:** AI vision analysis (future phase). Photos are also the most-requested feature for before/after use cases.

### Phase 6: AI Personalization Layer
**Requires Phases 2-4 to have accumulated data.**
- LLM integration (Claude/OpenAI) with structured output
- Nightly batch job: pull logs → correlate → prompt LLM → write Routine delta
- Consent gate: only runs for users who opted in at registration
- Push notification: "Your routine was updated"
- Routine change history UI (show rationale from AI)

**Unblocks:** Advanced features like photo-based AI analysis (much later, separate scope).

### Phase 7: Affiliate + Analytics
**Can be developed in parallel with any phase; non-blocking.**
- AffiliateEvent tracking (click + conversion)
- Affiliate URL management on RoutineStep
- Analytics dashboard (admin)
- Conversion webhook handler

---

## Component Dependency Map

```
Auth/DB Foundation (Phase 1)
        │
        ├──► Quiz + Routine Engine (Phase 2)
        │           │
        │           ├──► Symptom Logger (Phase 3)
        │           │           │
        │           │           └──► Trigger Correlation (Phase 4)
        │           │                       │
        │           │                       └──► AI Personalization (Phase 6)
        │           │
        │           └──► Photo Vault (Phase 5) ──────────────────► AI Vision (future)
        │
        └──► Analytics + Affiliate (Phase 7, parallel, non-blocking)

Service Worker (Phase 1, extended in each subsequent phase)
```

**Critical path:** Auth → Quiz → Logging → Correlation → AI

The photo vault is on a branch off the critical path and can be built in parallel with Phase 4 without blocking Phase 6.

---

## Architecture Decision Log

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Time-series storage | Postgres with timestamptz indexed on (user_id, logged_at) | User datasets are small (one person's logs). No need for time-series DB. Simple SQL range queries are sufficient. |
| Offline storage | IndexedDB via Dexie.js | Browser-native, quota-managed, transactional. Dexie provides Promise API reducing boilerplate. |
| Background sync | Manual queue flush on online event | SyncManager (Background Sync API) is not baseline. iOS Safari support is poor. Manual flush is portable. |
| Photo encryption | Server-side at rest for MVP, client-side PBKDF2/AES-GCM later | Sequences complexity. Delivers vault feature faster. Privacy upgrade is a meaningful user-facing milestone. |
| Local photo storage | OPFS | Baseline as of March 2023. No permission prompts. High performance. Better than IndexedDB for binary blobs. |
| AI layer | API-based LLM (batch nightly) | No ML infrastructure. Frontier models have sufficient dermatology knowledge. Async batch is cost-effective and appropriate for the data frequency. |
| AI + photos | Never send photos to LLM API | Privacy boundary. LLM input is numeric logs only. Photo AI analysis is a future feature requiring separate consent and architecture. |
| Recommendation engine structure | Rules first, LLM on top | Rules provide deterministic baseline. LLM adds interpretation. System works without AI; AI enhances it. |

---

## Confidence Assessment

| Area | Confidence | Basis |
|------|------------|-------|
| IndexedDB / OPFS capabilities | HIGH | Verified MDN documentation |
| SubtleCrypto AES-GCM / PBKDF2 | HIGH | Verified MDN documentation |
| Service Worker caching patterns | HIGH | Verified MDN documentation |
| SyncManager browser support | HIGH | Verified MDN — confirmed as NOT baseline |
| Storage quotas | HIGH | Verified MDN documentation |
| getUserMedia camera API | HIGH | Verified MDN documentation |
| AI layer (LLM API choice) | MEDIUM | Model landscape changes rapidly; re-verify provider options at implementation |
| Supabase Storage RLS patterns | MEDIUM | Training knowledge, not directly verified in this session |
| Trigger correlation algorithms | MEDIUM | Statistical approach is sound; specific thresholds require user testing |
