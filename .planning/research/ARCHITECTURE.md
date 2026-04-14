# Architecture Research: ML Skin Scoring Integration

**Domain:** Photo-based ML scoring pipeline integrated into existing Next.js PWA
**Researched:** 2026-04-13
**Overall confidence:** HIGH (core integration patterns verified via official docs)

---

## System Overview: Before and After

### Current Architecture (v1.0)

```
Browser (PWA)
  Zustand + TanStack Query + Dexie.js offline
  Serwist service worker
    |
    | HTTPS
    v
Next.js 16.2 App Router (Vercel)
  /api/auth/[...all]     (Better Auth)
  /api/log               (batch sync: symptoms + triggers)
  /api/routine/[userId]  (routine + steps)
  /api/push/*            (web push subscribe + cron send)
    |
    v
Neon PostgreSQL (Drizzle ORM)
  Tables: user, session, account, verification, profile,
          routine, routineStep, productAdoptionEvent,
          symptomLog, triggerLog, photoEntry,
          affiliateEvent, consentRecord, pushSubscription
```

### Target Architecture (v2.0 — ML Scoring Added)

```
Browser (PWA)
  +MediaPipe WASM (face detection + zone overlay)
  +Camera capture UI (guided selfie)
  Zustand + TanStack Query + Dexie.js
  Serwist service worker
    |
    | HTTPS
    v
Next.js 16.2 App Router (Vercel)
  Existing routes (unchanged)
  +/api/inngest           (Inngest serve handler — GET/POST/PUT)
  +/api/checkin/upload    (presigned upload token + checkin creation)
  +/api/checkin/[id]      (get checkin status + scores)
  +/api/checkin/history   (paginated checkin list with scores)
  +/api/scores/latest     (latest scores for home screen — Redis cached)
    |
    +-------> Inngest (event-driven job queue)
    |           |
    |           | step.run: upload validation
    |           | step.run: call Modal inference
    |           | step.run: store scores in DB
    |           | step.run: invalidate Redis cache
    |           |
    |           +-------> Modal (Python ML service)
    |           |           face zone extraction
    |           |           color normalization
    |           |           histogram scoring
    |           |           returns JSON scores
    |           |
    |           +-------> Upstash Redis
    |                       score caching (TTL 1h)
    |                       AQI/UV data cache
    |
    +-------> Vercel Blob
    |           photo storage (encrypted at rest)
    |
    +-------> Neon PostgreSQL
                +checkin table
                +checkinScore table
                +profile extensions (fitzpatrickType, birthYear)
```

---

## Data Flow: Photo Capture to Score Display

This is the critical path. Every step is numbered for build-order reference.

### Phase 1: Client-Side Capture

```
1. User taps "Weekly Check-in" on home screen
2. Camera opens with MediaPipe WASM face overlay
   - @mediapipe/tasks-vision FaceLandmarker in LIVE_STREAM mode
   - Draws face mesh overlay confirming detection
   - Validates: face centered, adequate lighting, single face
3. Auto-capture when conditions met (or manual tap)
4. Client generates preview + stores temp in Dexie
5. Client extracts face bounding box coordinates from MediaPipe landmarks
   (sent as metadata — server does NOT re-run face detection)
```

**Why client-side face detection:** Privacy (frames never leave device until capture), instant feedback (no network round-trip for overlay), and reduced server compute. MediaPipe WASM runs at 30fps+ on modern mobile browsers.

### Phase 2: Upload

```
6. Client calls POST /api/checkin/upload with:
   - Content-Type: multipart (or request presigned token)
   - Face bounding box from MediaPipe
   - Client-generated checkin UUID (idempotent, same pattern as symptomLog)
7. Server action:
   a. Auth check (session required, userId from session)
   b. Create checkin row (status: 'uploading')
   c. Upload photo to Vercel Blob via server-side put()
      - Use handleUpload() for client upload tokens if file > 4MB
   d. Update checkin.photoUrl with blob URL
   e. Update checkin.status to 'uploaded'
   f. Send Inngest event: { name: "checkin/photo.uploaded", data: { checkinId, userId, photoUrl, faceBbox } }
   g. Return { checkinId, status: 'processing' } to client
```

**Why Vercel Blob over R2:** Already in the stack (photoEntry.storageRef exists), no additional vendor, simpler auth with Vercel deployment. R2 only justified at scale (>10K monthly uploads) for cost savings.

### Phase 3: Async Processing (Inngest)

```
8. Inngest function "process-checkin" triggers on "checkin/photo.uploaded"
   step.run("validate-photo"):
     - Fetch photo from Vercel Blob
     - Basic validation (dimensions, format, file size)
     - Update checkin.status to 'processing'

9. step.run("ml-inference"):
     - POST to Modal web endpoint with:
       { photoUrl (signed), faceBbox, fitzpatrickType }
     - Modal returns JSON:
       {
         zones: { forehead: {...}, leftCheek: {...}, rightCheek: {...}, nose: {...}, chin: {...} },
         scores: { clarity: 72, redness: 85, smoothness: 68, radiance: 74 },
         glowScore: 75,
         metadata: { processingMs, modelVersion }
       }
     - Retry policy: 3 attempts with exponential backoff

10. step.run("store-scores"):
      - Insert checkinScore rows (one per score type)
      - Update checkin.status to 'scored'
      - Update checkin.glowScore

11. step.run("update-cache"):
      - Set Redis key: `scores:latest:{userId}` with TTL 1 hour
      - Invalidate any stale cache entries
```

**Why Inngest over raw background jobs:** Inngest provides durable execution with automatic retries, step-level granularity (if ML inference fails, it retries only that step, not the upload validation), built-in observability, and Vercel-native deployment. The serve handler is a single API route. Each step.run offloads work to a separate serverless invocation, bypassing Vercel's 60s function timeout.

**Why NOT step.waitForEvent for Modal:** Modal's @modal.fastapi_endpoint returns synchronously (typically 2-8s for image processing). No need for a callback pattern. Inngest's step.run wraps the HTTP call durably. If Modal took >60s, you would use step.fetch() to offload the HTTP request to Inngest's infrastructure instead.

### Phase 4: Score Display

```
12. Client polls GET /api/checkin/[id] every 3s while status !== 'scored'
    (or uses TanStack Query's refetchInterval)
    Alternative: Inngest sends "checkin/scored" event, but polling is simpler for MVP

13. Once scored:
    - Scores displayed on check-in result screen
    - Home screen fetches GET /api/scores/latest (Redis-cached)
    - Scores feed into weekly trend charts
```

**Polling vs WebSocket vs SSE:** Polling with TanStack Query's refetchInterval is simplest. Processing takes 5-15s typically. 3-5 polls max. WebSocket/SSE adds complexity for a flow that happens once per week. Revisit if latency matters more later.

---

## New API Routes

### POST /api/checkin/upload

```typescript
// Responsibilities:
// - Auth check (session required)
// - Create checkin record
// - Upload photo to Vercel Blob
// - Emit Inngest event
// - Return checkinId + status

// Request: multipart/form-data with photo + JSON metadata
// Response: { checkinId: string, status: 'processing' }
```

### GET /api/checkin/[id]

```typescript
// Responsibilities:
// - Auth check + ownership verification
// - Return checkin with scores
// - Redis cache-aside for scored checkins

// Response: { checkin: {...}, scores: {...}, status: 'uploading' | 'processing' | 'scored' | 'failed' }
```

### GET /api/checkin/history

```typescript
// Responsibilities:
// - Auth check
// - Paginated list of user's checkins with scores
// - Cursor-based pagination (by checkin.createdAt)

// Response: { checkins: [...], nextCursor: string | null }
```

### GET /api/scores/latest

```typescript
// Responsibilities:
// - Auth check
// - Return latest scored checkin's scores
// - Redis cache-aside (TTL 1h, invalidated on new score)
// - Fallback to DB if cache miss

// Response: { scores: { clarity, redness, smoothness, radiance, glowScore }, checkinDate, weekOverWeek: {...} }
```

### POST /api/inngest (framework route)

```typescript
// Standard Inngest serve handler
// Exports: GET, POST, PUT
// Registers all Inngest functions with Inngest Cloud
import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { processCheckin } from "@/lib/inngest/functions/process-checkin";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [processCheckin],
});
```

---

## Inngest Function Design

### process-checkin

```typescript
// lib/inngest/functions/process-checkin.ts
export const processCheckin = inngest.createFunction(
  {
    id: "process-checkin",
    retries: 3,
    // Cancel if user deletes the checkin while processing
    cancelOn: [{ event: "checkin/cancelled", match: "data.checkinId" }],
  },
  { event: "checkin/photo.uploaded" },
  async ({ event, step }) => {
    const { checkinId, userId, photoUrl, faceBbox } = event.data;

    // Step 1: Validate
    await step.run("validate-photo", async () => {
      // Fetch blob metadata, check dimensions/format
      // Update checkin status to 'processing'
    });

    // Step 2: ML Inference (the expensive call)
    const scores = await step.run("ml-inference", async () => {
      const response = await fetch(MODAL_ENDPOINT_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${MODAL_API_TOKEN}` },
        body: JSON.stringify({ photoUrl, faceBbox, fitzpatrickType }),
      });
      return response.json();
    });

    // Step 3: Store scores
    await step.run("store-scores", async () => {
      // Insert into checkinScore table
      // Update checkin.status = 'scored', checkin.glowScore
    });

    // Step 4: Cache update
    await step.run("update-cache", async () => {
      // Redis SET scores:latest:{userId} with TTL
    });

    return { checkinId, status: "scored" };
  }
);
```

**Key design decisions:**
- Each step is independently retryable. If Modal is down, only the inference step retries.
- `cancelOn` handles the edge case where a user deletes a pending checkin.
- The function ID "process-checkin" is stable for Inngest's idempotency tracking.

---

## Modal Python ML Service

### Architecture

```python
# modal_app.py
import modal

app = modal.App("glowify-scoring")
image = modal.Image.debian_slim().pip_install(
    "opencv-python-headless", "numpy", "scikit-image", "pillow", "requests"
)

@app.function(image=image, timeout=120)
@modal.fastapi_endpoint(method="POST")
def score_photo(data: dict):
    """
    Input:  { photoUrl, faceBbox, fitzpatrickType }
    Output: { zones, scores, glowScore, metadata }

    Pipeline:
    1. Download photo from photoUrl (signed Vercel Blob URL)
    2. Crop face using faceBbox
    3. Extract 5 zones (forehead, L cheek, R cheek, nose, chin)
    4. Per zone: color normalization by fitzpatrickType
    5. Histogram analysis: redness channel, texture variance, clarity metrics
    6. Aggregate zone scores into 4 primary scores
    7. Compute glowScore as weighted average
    """
    pass
```

**Why Modal over Replicate:**
- Modal gives full control over the Python environment and scoring logic.
- No need to package as a "model" — this is custom image processing, not a pre-trained model.
- Replicate is better for running existing open-source models (Stable Diffusion, etc.).
- Modal cold start: ~1s with keep_warm=1 (one container always hot). Acceptable for weekly check-in cadence.

**Cost model:** Modal charges per-second of compute. Image scoring without GPU (CPU-only with OpenCV/numpy) costs ~$0.0001 per inference. At 1000 weekly users = ~$0.40/month. GPU not needed for histogram-based scoring.

### Authentication

Modal endpoints support bearer token auth. Store `MODAL_API_TOKEN` as a Vercel environment variable. The Inngest function passes it in the Authorization header.

### Signed URL Pattern

The Inngest function passes a time-limited signed URL for the Vercel Blob photo. Modal downloads directly from Blob storage — the photo never routes through the Next.js server during inference.

---

## Database Schema Extensions

### New Tables

```sql
-- checkin: one row per weekly check-in attempt
CREATE TABLE checkin (
  id UUID PRIMARY KEY,  -- client-generated for idempotency
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  photo_url TEXT,        -- Vercel Blob URL
  photo_blob_path TEXT,  -- Vercel Blob pathname (for deletion)
  face_bbox JSONB,       -- { x, y, width, height } from MediaPipe
  status TEXT NOT NULL DEFAULT 'uploading',
    -- 'uploading' | 'uploaded' | 'processing' | 'scored' | 'failed'
  glow_score INTEGER,    -- 0-100, denormalized for quick access
  error_message TEXT,    -- populated on 'failed' status
  model_version TEXT,    -- ML model version that produced scores
  scored_at TIMESTAMPTZ, -- when scoring completed
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX checkin_user_time_idx ON checkin(user_id, created_at DESC);
CREATE INDEX checkin_status_idx ON checkin(status) WHERE status != 'scored';

-- checkin_score: individual score dimensions per checkin
CREATE TABLE checkin_score (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  checkin_id UUID NOT NULL REFERENCES checkin(id) ON DELETE CASCADE,
  score_type TEXT NOT NULL,  -- 'clarity' | 'redness' | 'smoothness' | 'radiance'
  value INTEGER NOT NULL,    -- 0-100
  zone_breakdown JSONB,      -- per-zone scores: { forehead: 72, leftCheek: 68, ... }
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX checkin_score_unique ON checkin_score(checkin_id, score_type);
```

### Profile Extensions

```sql
ALTER TABLE profile ADD COLUMN fitzpatrick_type TEXT;
  -- 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI'
ALTER TABLE profile ADD COLUMN birth_year INTEGER;
ALTER TABLE profile ADD COLUMN skin_concerns TEXT[];
  -- e.g. ['redness', 'acne', 'dryness']
ALTER TABLE profile ADD COLUMN founding_contributor BOOLEAN DEFAULT FALSE;
  -- TRUE for Fitzpatrick IV-VI users in the programme
```

### Relationship to Existing Schema

```
user (Better Auth)
  |-- profile (1:1, existing — extended with fitzpatrick/birthYear)
  |-- checkin (1:many, NEW)
  |     |-- checkin_score (1:many, NEW — one per score type)
  |-- symptomLog (1:many, existing — unchanged)
  |-- triggerLog (1:many, existing — unchanged)
  |-- photoEntry (1:many, existing — may be DEPRECATED in favor of checkin)
  |-- routine (1:many, existing — unchanged)
```

**photoEntry vs checkin:** The existing `photoEntry` table was designed for free-form photo logging tied to symptom logs. The new `checkin` table is purpose-built for the scoring pipeline with status tracking, ML metadata, and score associations. Recommendation: Keep `photoEntry` for legacy compatibility but all new photo flows use `checkin`. Do NOT try to retrofit the scoring pipeline onto `photoEntry` — the status machine and score relationships would make it messy.

---

## Redis (Upstash) Cache Strategy

### Cache Keys

```
scores:latest:{userId}     → JSON of latest scores + glowScore + date
                               TTL: 1 hour (invalidated on new score)

scores:trend:{userId}       → Last 12 weeks of scores for trend chart
                               TTL: 6 hours

env:aqi:{zipCode}           → AQI data from external API
                               TTL: 30 minutes

env:uv:{lat}:{lon}          → UV index
                               TTL: 1 hour
```

### Cache-Aside Pattern (Standard)

```typescript
// lib/cache.ts
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv(); // reads UPSTASH_REDIS_REST_URL + TOKEN

export async function getLatestScores(userId: string) {
  const cached = await redis.get(`scores:latest:${userId}`);
  if (cached) return cached; // cache hit

  // cache miss — query DB
  const scores = await db.select()...
  await redis.set(`scores:latest:${userId}`, JSON.stringify(scores), { ex: 3600 });
  return scores;
}

export async function invalidateScores(userId: string) {
  await redis.del(`scores:latest:${userId}`);
  await redis.del(`scores:trend:${userId}`);
}
```

**Why Upstash over Vercel KV:** Upstash IS the underlying provider for Vercel KV, but using @upstash/redis directly gives more control, avoids the Vercel KV wrapper overhead, and provides the same HTTP-based serverless-friendly access. Lower cost at scale.

---

## Component Boundaries

| Component | Responsibility | Communicates With | Deployment |
|-----------|---------------|-------------------|------------|
| Camera UI | Face detection, capture, preview | MediaPipe WASM (local), Upload API | Client (React) |
| MediaPipe WASM | Real-time face landmark detection | Camera UI (local only) | Client (WASM bundle) |
| Upload API | Auth, create checkin, store photo, emit event | Vercel Blob, Neon DB, Inngest | Vercel serverless |
| Inngest Functions | Orchestrate async processing pipeline | Modal, Neon DB, Upstash Redis | Vercel serverless (via /api/inngest) |
| Modal ML Service | Image processing, zone extraction, scoring | Vercel Blob (read photo) | Modal Cloud (Python) |
| Score APIs | Serve scores to client, cache-aside | Neon DB, Upstash Redis | Vercel serverless |
| Upstash Redis | Cache latest scores, env data | Score APIs, Inngest functions | Upstash Cloud |
| Vercel Blob | Photo storage | Upload API, Modal (read) | Vercel infrastructure |

---

## Patterns to Follow

### Pattern 1: Status Machine for Checkins

The checkin table uses a status field that progresses through a defined state machine. Every API and Inngest step transitions status explicitly. The client uses status to determine what to display.

```
uploading → uploaded → processing → scored
                                  → failed (terminal, retryable by user)
```

**Why:** Gives the client a single field to poll. Gives the Inngest function clear gates for retry logic. Failed checkins can be retried by creating a new checkin (not mutating the failed one).

### Pattern 2: Client-Generated UUIDs for Idempotency

Same pattern already used for symptomLog and triggerLog. The checkin ID is generated client-side and used as the primary key with onConflictDoNothing. This prevents duplicate checkins from retry/offline scenarios.

### Pattern 3: Inngest Step Isolation

Each step in the Inngest function is independently retryable and runs in its own serverless invocation. This means:
- If Modal is temporarily down, only the inference step retries (not the upload validation).
- Each step has its own 60s Vercel timeout budget.
- Total pipeline can run for minutes without hitting any single timeout.

### Pattern 4: Signed URLs for Cross-Service Photo Access

Modal needs to read the photo from Vercel Blob. Rather than proxying the photo through the Next.js server, the Inngest function generates a time-limited signed URL that Modal uses to download directly. This avoids unnecessary bandwidth through the serverless function.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Synchronous ML Inference in API Route

**What:** Calling Modal directly from the upload API route and waiting for scores before responding.
**Why bad:** Modal inference takes 2-8s. Combined with upload time, this exceeds comfortable API response times and risks Vercel timeouts. User stares at a spinner.
**Instead:** Return immediately after upload + Inngest event emission. Let Inngest handle the async pipeline. Client polls for completion.

### Anti-Pattern 2: Storing Scores in a JSONB Column on Checkin

**What:** Putting all scores as a JSON blob on the checkin row.
**Why bad:** Makes querying trends across score types painful. "Show me redness over 12 weeks" requires JSON extraction in every query. Prevents proper indexing.
**Instead:** Separate checkin_score table with one row per score type. Denormalize only glowScore onto checkin for quick access.

### Anti-Pattern 3: Running MediaPipe on the Server

**What:** Uploading raw video frames to the server for face detection.
**Why bad:** Massive bandwidth waste, privacy concerns (raw video leaves device), latency kills the guided capture UX.
**Instead:** MediaPipe WASM runs entirely in the browser. Only the final captured frame + bounding box metadata is uploaded.

### Anti-Pattern 4: Polling from Service Worker

**What:** Using the service worker to poll for checkin completion in the background.
**Why bad:** Service workers are not guaranteed to stay alive. iOS Safari aggressively kills them. Polling should happen from the active page.
**Instead:** TanStack Query refetchInterval on the checkin detail page. When the user navigates away, polling stops (acceptable — they will see results next time they open the app).

---

## Suggested Build Order

Based on dependency analysis, build in this order:

### Layer 0: Infrastructure Setup (no dependencies)
1. Upstash Redis — create instance, add env vars, create `lib/cache.ts` utility
2. Inngest — `npm install inngest`, create client at `lib/inngest/client.ts`, create `/api/inngest` route
3. Profile schema extensions — add fitzpatrickType, birthYear, skinConcerns columns via Drizzle migration

### Layer 1: Storage + Schema (depends on Layer 0)
4. Checkin + checkinScore tables — Drizzle schema + migration
5. Vercel Blob upload utility — `lib/blob.ts` wrapping put/del operations

### Layer 2: Upload Pipeline (depends on Layer 1)
6. POST /api/checkin/upload — creates checkin, uploads to Blob, emits Inngest event
7. GET /api/checkin/[id] — returns checkin with status + scores

### Layer 3: ML Service (can parallel with Layer 2)
8. Modal Python service — zone extraction + histogram scoring
9. Deploy + test Modal endpoint independently with test images

### Layer 4: Inngest Pipeline (depends on Layers 2 + 3)
10. process-checkin Inngest function — wires upload → Modal → score storage → cache
11. GET /api/scores/latest — Redis-cached score endpoint

### Layer 5: Client UI (depends on Layers 2 + 4)
12. MediaPipe WASM integration — face detection overlay component
13. Camera capture UI — guided selfie flow
14. Checkin result screen — displays scores after processing
15. Home screen redesign — score tiles + Glow Score + trends

### Layer 6: Polish
16. GET /api/checkin/history — paginated history
17. Error handling — failed checkin retry UX
18. Score trend charts — weekly comparison using cached trend data

**Parallelism opportunity:** Layer 3 (Modal ML service) can be built and tested completely independently of the Next.js app. A developer can work on the Python scoring logic with test images while another builds the upload pipeline.

---

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|-------------|-------------|-------------|
| Photo storage | Vercel Blob (free tier covers it) | Vercel Blob (~$2/mo) | Migrate to R2 ($0.015/GB) |
| ML inference | Modal cold start OK (weekly cadence) | keep_warm=1, CPU-only | GPU batch processing, queue prioritization |
| Redis cache | Single Upstash instance | Same (Upstash scales) | Same, add regional read replicas |
| DB load | Minimal | Add read replica for score queries | Partition checkins by date |
| Inngest throughput | Free tier (25K steps/mo) | Pro tier ($50/mo) | Enterprise |

---

## File Structure for New Code

```
lib/
  inngest/
    client.ts              # Inngest client instance
    functions/
      process-checkin.ts   # Main scoring pipeline function
  cache.ts                 # Upstash Redis utilities
  blob.ts                  # Vercel Blob upload/delete helpers
  schema.ts                # +checkin, +checkinScore tables
  mediapipe.ts             # MediaPipe initialization + face detection utils

app/
  api/
    inngest/
      route.ts             # Inngest serve handler (GET/POST/PUT)
    checkin/
      upload/
        route.ts           # POST: upload photo + create checkin
      [id]/
        route.ts           # GET: checkin status + scores
      history/
        route.ts           # GET: paginated checkin list
    scores/
      latest/
        route.ts           # GET: Redis-cached latest scores

  (app)/
    checkin/
      page.tsx             # Camera capture + guided selfie UI
      [id]/
        page.tsx           # Checkin result (scores display)
    page.tsx               # Home — redesigned with score tiles

components/
  camera/
    FaceOverlay.tsx        # MediaPipe face mesh overlay
    CaptureButton.tsx      # Auto/manual capture trigger
    CaptureGuide.tsx       # Lighting/positioning instructions
  scores/
    ScoreTile.tsx          # Individual score display (0-100)
    GlowScore.tsx          # Aggregate score display
    TrendChart.tsx         # Weekly trend line chart
```

---

## Sources

- [Inngest Next.js Quick Start](https://www.inngest.com/docs/getting-started/nextjs-quick-start) — serve handler setup, step patterns
- [Inngest step.waitForEvent](https://www.inngest.com/docs/features/inngest-functions/steps-workflows/wait-for-event) — event coordination patterns
- [Inngest step.fetch](https://www.inngest.com/docs/features/inngest-functions/steps-workflows/fetch) — offloaded HTTP requests
- [Modal Web Endpoints](https://modal.com/docs/guide/webhooks) — @modal.fastapi_endpoint decorator (formerly @modal.web_endpoint)
- [Vercel Blob Server Uploads](https://vercel.com/docs/vercel-blob/server-upload) — handleUpload, presigned tokens
- [Upstash Redis + Next.js](https://upstash.com/docs/redis/tutorials/nextjs_with_redis) — cache-aside pattern
- [MediaPipe Face Landmarker Web](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js) — WASM face detection
- [Inngest Multi-Step Functions](https://www.inngest.com/docs/guides/multi-step-functions) — step isolation, retry behavior
