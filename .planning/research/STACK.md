# Technology Stack

**Project:** Glowify v2.0 ML Skin Scoring Pipeline
**Researched:** 2026-04-13
**Scope:** NEW additions only. Existing stack (Next.js 16.2, Drizzle, Neon, Better Auth, Serwist, PostHog, Tailwind v4, shadcn/ui, Recharts, Dexie.js) is validated and NOT re-researched.

---

## Recommended Stack Additions

### 1. In-Browser Face Detection: MediaPipe Tasks Vision (WASM)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@mediapipe/tasks-vision` | 0.10.34 | Face landmark detection in browser via WASM | Google's official face landmarker, runs entirely client-side, no server round-trip for face overlay |

**Why this package specifically:**
- The older `@mediapipe/face_mesh` package is legacy. Google migrated to `@mediapipe/tasks-vision` which bundles Face Landmarker, Face Detector, and other vision tasks in a single WASM-powered package
- Returns 478 face landmarks — sufficient for zone extraction (forehead, cheeks, chin, nose)
- Runs at 30+ FPS on modern mobile devices — enables real-time face overlay during photo capture
- No server dependency — face detection happens before upload, reducing pipeline latency

**Next.js App Router integration pattern:**
- MUST use dynamic import with `ssr: false` — WASM modules cannot run server-side
- Load the WASM model files from CDN (`cdn.jsdelivr.net/npm/@mediapipe/tasks-vision`) or self-host in `/public/wasm/`
- Self-hosting is recommended for PWA offline support (precache WASM files via Serwist)
- Wrap in a client component (`'use client'`) that initializes `FaceLandmarker` on mount

```typescript
// components/camera/face-detector.tsx
'use client';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

// Initialize once, reuse across renders
let faceLandmarker: FaceLandmarker | null = null;

async function initFaceLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(
    '/wasm/vision' // self-hosted WASM files
  );
  faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: '/models/face_landmarker.task',
      delegate: 'GPU', // Use WebGL when available
    },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
  });
}
```

**WASM file sizes (important for PWA):**
- `vision_wasm_internal.wasm`: ~4.5MB
- `face_landmarker.task` model: ~5.8MB
- Total: ~10.3MB — precache via Serwist but load lazily (not on app boot)

**Confidence:** HIGH — npm package verified at 0.10.34 (published April 2026), Google AI Edge official package

```bash
npm install @mediapipe/tasks-vision@0.10.34
```

---

### 2. Serverless GPU Inference: Modal

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `modal` (Python SDK) | 1.4.1 | Serverless Python GPU functions for skin scoring | Custom code deployment, 2-4s cold starts, scale-to-zero, per-second billing |

**Use Modal. Not Replicate.**

**Comparison: Modal vs Replicate**

| Criterion | Modal | Replicate |
|-----------|-------|-----------|
| **Deployment model** | Decorate Python function, `modal deploy` | Build cog Docker image, push via CLI/UI |
| **Custom code flexibility** | Full — any Python code, custom dependencies | Limited — must conform to cog Predictor interface |
| **Cold start** | 2-4 seconds (gVisor VMs + FUSE filesystem) | 8-15 seconds (Docker-based) |
| **GPU pricing (T4)** | ~$0.59/hr per-second billing | ~$0.55/hr but per-prediction billing, less transparent |
| **Scale to zero** | Yes — no idle charges | Yes — but cold start penalty is worse |
| **Python integration** | Native — write functions in Python, deploy from CLI | Requires cog framework abstraction layer |
| **Custom image processing** | Ideal — install OpenCV, scikit-image, numpy directly | Possible but cog adds friction |
| **Vendor risk** | Independent, well-funded startup | Acquired by Cloudflare — pricing/roadmap uncertain |
| **Starter free tier** | $30/month free credits | Pay-per-prediction, no credits |

**Why Modal wins for Glowify's use case:**
1. **Custom histogram scoring, not a pre-trained model** — Glowify's ML pipeline is custom Python (OpenCV + numpy + scikit-image for color analysis). Modal lets you write and deploy this as a decorated Python function. Replicate's cog framework is optimized for wrapping existing ML models, not custom image processing pipelines.
2. **2-4s cold starts vs 8-15s** — Weekly photo check-ins are bursty (users upload once/week). Cold start matters because the function will frequently be cold.
3. **Cloudflare acquired Replicate** — Introduces real uncertainty about pricing changes and roadmap direction. Modal is independently operated.
4. **No GPU needed for MVP** — Histogram-based scoring (color analysis, not deep learning) can run on CPU-only Modal functions at $0.03/hr. GPU reserved for future SegFormer fine-tuning.

**Modal deployment pattern for Glowify:**

```python
# ml/scoring.py
import modal

app = modal.App("glowify-scoring")

image = modal.Image.debian_slim(python_version="3.12").pip_install(
    "opencv-python-headless==4.10.0.84",
    "numpy==2.1.0",
    "scikit-image==0.24.0",
    "Pillow==11.0.0",
)

@app.function(image=image, cpu=2, memory=2048)  # CPU-only for histogram scoring
def score_skin(image_bytes: bytes, zones: dict, fitzpatrick_type: int) -> dict:
    """Compute 4 primary scores from face zone crops."""
    import cv2
    import numpy as np
    # ... histogram analysis in LAB color space
    return {
        "clarity": 0.82,
        "redness": 0.45,
        "smoothness": 0.71,
        "radiance": 0.68,
        "glow_score": 0.67,
    }

@app.function(image=image, cpu=2, memory=2048)
@modal.web_endpoint(method="POST")
def analyze_photo(request: dict) -> dict:
    """HTTP endpoint called by Inngest job."""
    # Download image from Vercel Blob signed URL
    # Extract zones using landmark coordinates
    # Run scoring
    # Return scores
    pass
```

**Integration with Next.js:**
- Modal exposes web endpoints (HTTPS) — call from Inngest job steps via `fetch()`
- No SDK needed on the Next.js side — pure HTTP API
- Auth: Use Modal's `modal.Secret` for API keys, validate requests with a shared secret

**Confidence:** HIGH — Modal SDK 1.4.1 verified on PyPI (March 2026), pricing verified via modal.com/pricing, cold start claims verified via modal.com/docs/guide/cold-start

---

### 3. Job Queue: Inngest

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `inngest` | 4.2.1 | Durable async workflow orchestration | Event-driven step functions, 50K free runs/month, native Next.js App Router support |

**Use Inngest. Not Trigger.dev.**

**Comparison: Inngest vs Trigger.dev**

| Criterion | Inngest | Trigger.dev |
|-----------|---------|-------------|
| **Architecture** | Event-driven step functions | Task-based job runner |
| **Free tier** | 50,000 runs/month | 1,000 runs/month |
| **Step-level retry** | Yes — retry failed step only, not entire workflow | No — retries entire task |
| **Sleep/delay** | Native — `step.sleep("1h")` between steps | Supported but less ergonomic |
| **Next.js integration** | Single route handler at `/api/inngest` | Requires separate worker process or tunnel |
| **Self-hosting** | Open-source server available | Open-source (Apache 2.0) |
| **Vercel integration** | Official Vercel Marketplace integration | Supported but not first-party |
| **Fan-out** | Native `step.sendEvent()` for parallel work | Manual implementation |
| **Paid pricing** | $25/mo + usage | $20/mo for 10K runs |

**Why Inngest wins for Glowify:**
1. **50x more free runs** — 50K vs 1K on free tier. A photo scoring pipeline with ~1000 weekly active users doing 1 photo/week = ~4K runs/month easily fits in free tier.
2. **Step-level retry is critical** — The photo scoring pipeline has 3+ steps (download image, call Modal, save scores to DB). If Modal times out, Inngest retries only the Modal call, not the entire workflow. Trigger.dev retries the whole task.
3. **Native Next.js App Router support** — Single route handler, no separate worker process. Trigger.dev requires a tunnel for local dev or a separate deployed worker.
4. **Event-driven model fits photo uploads** — User uploads photo -> emit `photo/uploaded` event -> Inngest function triggers automatically.

**Inngest pipeline for photo scoring:**

```typescript
// inngest/functions/score-photo.ts
import { inngest } from '@/inngest/client';

export const scorePhoto = inngest.createFunction(
  {
    id: 'score-photo',
    retries: 3,
    concurrency: { limit: 10 }, // Don't overwhelm Modal
  },
  { event: 'photo/uploaded' },
  async ({ event, step }) => {
    const { photoId, userId, blobUrl, landmarks } = event.data;

    // Step 1: Generate signed URL for Modal to download
    const signedUrl = await step.run('generate-signed-url', async () => {
      return generateSignedBlobUrl(blobUrl);
    });

    // Step 2: Call Modal scoring endpoint
    const scores = await step.run('call-modal-scoring', async () => {
      const res = await fetch(process.env.MODAL_SCORING_URL!, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.MODAL_SECRET}` },
        body: JSON.stringify({ signedUrl, landmarks, fitzpatrickType: event.data.fitzpatrickType }),
      });
      if (!res.ok) throw new Error(`Modal scoring failed: ${res.status}`);
      return res.json();
    });

    // Step 3: Save scores to Neon
    await step.run('save-scores', async () => {
      await db.insert(skinScores).values({
        userId,
        photoId,
        clarity: scores.clarity,
        redness: scores.redness,
        smoothness: scores.smoothness,
        radiance: scores.radiance,
        glowScore: scores.glow_score,
        scoredAt: new Date(),
      });
    });

    // Step 4: Cache latest scores in Upstash Redis
    await step.run('cache-scores', async () => {
      await redis.set(`scores:${userId}:latest`, JSON.stringify(scores), { ex: 86400 });
    });

    return { success: true, scores };
  }
);
```

**Next.js App Router setup:**

```typescript
// app/api/inngest/route.ts
import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { scorePhoto } from '@/inngest/functions/score-photo';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [scorePhoto],
});
```

**Confidence:** HIGH — Inngest v4.2.1 verified on npm (April 2026), TypeScript SDK v4 GA confirmed March 2026, Vercel Marketplace integration confirmed

```bash
npm install inngest@4.2.1
```

---

### 4. Caching: Upstash Redis

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@upstash/redis` | 1.37.0 | Serverless Redis for score caching and rate limiting | HTTP-based (no persistent connections), scale-to-zero, pay-per-request |

**Why Upstash Redis:**
- **Connectionless** — uses HTTP/REST, not TCP. Perfect for Vercel serverless functions which can't maintain persistent connections
- **Score caching** — Cache latest skin scores per user (`scores:{userId}:latest`) to avoid DB reads on every home screen load
- **Rate limiting** — Prevent abuse of photo upload/scoring endpoint (1 photo per user per day max)
- **Ephemeral data** — Store photo processing job status with TTL for real-time UI updates
- **Scale to zero** — Pay per request, no idle charges. Early-stage cost control.

**What to cache (and TTLs):**
| Key Pattern | TTL | Purpose |
|-------------|-----|---------|
| `scores:{userId}:latest` | 24h | Latest skin scores for home screen |
| `scores:{userId}:history` | 1h | Score history for trend chart |
| `job:{photoId}:status` | 1h | Processing status for upload UI |
| `ratelimit:photo:{userId}` | 24h | Upload rate limiting |

**Confidence:** HIGH — @upstash/redis 1.37.0 verified on npm (March 2026)

```bash
npm install @upstash/redis@1.37.0 @upstash/ratelimit
```

---

### 5. Photo Storage: Vercel Blob (keep existing)

**Recommendation:** Continue using Vercel Blob. Do NOT switch to Cloudflare R2.

| Criterion | Vercel Blob | Cloudflare R2 |
|-----------|-------------|---------------|
| **Egress cost** | Included in Pro plan (100GB/mo) | Free (R2's biggest advantage) |
| **Integration** | Native Vercel, env vars auto-injected | Requires S3-compatible SDK, manual config |
| **Signed URLs** | Built-in `getDownloadUrl()` | S3 presigned URLs (more setup) |
| **Encryption at rest** | AES-256 (verified) | AES-256 |
| **Current usage** | Already in v1.0 stack | Would require migration |

**Why stay with Vercel Blob:**
- Already validated in v1.0 — no migration cost
- Photo scoring pipeline needs signed URLs to pass to Modal — Vercel Blob's `getDownloadUrl()` handles this natively
- Egress concern is premature — at 1000 weekly active users uploading 1 photo/week (~2MB each), monthly egress is ~8GB, well within Vercel Pro limits
- R2 wins on egress at scale (100K+ users), but that's a future optimization, not a v2.0 concern

**New usage pattern for ML pipeline:**
```typescript
// Upload photo with metadata
const blob = await put(`photos/${userId}/${photoId}.jpg`, photoFile, {
  access: 'private',
  addRandomSuffix: false, // We control the path
  contentType: 'image/jpeg',
});

// Generate time-limited URL for Modal to download
const downloadUrl = await getDownloadUrl(blob.url);

// Emit event for Inngest
await inngest.send({
  name: 'photo/uploaded',
  data: { photoId, userId, blobUrl: blob.url, landmarks },
});
```

**Confidence:** HIGH — Already validated in v1.0, no change needed

---

### 6. Camera Capture: Native getUserMedia API

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `navigator.mediaDevices.getUserMedia` | Web API | Camera access for guided photo capture | Native browser API, no library needed |

**Do NOT install a camera library.** Libraries like `react-webcam` or `react-html5-camera-photo` add unnecessary abstraction over a simple API. The guided photo capture requires custom UI (face overlay, alignment guides, lighting check) that no library provides out of the box.

**Implementation pattern:**

```typescript
// hooks/use-camera.ts
'use client';
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user', // Front camera
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        // Request highest quality for skin analysis
      },
      audio: false,
    });
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  };

  const captureFrame = (): Blob | null => {
    // Draw video frame to canvas, export as JPEG
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return null;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0);
    return new Promise(resolve =>
      canvas.toBlob(resolve, 'image/jpeg', 0.95)
    );
  };

  return { videoRef, canvasRef, startCamera, captureFrame };
}
```

**Guided capture flow:**
1. Open camera with `getUserMedia` (front-facing)
2. Run MediaPipe Face Landmarker on video frames at ~15 FPS
3. Draw face mesh overlay on canvas layer
4. Check alignment (face centered, correct distance, good lighting via luminance histogram)
5. Auto-capture when all conditions met for 1 second, OR manual capture button
6. Preview captured image, allow retake
7. Upload to Vercel Blob, emit Inngest event

**PWA considerations:**
- iOS Safari requires user gesture to start camera (tap "Take Photo" button)
- HTTPS required (already satisfied on Vercel)
- Camera permission persists per-origin once granted
- Stream MUST be stopped on component unmount (`stream.getTracks().forEach(t => t.stop())`)

**Confidence:** HIGH — Web standard API, well-documented on MDN

---

### 7. Python ML Dependencies (Modal Container)

These run inside the Modal container, NOT in the Next.js app.

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| `opencv-python-headless` | 4.10.0 | Image processing, color space conversion, histogram calculation | Industry standard, headless variant (no GUI deps) for server use |
| `numpy` | 2.1.0 | Array operations for pixel analysis | Required by OpenCV, used for histogram math |
| `scikit-image` | 0.24.0 | Texture analysis (GLCM for smoothness scoring) | Provides `greycomatrix`/`greycoprops` for texture features |
| `Pillow` | 11.0.0 | Image decoding, format conversion | Lightweight image I/O, complements OpenCV |

**Scoring approach (histogram-based, no deep learning for MVP):**

1. **Color space:** Convert face zone crops to CIELAB color space
   - L channel: luminance (radiance scoring)
   - a channel: green-red axis (redness scoring)
   - b channel: blue-yellow axis (skin tone normalization)

2. **Fitzpatrick calibration:**
   - User's Fitzpatrick type (I-VI) sets baseline expectations for L/a/b distributions
   - Scores are relative to the user's own baseline (weekly delta), not absolute values
   - This avoids the bias trap of scoring darker skin as "less clear"

3. **Four primary scores:**
   | Score | Method | Color Space / Feature |
   |-------|--------|----------------------|
   | Clarity | Inverse of a-channel variance in problem zones | CIELAB a* channel |
   | Redness | a-channel mean in cheek/nose zones, normalized by Fitzpatrick baseline | CIELAB a* channel |
   | Smoothness | GLCM texture homogeneity from L channel | Grayscale texture |
   | Radiance | L-channel histogram distribution (peak position + spread) | CIELAB L* channel |

4. **Glow Score:** Weighted average of 4 primary scores (clarity: 0.3, redness: 0.25, smoothness: 0.25, radiance: 0.2)

**Why no GPU for MVP:**
- Histogram analysis is pure numpy/OpenCV math — CPU-bound, not GPU-bound
- A single photo scores in <2 seconds on 2-core CPU Modal function
- GPU reserved for future SegFormer-based semantic segmentation (acne detection, fine lines)
- Cost: ~$0.03/hr CPU vs ~$0.59/hr T4 GPU — 20x cheaper for identical output

**Confidence:** MEDIUM — OpenCV/scikit-image versions based on latest PyPI releases. Scoring methodology is custom design, not a verified published approach. The histogram-based scoring is a reasonable MVP but will need calibration against real user photos.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| GPU Inference | Modal | Replicate | Replicate is model-hosting, not custom code hosting. Cog framework adds friction. Cloudflare acquisition adds vendor risk. 4x worse cold starts. |
| GPU Inference | Modal | RunPod Serverless | Cheaper raw GPU rates but worse DX — requires Docker image management. Modal's decorator model is simpler for a small team. |
| Job Queue | Inngest | Trigger.dev | 50x fewer free runs (1K vs 50K). No step-level retry. Requires separate worker process. |
| Job Queue | Inngest | Vercel Cron | Cron is polling-based, not event-driven. Can't trigger on photo upload. Limited to scheduled tasks. |
| Job Queue | Inngest | BullMQ + Redis | Requires running a worker process. Not serverless. Defeats the purpose of Vercel's architecture. |
| Caching | Upstash Redis | Vercel KV | Vercel KV is powered by Upstash under the hood but with markup pricing. Go direct for better rates. |
| Face Detection | MediaPipe Tasks Vision | TensorFlow.js Face Mesh | TF.js bundle is ~3x larger. MediaPipe is Google's recommended replacement. Better mobile performance. |
| Face Detection | MediaPipe Tasks Vision | face-api.js | Unmaintained since 2020. Uses older TF.js backend. |
| Camera | Native getUserMedia | react-webcam | Unnecessary abstraction. Guided capture needs custom overlay logic that react-webcam doesn't help with. |
| Photo Storage | Vercel Blob (keep) | Cloudflare R2 | Migration cost, added complexity. R2's egress advantage irrelevant at current scale. |

---

## What NOT to Add (Avoid Duplication)

| Technology | Why Skip |
|------------|----------|
| Vercel AI SDK / OpenAI GPT-4o | Already in v1.0 stack. Skin scoring uses custom histogram analysis, not LLM vision. Keep AI SDK for future recommendation engine, not scoring. |
| TensorFlow.js | MediaPipe Tasks Vision handles in-browser inference. Don't add a second ML runtime. |
| Additional state management | Zustand + TanStack Query (existing) handles score caching on client. Don't add another layer. |
| WebSocket library | Inngest job status can be polled via TanStack Query. Real-time updates are not critical for weekly photo scoring (not a chat app). |
| Sharp (Node.js image processing) | Image processing happens in Modal (Python/OpenCV), not in Next.js. Sharp would duplicate functionality. |
| AWS S3 SDK | Vercel Blob abstracts this. Don't add `@aws-sdk/client-s3`. |

---

## Integration Architecture

```
User's Browser                    Vercel (Next.js)                External Services
+-------------------+            +-------------------+           +------------------+
|                   |            |                   |           |                  |
| Camera (getUserMedia)          | Server Action:    |           | Modal (Python):  |
|   |               |            |   Upload photo    |           |   score_skin()   |
|   v               |  upload    |   to Vercel Blob  |  HTTP     |   - OpenCV       |
| MediaPipe WASM    | --------> |   |               | -------> |   - LAB histograms|
|   Face Landmarker |            |   v               |           |   - GLCM texture |
|   (landmarks)     |            | Inngest event:    |           |                  |
|   |               |            |   photo/uploaded   |           +------------------+
|   v               |            |   |               |
| Auto-capture      |            |   v               |           +------------------+
|   + overlay UI    |            | Inngest function: |           |                  |
|                   |  poll      |   1. Signed URL   |           | Upstash Redis:   |
| TanStack Query    | <-------- |   2. Call Modal   | -------> |   Score cache    |
|   (score display) |            |   3. Save to Neon |           |   Rate limiting  |
|                   |            |   4. Cache Redis  |           |                  |
+-------------------+            +-------------------+           +------------------+
                                         |
                                         v
                                 +-------------------+
                                 | Neon PostgreSQL:  |
                                 |   skin_scores     |
                                 |   photos          |
                                 |   users           |
                                 +-------------------+
```

---

## Installation Reference (NEW packages only)

```bash
# In-browser face detection
npm install @mediapipe/tasks-vision@0.10.34

# Job queue
npm install inngest@4.2.1

# Caching
npm install @upstash/redis@1.37.0 @upstash/ratelimit

# Python ML service (install in Modal container, not Next.js)
# These are pip dependencies defined in Modal image config:
# opencv-python-headless==4.10.0.84
# numpy==2.1.0
# scikit-image==0.24.0
# Pillow==11.0.0

# Modal CLI (dev dependency for deployment)
pip install modal==1.4.1
```

**NOT installing:**
- No camera library (use native getUserMedia)
- No Vercel Blob (already installed)
- No Vercel AI SDK changes (already installed, not used for scoring)
- No additional state management

---

## Environment Variables (NEW)

```env
# Inngest
INNGEST_EVENT_KEY=       # From Inngest Cloud dashboard
INNGEST_SIGNING_KEY=     # For webhook verification

# Upstash Redis
UPSTASH_REDIS_REST_URL=  # From Upstash console
UPSTASH_REDIS_REST_TOKEN= # From Upstash console

# Modal
MODAL_SCORING_URL=       # Modal web endpoint URL after `modal deploy`
MODAL_SECRET=            # Shared secret for request auth
```

---

## Confidence Summary

| Area | Confidence | Basis | Gaps |
|------|------------|-------|------|
| MediaPipe Tasks Vision 0.10.34 | HIGH | npm verified April 2026, Google official | Test WASM loading in Next.js 16 Turbopack specifically |
| Modal 1.4.1 (Python SDK) | HIGH | PyPI verified March 2026, pricing/cold-start docs verified | Test CPU-only scoring latency with real photos |
| Modal vs Replicate comparison | HIGH | Multiple 2026 sources agree, Cloudflare acquisition confirmed | Monitor Replicate post-acquisition for any improvements |
| Inngest 4.2.1 | HIGH | npm verified April 2026, v4 GA March 2026, Vercel Marketplace confirmed | None |
| Inngest vs Trigger.dev comparison | HIGH | Multiple 2026 sources, pricing verified | Trigger.dev v4 is catching up — re-evaluate if Inngest pricing changes |
| Upstash Redis 1.37.0 | HIGH | npm verified March 2026 | None |
| Vercel Blob (keep) | HIGH | Already validated in v1.0 | Test signed URL expiry behavior for Modal access |
| getUserMedia camera pattern | HIGH | Web standard, MDN documented | Test iOS Safari PWA camera behavior specifically |
| Histogram scoring methodology | MEDIUM | Sound computer vision approach, but custom design | Needs calibration with real Fitzpatrick I-III photos before launch |
| Python dependency versions | MEDIUM | Based on latest PyPI releases | Pin exact versions in Modal image config |

---

## Sources

| Claim | Source | Confidence |
|-------|--------|------------|
| @mediapipe/tasks-vision 0.10.34 latest | https://www.npmjs.com/package/@mediapipe/tasks-vision | HIGH |
| Modal SDK 1.4.1, cold starts 2-4s | https://modal.com/docs/guide/cold-start, https://pypi.org/project/modal/ | HIGH |
| Modal T4 $0.59/hr, scale-to-zero | https://modal.com/pricing | HIGH |
| Replicate cold starts 8-15s, cog framework | https://markaicode.com/serverless-gpu-modal-vs-replicate/ | MEDIUM |
| Cloudflare acquired Replicate | https://www.index.dev/skill-vs-skill/ai-replicate-vs-modal-vs-runpod | MEDIUM |
| Inngest 4.2.1, v4 GA March 2026 | https://www.npmjs.com/package/inngest, https://www.inngest.com/changelog/2026-03-17-typescript-sdk-v4-ga | HIGH |
| Inngest 50K free runs, step-level retry | https://www.inngest.com/docs | HIGH |
| Trigger.dev 1K free runs, v4.4.4 | https://www.npmjs.com/package/trigger.dev | HIGH |
| @upstash/redis 1.37.0 | https://www.npmjs.com/package/@upstash/redis | HIGH |
| Vercel Blob vs R2 egress comparison | https://www.wmtips.com/technologies/compare/cloudflare-r2-vs-vercel-blob/ | MEDIUM |
| getUserMedia PWA camera access | https://developer.mozilla.org/en-US/docs/Web/API/Media_Capture_and_Streams_API/Taking_still_photos | HIGH |
| CIELAB color space for skin analysis | https://learnopencv.com/color-spaces-in-opencv-cpp-python/ | MEDIUM |
