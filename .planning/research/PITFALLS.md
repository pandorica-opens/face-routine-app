# Domain Pitfalls: ML Skin Scoring (v2.0 Milestone)

**Domain:** Photo-based skin analysis in a PWA, adding ML scoring to an existing Next.js app
**Researched:** 2026-04-13
**Confidence:** MEDIUM-HIGH (verified via WebKit bug tracker, Google MediaPipe docs, Modal docs, CCPA legal sources, dermatology ML research papers)

**Scope note:** This file covers pitfalls specific to the v2.0 ML skin scoring milestone. The existing PITFALLS.md from v1.0 research remains valid for legal, data model, UX, and monetization pitfalls. This file does not duplicate those — it covers the new risk surface introduced by camera capture, MediaPipe face mesh, photo upload pipelines, Python ML service on Modal, histogram-based scoring, Fitzpatrick bias, and Inngest job queues.

---

## Critical Pitfalls

Mistakes that cause rewrites, user trust destruction, or fundamental feature failure.

### Pitfall 1: iOS Safari PWA Camera — getUserMedia Reliability

**What goes wrong:** getUserMedia works in Safari browser tabs but behaves unpredictably in PWA standalone mode on iOS. Specific failure modes:
- Camera permission prompts fire repeatedly on every navigation or hash change (WebKit Bug #215884)
- Camera stream starts but video element fails to display the feed (WebKit Bug #252465)
- After app returns from background, camera stream is dead and cannot be restarted without full page reload
- On certain iOS versions (notably 17.4.x), camera permissions break entirely across all browsers

**Why it happens:** WebKit's implementation of getUserMedia in standalone PWA mode has been historically buggy. The original "getUserMedia doesn't work in standalone at all" was fixed in iOS 13.4, but secondary issues around permission persistence, stream lifecycle, and background/foreground transitions persist. Apple treats PWA WebRTC as lower priority than native APIs.

**Consequences:** Users install the PWA, try to take their first guided photo, camera appears black or permission dialog loops. First impression is "this app is broken." They uninstall. For a photo-first feature, this is a launch blocker.

**Prevention:**
1. **Dual capture strategy (non-negotiable):** Implement getUserMedia as primary path with `<input type="file" accept="image/*" capture="user">` as automatic fallback. The input element opens iOS native camera reliably regardless of PWA mode. Detect failures with a 3-second timeout on stream attachment.
2. **Avoid hash-based routing in the capture flow.** Use pathname-based routes only for camera screens. Hash changes trigger permission re-prompts on some iOS versions.
3. **Handle background/foreground transitions:** Listen for `visibilitychange` events. When returning from background, tear down and reinitialize the camera stream completely — do not try to reuse the old stream.
4. **Test on physical iOS devices from sprint 1.** Not the simulator. Test on at minimum: iPhone running iOS 17.x and iPhone running iOS 18.x. Test the full flow: open PWA from home screen, navigate to capture, take photo, navigate away, come back, take another photo.
5. **Pin minimum iOS version to 16.4+** (required for Web Push anyway). Document this in onboarding — users on older iOS get a "please update" message, not a broken camera.

**Detection:** Analytics event on camera initialization: track success/failure/fallback-to-input rates by iOS version and standalone vs. browser mode. If fallback rate exceeds 30% on any iOS version, investigate.

**Phase:** Photo capture phase — the very first sprint that touches camera code.

**Confidence:** HIGH — verified via WebKit bug tracker (bugs #185448 resolved, #215884 and #252465 still open as of research date), STRICH knowledge base, Apple Developer Forums.

---

### Pitfall 2: MediaPipe WASM Bundle Bloats Initial Load and Leaks Memory

**What goes wrong:** MediaPipe Face Mesh for web ships as a WASM binary (~4-5MB for the face landmark model) plus the tasks-vision npm package (~860KB). On first load over a mobile connection, users wait 5-15 seconds staring at a blank camera screen while WASM downloads and compiles. After the session, if `.close()` is not called, WASM memory accumulates — repeated capture sessions cause the PWA tab to crash on memory-constrained devices (older iPhones with 3-4GB RAM).

**Why it happens:** MediaPipe's web version runs C++ compiled to WASM. The model files are large ML artifacts. Unlike JavaScript, WASM memory is not garbage collected — the developer must explicitly free resources. Google's own documentation warns: "If you don't free up unused memory, you will find that your web page uses more and more memory over time."

**Consequences:** Slow first capture experience (user waits, gets impatient, gives up). Memory leaks cause crashes on the 3rd or 4th capture session without a page reload. On iOS, Safari kills the tab silently — user sees a white screen with no error.

**Prevention:**
1. **Do NOT bundle the model in the app.** Host the .tflite face mesh model on your CDN (Vercel Edge or R2). Load it at task initialization time via URL, not import. This keeps the main JS bundle under 200KB.
2. **Cache the model in IndexedDB after first download.** Second and subsequent loads should be instant from local cache. Use a versioned cache key so model updates invalidate correctly.
3. **Pre-initialize MediaPipe on the route transition to the capture screen,** not when the camera opens. Show a "Preparing camera..." skeleton while the model loads. Pass a placeholder image through the model after init to warm up inference (Google's recommendation).
4. **Call `.close()` on the FaceLandmarker instance every time the user leaves the capture screen.** Use a React useEffect cleanup or equivalent. Test by running 10 consecutive capture sessions and monitoring memory in Safari Web Inspector.
5. **Use the smallest model variant.** MediaPipe offers multiple face mesh model sizes. For guided overlay (checking face position, not detailed analysis), the lightweight model is sufficient. Reserve the full 478-landmark model for if/when you need detailed zone extraction client-side.
6. **Add a loading progress indicator.** Show bytes downloaded / total so users know the app is working, not frozen.

**Detection:** Track three metrics: (a) time from capture screen mount to "camera ready with overlay," (b) model cache hit rate in IndexedDB, (c) JS heap size before and after capture session via Performance API.

**Phase:** Photo capture phase — architecture decision before any MediaPipe code is written.

**Confidence:** HIGH — verified via Google Developers Blog (MediaPipe dos/donts), MediaPipe GitHub issues #4537 and #4919, DeepWiki MediaPipe web integration docs.

---

### Pitfall 3: Histogram-Based Scoring Is Fragile Across Lighting and Skin Tones

**What goes wrong:** The MVP plan uses histogram-based color/texture analysis (not a trained ML model) for the 4 scores (Clarity, Redness, Smoothness, Radiance). Histograms measure pixel color distributions. The same skin photographed under warm indoor lighting vs. cool daylight vs. fluorescent office light produces dramatically different histograms. A user's "redness score" fluctuates 30-40% based purely on lighting, not actual skin changes. The user takes a photo in the morning (natural light, low redness score) and evening (warm lamp, high redness score) and concludes the app is unreliable.

**Why it happens:** Color histograms have no understanding of illuminant — they measure what the camera sensor recorded, not what the skin actually looks like. Without color constancy correction, the histogram is measuring (skin color x light color x camera white balance), not just skin color. Research confirms: "Color cannot be the only deciding factor due to the variation in skin tone according to different races, and other factors such as the light conditions also affect the results."

**Consequences:** Scores are inconsistent week-to-week, destroying the core value proposition ("track your skin progress"). Users who notice the inconsistency lose trust. Users who don't notice are getting inaccurate data — which is worse for a wellness tool.

**Prevention:**
1. **Reference card calibration.** Ship a printable or on-screen color reference card (a simple gray/white patch). During the guided capture flow, detect the card in the frame and use it to normalize white balance. This is the single most impactful accuracy improvement for histogram-based scoring.
2. **If reference card is too friction-heavy for MVP:** At minimum, detect the lighting conditions using the face mesh region. Extract a forehead or cheek patch that is typically uniform, estimate the dominant illuminant color from that patch, and apply Von Kries or similar chromatic adaptation before computing histograms. This is approximate but reduces variance by 40-60%.
3. **Normalize to the user's own baseline.** Store the first photo's lighting profile as a reference. Express subsequent scores as deltas from baseline, not absolute values. "Your redness is 15% lower than your baseline" is meaningful even if absolute values vary with lighting.
4. **Enforce consistency at capture time.** The guided capture overlay should check lighting quality: reject photos that are too dark (underexposed), too warm (strong yellow cast), or have harsh shadows (directional light). Show "Find better lighting" guidance. This reduces but does not eliminate the problem.
5. **Design the score UI to show confidence/variability.** Display scores with a range ("Redness: 3.2 +/- 0.5") rather than false precision ("Redness: 3.2"). Users understand that measurement has variance.
6. **Plan the upgrade path.** The histogram approach is an MVP scaffold. The inference boundary should be clean: scores come from a `compute_scores(face_zones, metadata) -> ScoreResult` function that can be swapped from histogram to ML model without changing the API contract. Do not let histogram logic leak into the data model or frontend.

**Detection:** Track score variance for the same user across consecutive check-ins. If week-over-week score variance exceeds 25% for users who report "no change" in their self-assessment, the scoring is too noisy.

**Phase:** ML service design phase — scoring algorithm is the first thing to design, before the rest of the pipeline.

**Confidence:** HIGH — verified via multiple dermatology imaging papers (PMC articles on color normalization, skin tone estimation under diverse lighting), and the project's own product spec acknowledging histogram as an MVP approach.

---

### Pitfall 4: Fitzpatrick Skin Type Bias — Scoring Algorithms Fail on Darker Skin

**What goes wrong:** Histogram-based redness detection works by measuring the proportion of red-channel pixels in skin regions. On Fitzpatrick I-III (lighter skin), redness is clearly visible as elevated R-channel values against a lighter baseline. On Fitzpatrick IV-VI (darker skin), the melanin-driven higher baseline R-channel values make redness detection dramatically less sensitive. The "Redness" score becomes meaningless for darker-skinned users — it either flatlines near zero (missing real redness) or saturates near maximum (false alarm on normal melanin levels).

**Why it happens:** Public dermatology datasets are heavily skewed toward lighter skin tones. Research confirms "state-of-the-art algorithms showed significant performance decreases on darker skin types compared to lighter skin types." Histogram thresholds calibrated on Fitzpatrick I-III data fail on IV-VI. This is not a theoretical concern — it is a documented, measured phenomenon.

**Consequences:** Founding Contributors (Fitzpatrick IV-VI users who explicitly signed up to help build coverage) receive useless or actively misleading scores. This violates the trust relationship with your most engaged early users. If discovered publicly, it becomes a PR and trust crisis for a health-adjacent app.

**Prevention:**
1. **Fitzpatrick-stratified scoring from day one.** Do not use a single set of histogram thresholds for all skin tones. At minimum, use three threshold profiles: I-II (very light to light), III-IV (medium), V-VI (dark to very dark). The user's self-reported Fitzpatrick type from onboarding selects the profile.
2. **Use the Monk Skin Tone Scale (10 tones) instead of Fitzpatrick (6 types) in onboarding.** Research shows Monk is more inclusive and better represents the global spectrum. Map Monk selections to scoring profiles internally.
3. **For Founding Contributors (Fitz IV-VI), be transparent about accuracy limitations.** The onboarding flow should say: "Your scores may be less accurate initially. Your check-ins help us improve accuracy for all skin tones." Frame it as contribution, not a broken feature.
4. **Validate scores against self-reported assessments.** After each check-in, ask Founding Contributors: "Does this redness score match what you see?" Use disagreement data to recalibrate thresholds. This is your feedback loop for improving IV-VI accuracy.
5. **Consider L*a*b* color space instead of RGB for redness.** The a* channel in CIELAB represents green-red independent of luminance, making it more robust across skin tones than raw R-channel analysis. This is a meaningful improvement with minimal engineering cost.
6. **Do not launch "Radiance" or "Clarity" scores for Fitz V-VI until validated.** These scores are even more sensitive to melanin-level baseline assumptions than redness. It may be better to show 2 validated scores than 4 inaccurate ones.

**Detection:** Segment all scoring metrics by Fitzpatrick group. If score distributions for Fitz V-VI are significantly different (clustered at extremes or flat), the algorithm is biased. Run this analysis monthly.

**Phase:** Scoring algorithm design phase — cannot be deferred. The threshold profiles must exist before any score is shown to a user.

**Confidence:** HIGH — verified via multiple 2025 dermatology ML papers (Springer, PMC, Wiley JCD), the TrueSkin dataset research, and ACM research on Monk vs Fitzpatrick scale inclusivity.

---

### Pitfall 5: Modal Serverless GPU Cold Starts Kill the User Experience

**What goes wrong:** User takes a guided photo, upload succeeds, Inngest fires the scoring job, the job calls Modal to run the Python ML service. Modal's container is cold (no recent requests). Cold start takes 15-60 seconds while the container image downloads, Python initializes, and model weights load into memory. The user is staring at "Processing your photo..." for over a minute. Some users close the app assuming it is broken. Worse: if the Inngest job has a 30-second timeout configured to match Vercel's limits, the job times out and fails silently.

**Why it happens:** Serverless GPU platforms scale to zero by design. The first request after idle spins up a fresh container. For ML workloads, this includes loading model files (potentially hundreds of MB) into GPU memory. Modal's documentation acknowledges cold starts "from a few seconds for simple workloads to over a minute for large model deployments."

**Consequences:** Inconsistent and slow scoring feedback. Users who check in during off-peak hours (when containers have scaled to zero) get the worst experience. The weekly check-in cadence means most requests hit cold containers because there is a 7-day gap between each user's requests.

**Prevention:**
1. **Keep a warm container running during peak hours.** Modal supports `keep_warm=1` to maintain at least one container. For MVP traffic, one warm container handles all requests. Cost: ~$0.50-2/hour for a basic GPU. Schedule warm hours to match US user check-in patterns (7-9am, 7-10pm ET/PT).
2. **Use Modal's GPU memory snapshots (alpha as of 2025).** These capture model weights in VRAM, eliminating the model-load portion of cold start. Cold start drops from 30-60s to 3-8s.
3. **Design the UX for async processing, not sync.** The capture flow should return immediately with "Photo received! We'll have your scores ready in a few minutes." Send a push notification when scores are ready. Do NOT show a loading spinner that blocks the user for 30+ seconds.
4. **Set Inngest job timeout to 120 seconds minimum** (not Vercel's 10-second default). Inngest jobs run independently of the HTTP response — they are not constrained by Vercel's function timeout. Configure explicit `timeoutSeconds` on the Inngest function.
5. **Implement a health check ping.** Before showing the capture screen, fire a lightweight ping to the Modal endpoint. If it returns within 2 seconds, the container is warm — show "Scores ready in ~30 seconds" after capture. If it times out, show "Scores ready in a few minutes" and handle async.
6. **For histogram-based MVP scoring, evaluate whether GPU is even needed.** Histogram computation is CPU-bound, not GPU-bound. If the scoring algorithm is purely histogram-based (no neural network), run it on Modal's CPU-only containers. Cold start drops to 2-5 seconds. Reserve GPU containers for when you upgrade to a real ML model.

**Detection:** Track p50, p95, and p99 latency for the full pipeline: upload complete -> scores available. Alert if p95 exceeds 120 seconds.

**Phase:** ML service architecture phase — the warm container strategy and async UX must be designed before building the pipeline.

**Confidence:** HIGH — verified via Modal docs, RunPod comparison articles, Inngest timeout documentation.

---

## Moderate Pitfalls

### Pitfall 6: Photo Upload Fails Silently on Mobile Networks

**What goes wrong:** User takes a guided selfie (2-5MB raw from modern phone cameras). Upload starts over a spotty mobile connection. Connection drops mid-upload. The upload fails silently — no retry, no error message. User thinks the photo was submitted and waits for scores that never arrive. Or: the upload retries from the beginning, doubling data usage on a metered connection.

**Prevention:**
1. **Compress client-side before upload.** Use canvas to resize to 1200px max dimension at 80% JPEG quality. Target file size: 200-400KB. This is sufficient for histogram-based analysis and reduces upload time by 5-10x.
2. **Implement chunked upload with retry.** Use the TUS protocol (via `tus-js-client`) or at minimum: split the upload into chunks, track which chunks succeeded, retry only failed chunks. For 200-400KB compressed photos, a single-request upload with 3 automatic retries is acceptable at MVP.
3. **Show upload progress.** A progress bar with percentage, not a spinner. If upload stalls for 10+ seconds, show "Poor connection — retrying..." message.
4. **Queue failed uploads for retry.** Store the photo in IndexedDB if upload fails. Retry on next app open or when connection improves. Show a "1 photo pending upload" badge so the user knows.
5. **Never lose the photo.** The cardinal rule: if the user took the photo, it must eventually reach the server. Losing a weekly check-in photo because of a network blip is unacceptable in a progress-tracking app.

**Phase:** Photo upload pipeline phase.

**Confidence:** HIGH — standard mobile web reliability patterns, verified via TUS protocol docs and Uploadcare engineering blog.

---

### Pitfall 7: Inngest Job Queue — Failed Jobs Disappear Without Alerting

**What goes wrong:** The Inngest function that calls Modal for scoring fails (Modal timeout, transient error, malformed image). Inngest retries 3 times per default config. All retries fail (e.g., the image is corrupted). The job enters a "failed" state in Inngest's dashboard. Nobody checks the dashboard. The user never receives their scores. No alert fires. The user wonders why the app is broken.

**Prevention:**
1. **Configure explicit retry policy on the Inngest function.** Default 3 retries with exponential backoff is fine for transient errors. For the photo scoring function specifically, set `retries: 5` with `backoff: "exponential"` and initial delay of 10 seconds. Modal cold starts are the most common transient failure.
2. **Implement a dead letter handler.** After all retries are exhausted, fire a separate Inngest event (`scoring/failed`) that: (a) sends an alert to your monitoring channel (PostHog event + Slack/email), (b) updates the check-in record in the database with status "scoring_failed", (c) notifies the user: "We couldn't process your photo. Please try again."
3. **Add a timeout on the scoring step.** Use Inngest's `step.run()` with a timeout. If Modal doesn't respond in 90 seconds, the step fails and retries with a fresh container.
4. **Build an admin view** (even a simple API endpoint) that returns all check-ins with status "scoring_failed" in the last 7 days. Check it weekly.
5. **Separate upload success from scoring success in the UX.** "Photo uploaded successfully" should appear immediately. "Scores available" is a separate state. The user should always know their photo was received even if scoring fails.

**Phase:** Job queue architecture phase — retry and dead letter patterns before the first job is deployed.

**Confidence:** HIGH — verified via Inngest docs on step-level retries, timeout handling, and Next.js integration patterns.

---

### Pitfall 8: Next.js to Modal Communication — Webhook Reliability

**What goes wrong:** The architecture is: Next.js API route -> Inngest event -> Inngest function -> Modal HTTP endpoint -> Modal returns scores -> Inngest function writes to DB. The Modal call is synchronous within the Inngest function. If Modal is slow (cold start), the Inngest function consumes its full timeout waiting. If the Inngest function runs on Vercel, Vercel's max function duration (60s on Pro, 10s on Hobby) may kill the function before Modal responds.

**Prevention:**
1. **Inngest functions are NOT constrained by Vercel's timeout.** Inngest calls your function via HTTP but manages the execution lifecycle independently. However, each invocation of your function IS constrained by Vercel's timeout. Use Inngest's step-based architecture: `step.run("call-modal", ...)` — if the step times out, Inngest retries just that step, not the whole function.
2. **Set `maxDuration` on the Inngest API route.** In `app/api/inngest/route.ts`, configure the Vercel function to use the maximum available duration for your plan. On Pro: `export const maxDuration = 60`.
3. **Consider async Modal calls for slow operations.** Instead of a synchronous HTTP call to Modal that blocks the Inngest step, have Modal accept the job and return immediately with a job ID. Poll or use a webhook callback from Modal to Inngest when complete. This decouples the two systems' timeouts.
4. **Environment-specific configuration.** Use `MODAL_ENDPOINT_URL` as an environment variable, not hardcoded. Staging Modal endpoint should be separate from production, with independent warm container budgets.
5. **Verify authentication between services.** Modal endpoints should require a shared secret or JWT. Do not expose the ML service endpoint without auth — it is a compute-cost attack surface.

**Phase:** ML service integration phase — the communication pattern must be designed before the first end-to-end test.

**Confidence:** MEDIUM-HIGH — synthesized from Inngest docs on step durability, Vercel function timeout docs, and Next.js API patterns. The specific Modal webhook callback pattern needs validation against Modal's current API.

---

### Pitfall 9: Score Consistency — Same Face, Different Scores Each Time

**What goes wrong:** Beyond lighting (covered in Pitfall 3), other factors cause score inconsistency: (a) slight differences in face angle between captures, (b) distance from camera varying (face appears larger/smaller), (c) camera auto-exposure and white balance differing between sessions, (d) different cameras on different devices (front camera quality varies wildly between phone models). A user takes two photos 5 minutes apart and gets meaningfully different scores. They conclude the scoring is random.

**Prevention:**
1. **Guided capture with strict constraints.** The MediaPipe face mesh overlay should enforce: face centered within an oval guide, face fills 60-80% of the frame (distance control), face angle within 10 degrees of frontal, both eyes and mouth fully visible. Auto-capture only when all constraints are met for 1+ seconds.
2. **Store capture metadata with every photo.** Record: device model, camera (front/back), estimated face distance (from face mesh landmarks), estimated face angle, estimated lighting (ambient light sensor if available, otherwise from image analysis). Use this metadata to flag inconsistent comparison pairs.
3. **When displaying week-over-week comparisons, warn if conditions differ significantly.** "This week's photo was taken in different lighting than last week. Scores may vary." This manages expectations without hiding the data.
4. **Camera normalization.** Request specific camera constraints: `{ facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }`. Do not accept rear camera for face photos. Standardize resolution to reduce one variable.
5. **Never compare scores across different devices.** If the user switches phones, treat the first photo on the new device as a new baseline. Document this in the UX.

**Phase:** Photo capture UX phase and scoring algorithm phase — both must coordinate.

**Confidence:** HIGH — standard computer vision capture normalization practices.

---

### Pitfall 10: CCPA Biometric Data — Photos Trigger Enhanced Obligations

**What goes wrong:** Facial photos used for skin analysis constitute biometric information under CCPA (California Consumer Privacy Act). This is not the general "personal information" category — biometric data has enhanced protections. Specifically: photos from which facial geometry can be extracted (which MediaPipe does) are biometric identifiers. Failure to implement reasonable security for biometric data exposes the company to statutory damages of $100-$750 per consumer per incident. A data breach involving biometric data is significantly more expensive than one involving only email/password data.

**Why it happens:** Teams think "CCPA biometric" means fingerprint scanners or facial recognition for access control. The definition is broader: "physiological characteristics that can be used to establish individual identity." Face geometry extracted by MediaPipe for zone segmentation qualifies. The PROJECT.md specifies US market, CCPA compliance — this is directly in scope.

**Prevention:**
1. **Add biometric data to your CCPA privacy disclosures.** The privacy policy must specifically list that you collect "biometric information including facial imagery and facial geometry" and state the purpose (skin health tracking, not identification).
2. **Provide a separate notice at collection time.** Before the first photo capture, display a clear notice: "This feature captures and analyzes your facial photo to generate skin health scores. Facial geometry data is used to identify skin zones. Your photos are encrypted and stored securely. You can delete all photos at any time."
3. **Implement "right to delete" that actually deletes.** When a user requests deletion: delete the photo blob from storage, delete the extracted face zone images, delete the computed scores, delete any cached face mesh data. Soft-delete is not sufficient for biometric data.
4. **Encrypt photos at rest.** Use server-side encryption on Vercel Blob or R2, plus consider application-level encryption with per-user keys for defense in depth. Document the encryption approach for compliance purposes.
5. **Never process photos on third-party APIs without a Data Processing Agreement.** If Modal processes photos, review Modal's DPA and terms for biometric data. If using any external vision API in the future, verify their terms explicitly permit health-adjacent biometric processing.
6. **Minimize retention.** Do not store raw photos longer than necessary. Once scores are computed and the user has viewed the check-in, offer to keep only the thumbnail (downscaled, face geometry stripped) for visual timeline. Full resolution can be deleted after 30 days unless the user opts to keep it.

**Phase:** Photo capture and storage phase — the consent notice must be implemented before the first photo is captured in production.

**Confidence:** HIGH — verified via CCPA text, Clarip analysis, TermsFeed biometrics guide, and Blank Rome legal analysis.

---

## Minor Pitfalls

### Pitfall 11: MediaPipe Face Mesh Fails on Non-Standard Faces

**What goes wrong:** MediaPipe's face landmarker fails or produces inaccurate landmarks on: faces with heavy makeup (especially around eyes), faces wearing glasses (reflections confuse mesh), faces with significant facial hair, faces with certain skin conditions (heavy cystic acne can distort landmark detection). The guided capture overlay says "face not detected" when the user's face is clearly visible.

**Prevention:**
- Test face mesh detection with diverse faces including makeup, glasses, beards, and visible skin conditions. These are your actual users.
- When face detection fails, fall back gracefully: allow manual photo submission without the guided overlay. Compute scores on approximate face regions using a simpler heuristic (center-crop the image at standard face proportions).
- Show a helpful message: "Having trouble detecting your face? Try removing glasses or pulling back hair from your forehead."

**Phase:** Photo capture phase — edge case handling.

---

### Pitfall 12: Python ML Service Dependency Creates Deployment Coupling

**What goes wrong:** The Next.js app deploys independently to Vercel. The Python ML service deploys independently to Modal. A scoring algorithm change in the Python service expects a new field in the request payload. The Python service deploys first. All in-flight Inngest jobs from the old Next.js version send the old payload format. Scores fail until Next.js catches up.

**Prevention:**
- Version the ML service API. Use `/v1/score` and `/v2/score` endpoints. The Next.js app always calls a specific version. Old versions remain available for a deprecation period.
- Deploy Next.js first (sending new fields), then deploy the Python service that requires them. Document the deploy order.
- Include a `api_version` field in every request. The Python service validates it and returns a clear error ("unsupported API version") rather than a cryptic 500.

**Phase:** ML service integration phase — API contract design.

---

### Pitfall 13: Score Display Precision Creates False Confidence

**What goes wrong:** The histogram algorithm produces a float (0.0 to 1.0). The frontend displays "Redness: 7.34 / 10." The two decimal places imply a precision the algorithm does not have. The user sees their score go from 7.34 to 7.41 and worries their skin got worse, when the difference is well within noise.

**Prevention:**
- Display scores as whole numbers or half-points only: "Redness: 7 / 10" or "7.5 / 10."
- Frame changes with significance thresholds: only highlight a score change as meaningful if it exceeds 1 point. Changes under 1 point get "Stable" label, not a red/green delta arrow.
- In the database, store the full-precision float. Round only at display time.

**Phase:** Home screen redesign phase — score display component design.

---

### Pitfall 14: Onboarding Photo Capture Is High Friction at the Wrong Moment

**What goes wrong:** The updated onboarding flow adds a first photo capture after quiz completion. Users have just spent 2-3 minutes on the quiz. Now they are asked to grant camera permission, wait for MediaPipe to load, position their face in the overlay, and hold still for auto-capture. Many users are not in a well-lit environment (they are on the couch, in bed, on the subway). The photo quality is poor. The first scores are bad. Or the user skips the photo entirely because it is too much friction at signup.

**Prevention:**
- Make the onboarding photo capture optional with strong encouragement, not required. "Take your first photo now for the best experience, or do it later."
- If skipped, show the home screen with empty score tiles and a prominent "Take your first check-in photo" CTA. Do not block the user from seeing the app.
- Pre-download the MediaPipe model during the quiz flow (in the background) so it is cached by the time the user reaches the capture screen. Zero visible loading.
- Show lighting guidance: "Find a well-lit spot near a window" with a visual example before opening the camera.

**Phase:** Updated onboarding phase.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation | Severity |
|---|---|---|---|
| Photo capture UX | iOS Safari camera black screen in PWA standalone | Dual capture strategy with input fallback | Critical |
| MediaPipe integration | Bundle size and memory leaks | CDN-hosted model, IndexedDB cache, .close() cleanup | Critical |
| Scoring algorithm | Lighting-dependent score variance | Reference normalization, delta-from-baseline scoring | Critical |
| Scoring algorithm | Fitzpatrick bias on darker skin | Stratified thresholds, Monk scale, transparent limitations | Critical |
| Modal ML service | Cold start latency on weekly cadence | Warm containers during peak hours, async UX | Critical |
| Photo upload | Silent failure on mobile networks | Client-side compression, retry with progress UI | Moderate |
| Inngest job queue | Failed jobs with no alerting | Dead letter handler, explicit retry policy, user notification | Moderate |
| Next.js + Modal integration | Timeout mismatch between Vercel and Modal | Step-based Inngest functions, async Modal calls | Moderate |
| Score display | False precision in UI | Whole-number display, significance thresholds | Minor |
| Onboarding | High friction first photo capture | Optional with encouragement, pre-cached model | Minor |
| CCPA compliance | Biometric data enhanced obligations | Explicit consent notice, right to delete, encryption | Critical |
| Deployment | Python/Next.js version coupling | Versioned API endpoints, deploy order documentation | Minor |

---

## Integration Risk Map: Next.js + Python ML Service

The v2.0 architecture introduces a distributed system where none existed before. The primary integration risks:

```
Next.js (Vercel) --> Inngest (managed) --> Modal (Python GPU)
     |                    |                      |
     |                    |                      +-- Cold start risk
     |                    +-- Retry/timeout config
     +-- Vercel function timeout (10-60s)

Data flow:
1. User takes photo (client) --> compressed upload --> Vercel Blob/R2
2. Upload complete --> Inngest event fired
3. Inngest function --> fetch photo from storage --> POST to Modal
4. Modal: face zone extraction --> histogram scoring --> return scores
5. Inngest function --> write scores to Neon DB
6. Client polls or receives push --> displays scores
```

**Critical integration points:**
- Steps 2-3: Inngest must be configured to handle Vercel's timeout independently
- Step 3-4: Modal cold start is the single biggest latency contributor
- Step 4: Photo must be accessible to Modal (signed URL from Vercel Blob, not the raw blob)
- Step 5: Score write must be idempotent (retry safety)
- Step 6: Client must handle the async gap gracefully

**Recommendation:** Build the integration in this order:
1. Upload pipeline (client -> storage) — testable independently
2. Inngest function skeleton with mock scoring — validates job queue patterns
3. Modal service with health check endpoint — validates deployment and auth
4. End-to-end integration — connects all pieces
5. Add MediaPipe guided capture last — it is the most complex client piece but independent of the backend pipeline

---

**Sources:**
- WebKit Bug Tracker: bugs #185448, #215884, #252465
- STRICH Knowledge Base: Camera Access Issues in iOS PWA
- Google Developers Blog: 7 Dos and Don'ts of MediaPipe on Web
- MediaPipe GitHub Issues: #4537 (bundle size), #4919 (WASM optimization)
- Modal Documentation: GPU memory snapshots, keep_warm, cold start
- Inngest Blog: How to Solve Next.js Timeouts
- Inngest Documentation: Step-level retries, timeouts, durability
- PMC/NIH: Skin Tone Estimation under Diverse Lighting Conditions
- PMC/NIH: Transforming Skin Quality Evaluation with AI
- Springer: Automated Detection and Severity Grading of Facial Discoloration
- ACM: Which Skin Tone Measures Are the Most Inclusive?
- Wiley JCD: AI Predicts Fitzpatrick Skin Type from Face Photographs
- CCPA/Clarip: Biometric Information under CCPA
- TermsFeed: Biometrics and the CCPA
- Blank Rome: CCPA Impact on Biometric Privacy Landscape
- TUS Protocol: Resumable Uploads for HTTP
