# Project Research Summary

**Project:** Glowify v2.0 — ML Skin Scoring Pipeline
**Domain:** Photo-based skin analysis integrated into existing skincare PWA
**Researched:** 2026-04-13
**Confidence:** MEDIUM-HIGH

## Executive Summary

Glowify v2.0 adds a photo-based skin scoring pipeline to the existing skincare PWA. The architecture is a distributed system spanning three runtimes: client-side face detection via MediaPipe WASM in the browser, async job orchestration via Inngest on Vercel, and histogram-based skin scoring via a Python service on Modal. The recommended approach avoids GPU costs entirely for MVP — histogram analysis (OpenCV + scikit-image in CIELAB color space) runs on CPU-only Modal containers at roughly $0.40/month for 1000 weekly users. This is a deliberate MVP scaffold; the scoring interface is designed to be swappable for a real ML model later without changing the data model or frontend.

The critical path is: MediaPipe face detection setup, guided camera capture UI, photo upload pipeline, Inngest async orchestration, Modal scoring service, score display, and home screen redesign. The stack additions are lean — only three new npm packages (MediaPipe Tasks Vision, Inngest, Upstash Redis) and a standalone Python service on Modal. Everything else builds on the existing v1.0 stack (Next.js 16.2, Neon, Vercel Blob, Serwist, PostHog).

The top risks are iOS Safari camera reliability in PWA standalone mode (requires a dual capture fallback strategy from day one), histogram scoring fragility across lighting conditions and skin tones (requires Fitzpatrick-stratified thresholds and delta-from-baseline scoring), and CCPA biometric data obligations triggered by facial photo collection (requires explicit consent notice before the first photo capture). The scoring methodology itself is MEDIUM confidence — it is sound computer vision but custom-designed, not a published validated approach, and will need calibration against real user photos before launch.

## Key Findings

### Recommended Stack

Three new client-side/server-side packages plus a standalone Python ML service. No changes to the existing v1.0 stack.

**Core technologies:**
- **MediaPipe Tasks Vision (WASM)**: Client-side face landmark detection — runs at 30+ FPS in-browser, provides 478 face landmarks for zone extraction and guided capture overlay, no server round-trip needed
- **Inngest**: Durable async job orchestration — step-level retry (only retry the failed step, not the whole pipeline), 50K free runs/month, single Next.js route handler, native Vercel integration
- **Modal (Python)**: Serverless compute for the scoring service — CPU-only containers at $0.03/hr, 2-4s cold starts, decorator-based deployment of custom Python code (not model hosting like Replicate)
- **Upstash Redis**: Serverless Redis for score caching and rate limiting — HTTP-based (no persistent connections), pay-per-request, cache latest scores to avoid DB reads on every home screen load
- **Vercel Blob (keep existing)**: Photo storage — already validated in v1.0, signed URL support for Modal to download photos directly

**Key rejection:** Replicate rejected in favor of Modal (Replicate is model-hosting, not custom code hosting; Cloudflare acquisition adds vendor risk; 4x worse cold starts). Trigger.dev rejected in favor of Inngest (50x fewer free runs; no step-level retry).

### Expected Features

**Must have (table stakes):**
- Face oval overlay with real-time positioning feedback during capture
- Lighting quality check before photo acceptance
- Auto-capture with manual fallback (hands-free shutter)
- 4 numeric scores (Clarity, Redness, Smoothness, Radiance) on 0-100 scale with color-coded labels
- Glow Score composite with weekly trend delta
- Photo-to-score processing feedback (loading state, push notification on completion)
- Score history trend graph
- Wellness disclaimer near all score displays

**Should have (differentiators):**
- Redness zone map — per-zone severity visualized on a face diagram (screenshot-worthy, no competitor does this)
- Glow Score as unified composite — the "Oura Readiness Score" of skin health
- Fitzpatrick type selection with Founding Contributors flow for Fitz IV-VI
- Confidence-aware score messaging ("scores become more reliable after 4+ weeks")
- Weekly cadence (not daily) — a deliberate product opinion against competitor anxiety-inducing daily scanning

**Defer (v2.1+):**
- Fine lines trend with age-adjusted percentile — requires reliable texture analysis that histogram approach may not deliver
- Score-to-routine correlation engine — requires 6+ weeks of data; design the schema to support it now, build the feature later
- Before/after photo comparison — needs lighting normalization the MVP may not yet deliver

**Anti-features (explicitly do NOT build):**
- Daily photo check-ins, AI-generated diagnosis, skin age estimation, social sharing, gamification (streaks/badges), real-time score display during capture

### Architecture Approach

The system adds three new external services (Inngest, Modal, Upstash Redis) to the existing Vercel + Neon architecture. The data flow is: camera capture with client-side MediaPipe face detection, upload compressed photo to Vercel Blob, emit Inngest event, Inngest orchestrates a 4-step durable pipeline (validate photo, call Modal for scoring, save scores to Neon, cache in Redis), client polls for completion. Two new database tables (checkin, checkin_score) with a clean status machine (uploading, uploaded, processing, scored, failed). The existing photoEntry table is not retrofitted — new scoring pipeline uses dedicated tables.

**Major components:**
1. **Camera UI + MediaPipe WASM** — Client-side face detection, guided capture with oval overlay, auto-capture when conditions met
2. **Upload API** — Auth, create checkin record, store photo in Vercel Blob, emit Inngest event, return immediately
3. **Inngest pipeline (process-checkin)** — 4 independently retryable steps: validate, call Modal, store scores, update cache
4. **Modal Python service** — Download photo via signed URL, extract face zones, compute CIELAB histogram scores, return JSON
5. **Score APIs** — Redis-cached latest scores for home screen, paginated history, checkin status polling
6. **Home screen redesign** — Glow Score hero, 4 score tiles, trend deltas, check-in CTA

### Critical Pitfalls

1. **iOS Safari camera in PWA standalone mode** — getUserMedia is unreliable in standalone PWA on iOS (permission loops, black screens, background/foreground stream death). Mitigation: implement `<input type="file" capture="user">` as automatic fallback from day one. Test on physical iOS devices from sprint 1.

2. **Histogram scoring fragility across lighting and skin tones** — Same skin under different lighting produces 30-40% score variance. Mitigation: enforce lighting quality at capture time, normalize scores as deltas from user's own baseline, use CIELAB a* channel (not raw RGB) for redness, plan the upgrade path to ML model scoring.

3. **Fitzpatrick bias on darker skin** — Redness detection fails on Fitz IV-VI due to melanin baseline. Mitigation: Fitzpatrick-stratified scoring thresholds from day one (minimum 3 profiles: I-II, III-IV, V-VI), transparent accuracy limitations for Founding Contributors, validate with self-reported assessments.

4. **Modal cold starts on weekly cadence** — 7-day gap between user requests means containers are always cold. Mitigation: use CPU-only containers (2-4s cold start, not 15-60s GPU cold start), keep_warm=1 during peak hours, design UX for async processing with push notification.

5. **CCPA biometric data obligations** — Facial photos with extracted geometry are biometric identifiers under CCPA. Mitigation: explicit consent notice before first photo capture, biometric data listed in privacy policy, real deletion (not soft-delete) on user request, Modal DPA review.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Infrastructure and Schema
**Rationale:** All subsequent phases depend on the new database tables, Inngest setup, Redis caching layer, and profile extensions. Zero user-facing work but unblocks everything else.
**Delivers:** checkin + checkinScore tables, Inngest client + serve handler, Upstash Redis utility, profile schema extensions (fitzpatrickType, birthYear, skinConcerns)
**Addresses:** Layer 0 + Layer 1 from Architecture build order
**Avoids:** None directly, but establishes the idempotent status machine pattern that prevents Pitfall 7 (failed jobs disappearing)

### Phase 2: Guided Photo Capture
**Rationale:** The capture UI is the entry point for the entire feature set and contains the highest-risk client-side integration (MediaPipe WASM + iOS Safari camera). Must be validated early.
**Delivers:** Camera capture with face oval overlay, positioning feedback, lighting check, auto-capture with manual fallback, dual capture strategy for iOS PWA, client-side photo compression
**Addresses:** Table stakes features (oval overlay, positioning feedback, lighting check, auto-capture)
**Avoids:** Pitfall 1 (iOS camera reliability), Pitfall 2 (MediaPipe bundle bloat and memory leaks), Pitfall 11 (face mesh failures on non-standard faces)

### Phase 3: Upload Pipeline and Async Orchestration
**Rationale:** Connects the capture UI to the backend. Must work before scoring can be tested end-to-end. The Inngest pipeline pattern is the backbone of the entire async flow.
**Delivers:** POST /api/checkin/upload, Inngest process-checkin function (with mock scoring initially), photo upload with retry and progress, checkin status polling
**Addresses:** Photo-to-score processing feedback (table stakes), upload reliability
**Avoids:** Pitfall 6 (silent upload failure), Pitfall 7 (failed jobs with no alerting), Pitfall 8 (timeout mismatches)

### Phase 4: Modal ML Scoring Service
**Rationale:** Can be built in parallel with Phase 2-3 by a different developer. The Python service is fully independent — tested with static images before integration.
**Delivers:** Modal Python service with CIELAB histogram scoring, Fitzpatrick-stratified thresholds, 4 primary scores + Glow Score, versioned API endpoint
**Addresses:** 4 primary scores, Glow Score composite, Fitzpatrick normalization
**Avoids:** Pitfall 3 (lighting fragility — via CIELAB and baseline normalization), Pitfall 4 (Fitzpatrick bias — via stratified thresholds), Pitfall 5 (cold starts — via CPU-only containers), Pitfall 12 (deployment coupling — via versioned endpoints)

### Phase 5: Score Display and Home Screen
**Rationale:** Depends on working scores from Phase 4. This is the "new front door" of the app — high design effort, moderate engineering.
**Delivers:** Score tiles with labels and colors, Glow Score hero display, weekly trend deltas, score history graph, confidence-aware messaging, wellness disclaimer
**Addresses:** All score display table stakes, confidence-aware messaging differentiator, weekly trend direction
**Avoids:** Pitfall 13 (false precision — via whole-number display with significance thresholds)

### Phase 6: Onboarding Updates and Polish
**Rationale:** Depends on all prior phases being stable. Adds Fitzpatrick selection, birth year, skin concerns, optional first photo capture, Founding Contributors flow, redness zone map.
**Delivers:** Updated onboarding flow, Founding Contributors consent, redness zone map (if feasible), weekly check-in push reminders, error handling and retry UX
**Addresses:** Differentiators (Fitzpatrick selection, Founding Contributors, redness zone map), weekly cadence reminder
**Avoids:** Pitfall 14 (onboarding friction — via optional photo capture), Pitfall 10 (CCPA biometrics — consent notice before first capture)

### Phase Ordering Rationale

- Infrastructure first because every other phase imports from the schema and utility layers
- Photo capture before upload pipeline because the capture UI is the highest-risk client integration and needs early validation on physical iOS devices
- Upload pipeline before scoring because the Inngest orchestration pattern must work with mock scores before real ML is plugged in
- ML scoring service in parallel with capture/upload phases — fully independent Python service tested with static images
- Score display after scoring because it consumes real data; designing the UI before scores exist leads to redesign when real score distributions are understood
- Onboarding last because it touches the most surface area and benefits from all prior phases being stable

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Guided Photo Capture):** iOS Safari PWA camera behavior requires physical device testing. MediaPipe WASM loading in Next.js 16 Turbopack needs validation. Complex client integration.
- **Phase 4 (Modal ML Scoring):** Histogram scoring methodology is custom design (MEDIUM confidence). Fitzpatrick-stratified thresholds need calibration with real photos. Scoring accuracy is the central product risk.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Infrastructure):** Standard Drizzle migrations, Inngest setup, Redis utility — well-documented patterns
- **Phase 3 (Upload Pipeline):** Standard Inngest step functions, Vercel Blob upload, polling pattern — all have official docs and examples
- **Phase 5 (Score Display):** Standard React component work with Recharts (already in stack), color system, responsive layout

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All packages verified on npm/PyPI with April 2026 releases. Modal vs Replicate and Inngest vs Trigger.dev comparisons well-sourced. |
| Features | MEDIUM-HIGH | Strong competitor analysis (SkinPal, Derma AI, Oura, Whoop). Feature priorities are opinionated and well-reasoned. Fine lines trend feasibility is uncertain. |
| Architecture | HIGH | Core integration patterns verified via official Inngest, Modal, and MediaPipe docs. Build order is dependency-driven. File structure is concrete. |
| Pitfalls | HIGH | Critical pitfalls verified via WebKit bug tracker, dermatology ML research papers, CCPA legal sources. iOS Safari camera issues are documented and real. |

**Overall confidence:** MEDIUM-HIGH

The weakest link is the histogram-based scoring methodology itself. The stack, architecture, and pitfalls are well-researched and verified. The scoring algorithm is sound computer vision but is a custom design that has not been validated against real user photos. It will work as an MVP scaffold but will need calibration and likely replacement with a trained model for production accuracy.

### Gaps to Address

- **Scoring accuracy calibration:** Histogram-based scoring needs testing against real Fitzpatrick I-VI photos before launch. Plan a calibration sprint with test photos.
- **MediaPipe + Turbopack compatibility:** WASM loading in Next.js 16.2 with Turbopack has not been verified. Test early in Phase 2.
- **Modal DPA for biometric data:** Review Modal's Data Processing Agreement for compliance with CCPA biometric data handling before processing photos in production.
- **iOS Safari camera on iOS 18.x:** WebKit bugs #215884 and #252465 are still open. Behavior on latest iOS needs physical device testing.
- **Fine lines texture analysis feasibility:** Histogram-based approach may not deliver reliable texture signal from phone cameras. Evaluate during Phase 4; defer the feature to v3 if needed.
- **Redness zone map complexity:** Per-zone extraction accuracy depends on MediaPipe landmark precision at zone boundaries (forehead/chin). May need to simplify to 3 zones instead of 5.

## Sources

### Primary (HIGH confidence)
- npm registry — @mediapipe/tasks-vision 0.10.34, inngest 4.2.1, @upstash/redis 1.37.0 package verification
- PyPI — modal 1.4.1 package verification
- Modal docs (modal.com/docs) — cold start behavior, pricing, web endpoints, keep_warm
- Inngest docs (inngest.com/docs) — step-level retry, Next.js integration, timeout handling
- MediaPipe AI Edge docs (ai.google.dev/edge/mediapipe) — WASM face landmarker, web integration
- WebKit Bug Tracker — bugs #185448, #215884, #252465 (iOS Safari camera in PWA)
- MDN Web Docs — getUserMedia, Media Capture API
- Vercel docs — Blob server uploads, function timeouts
- CCPA legal sources — Clarip, TermsFeed, Blank Rome biometric data analysis

### Secondary (MEDIUM confidence)
- Oura app redesign blog — score display UI patterns, color signaling
- Innovatrics DOT docs — auto-capture UX, guided face capture flow
- SkinPal, Derma AI, haut.ai — competitor feature analysis
- Dermatology ML papers (PMC/NIH, Springer) — skin tone estimation, Fitzpatrick bias in algorithms
- ACM research — Monk vs Fitzpatrick scale inclusivity

### Tertiary (needs validation)
- Histogram-based scoring methodology — custom design combining CIELAB color analysis and GLCM texture features. Sound approach but unvalidated against real user data.
- Replicate acquisition by Cloudflare — sourced from secondary comparison articles, not official announcement

---
*Research completed: 2026-04-13*
*Ready for roadmap: yes*
