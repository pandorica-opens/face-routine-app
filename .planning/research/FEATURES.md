# Feature Landscape: v2.0 ML Skin Scoring

**Domain:** Photo-based skin scoring and progress tracking for a skincare PWA
**Researched:** 2026-04-13
**Confidence:** MEDIUM-HIGH — based on competitor app analysis (SkinPal, Derma AI, haut.ai), health wearable UX patterns (Oura, Whoop), face capture SDKs (MediaPipe, Innovatrics DOT), and product spec review.

---

## Table Stakes

Features users expect from any credible skin scoring / photo analysis product. Missing any of these causes immediate trust loss, confusion, or abandonment.

| Feature | Why Expected | Complexity | Dependencies | Notes |
|---------|--------------|------------|--------------|-------|
| Face oval overlay on camera | Every face analysis app (SkinPal, Perfect Corp, Derma AI) shows an oval guide to position the face. Without it, users take off-center, poorly framed photos that produce garbage scores. This is the universal visual language for "position your face here." | Medium | getUserMedia, MediaPipe WASM | Oval must be visible on all skin tones. Use a semi-transparent white/light stroke, not a skin-tone-dependent color. |
| Real-time positioning feedback | Users need to know if they're too far, too close, tilted, or off-center BEFORE capture — not after a failed upload. Text prompts like "Move closer," "Center your face," "Hold still" are standard in every face capture flow (Innovatrics, Apple Face ID setup, passport photo apps). | Medium | MediaPipe face landmarks (468 points) | Must run at 15+ FPS on mid-range mobile. Budget 50-100ms per frame for landmark detection. |
| Lighting quality check | Bad lighting = bad scores. SkinPal, haut.ai, and every serious skin analysis tool either reject dark/backlit photos or warn before capture. Users who get inconsistent scores due to lighting variance lose trust fast. | Medium | Frame brightness histogram analysis | Check average luminance and variance. Reject frames below a threshold. Show "Find better lighting" prompt. |
| Auto-capture (hands-free shutter) | Users are holding the phone with one hand. Manual shutter tap causes shake and misframing. Auto-capture when conditions are met (face centered, good lighting, stable for 1-2s) is standard in Innovatrics DOT, Apple Face ID, and most selfie analysis apps. | Medium | Depends on positioning + lighting checks passing | "Stay still" phase of 1-2 seconds after all checks pass. Select best frame from candidates. Visual countdown or progress ring. |
| Numeric scores (0-100 range) | Every skin analysis competitor (SkinPal, Derma AI, Skin Check, haut.ai) presents scores as numbers on a 0-100 scale. Users expect a concrete number, not just "good" or "bad." The number IS the product — it's what they screenshot and share. | Low | ML scoring pipeline | 4 primary scores (Clarity, Redness, Smoothness, Radiance) + composite Glow Score. |
| Score labels (Good / Fair / Poor) | Raw numbers without context are meaningless. "72 Clarity" means nothing until labeled "Good." Oura uses Optimal/Good/Fair/Pay Attention. Whoop uses green/yellow/red zones. Every health score app pairs numbers with human-readable labels. | Low | Score thresholds defined per metric | Use 4-5 tiers: Excellent (85-100), Good (70-84), Fair (50-69), Needs Attention (30-49), Poor (0-29). Adjust per metric. |
| Color-coded score visualization | Oura's 2025 redesign centers on "color to signal your body's different states." Green/yellow/orange/red is the universal health score language. Users glance at color before reading numbers. Without it, the scores feel clinical and cold. | Low | Score label thresholds | Green (Excellent/Good), Yellow (Fair), Orange (Needs Attention), Red (Poor). MUST pair with icons or patterns for color-blind users (12% of men). |
| Weekly trend direction | Users need to know "is my skin getting better or worse?" before diving into numbers. An up/down arrow or delta indicator ("+3 from last week") is table stakes for any tracking product. Oura shows this on every score. | Low | Requires 2+ check-ins | Show delta from previous check-in. Arrow up (improving), flat (stable), arrow down (declining). |
| Photo-to-score processing feedback | Users must know their photo is being processed, not lost. A loading state with progress indication ("Analyzing your skin...") is expected. SkinPal processes in under 5 seconds. Anything over 10 seconds without feedback causes abandonment. | Low | Async job queue (Inngest) | Optimistic UI: show "Processing" immediately. If async takes >5s, show estimated time. Push notification when complete if user leaves. |
| Score history / trend graph | Line chart showing score changes over weeks is the core retention mechanic for any health tracking app. Oura's Vitals tab, Whoop's trends, SkinPal's daily tracking — all show score-over-time graphs. | Medium | Requires 3+ check-ins for meaningful graph | Existing v1 graph infrastructure (Recharts) can be reused. One line per score metric. |
| Wellness disclaimer near scores | Any app presenting skin scores without "this is not a medical diagnosis" risks regulatory issues and user distress. Must appear near every score display, not buried in settings. Already a v1 pattern — extend to score surfaces. | Low | Existing wellness disclaimer component | Reuse v1 disclaimer component. Add to score display screen. |

---

## Differentiators

Features that set Glowify apart from SkinPal, Derma AI, and generic skin analysis apps. These are not expected but drive retention, trust, and word-of-mouth.

| Feature | Value Proposition | Complexity | Dependencies | Notes |
|---------|-------------------|------------|--------------|-------|
| Redness zone map (per-zone severity on face diagram) | No consumer app visualizes redness intensity mapped onto a face diagram by zone (forehead, left cheek, right cheek, nose, chin). SkinPal does zone-by-zone text breakdown but not a visual heatmap. Dermalogica's Face Mapping is the closest, but it's an in-store service, not a consumer app. A visual face diagram with color-coded zones is immediately shareable and viscerally understandable. | High | MediaPipe zone extraction, per-zone redness scoring | SVG face diagram with zones colored by severity. Green (minimal) to red (severe). Must look good, not clinical. This is a screenshot-worthy feature. |
| Glow Score (composite of 4 primaries) | A single headline number that answers "how is my skin overall?" Oura has Readiness Score (composite of sleep, activity, HRV). The Glow Score serves the same purpose — one number to anchor the experience. Competitors show individual metrics but rarely a unified composite. | Low | 4 primary scores computed | Weighted average of Clarity, Redness (inverted), Smoothness, Radiance. The weighting is the product opinion — it should emphasize what matters to the target user (rosacea = redness weight higher). |
| Fine lines trend (rate-of-change, age-adjusted percentile) | No competitor shows fine lines as a TREND rather than a static score. Showing "your fine lines are changing at X rate" with an age-adjusted percentile ("better than 70% of people your age") is genuinely novel. This is the "Oura sleep score vs. peers" equivalent for skin. | High | Birth year input, population baseline data, 4+ weeks of data | Rate-of-change requires stable lighting normalization across weeks. Age-adjusted percentile requires a baseline dataset — start with published dermatology norms, not user data. Flag as NEEDING VALIDATION. |
| Fitzpatrick type selection with Founding Contributors flow | Explicitly acknowledging that scoring accuracy varies by skin tone, and inviting Fitzpatrick IV-VI users into a "Founding Contributors" programme, is a trust and inclusivity signal. No competitor does this transparently. Most apps silently fail on darker skin tones. | Medium | Onboarding flow update, Fitzpatrick type stored in profile | Frame as honesty, not limitation: "Our scoring is most accurate for Fitzpatrick I-III today. We're building IV-VI with Founding Contributors like you." Collect consent for anonymized data contribution. |
| Score-to-routine correlation | "Your Clarity score improved 15% since you added niacinamide serum 3 weeks ago." Connecting photo-derived scores to the routine changes tracked in v1 closes the product loop. No competitor does this because they don't track routines. Glowify already has the routine + product adoption event data. | Very High | Product adoption events (v1), 6+ weeks of score data, correlation engine | Defer to a later phase. The data pipeline needs to exist first. But design the score schema NOW to support this later. |
| Weekly check-in cadence (not daily) | Oura/Whoop track daily because wearables collect data passively. Skin changes are visible weekly, not daily. SkinPal pushes AM/PM check-ins which is noisy and creates anxiety. A weekly cadence reduces friction, gives routine time to show effect, and makes each check-in feel meaningful. This is a product opinion that differentiates from the "scan daily" crowd. | Low | Push notification for weekly reminder | Default to weekly. Allow bi-weekly for low-engagement users. Never push daily photo capture. |
| Confidence-aware score messaging | "Your Glow Score is based on 2 check-ins — scores become more reliable after 4+ weeks." Honest uncertainty messaging builds trust. Oura does this with "Based on X nights of data." No skin scoring app does this well. | Low | Check-in count tracking | Show confidence tier: "Early" (1-3 check-ins), "Building" (4-7), "Established" (8+). Suppress trend claims until "Building" tier. |

---

## Anti-Features

Features to explicitly NOT build. Each would actively harm the product, waste engineering time, or create regulatory/trust risk.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Daily photo check-ins | Creates anxiety and notification fatigue. Skin doesn't change visibly day-to-day. SkinPal's AM/PM model leads to obsessive behavior in users with skin conditions — exactly Glowify's target audience. Daily scanning trains users to see problems that aren't there. | Weekly cadence. One photo per week. Frame as "your weekly check-in" not "daily scan." |
| AI-generated skin diagnosis | "You have moderate rosacea" from a photo is a regulatory nightmare and clinically irresponsible. SkinVision has faced criticism for this. Even if the model is accurate, an app saying it creates liability and distress. | Scores only. Never name conditions. "Your redness score is 62 (Fair)" not "Signs of rosacea detected." |
| Before/after photo side-by-side slider | Tempting but premature for v2.0. Requires consistent lighting normalization, face alignment, and enough photo history. Building this before the scoring pipeline is stable creates a feature that shows inconsistent/misleading comparisons. | Defer to v3.0. For v2.0, show score trend graphs (numbers over time) as the progress evidence. Score graphs are more reliable than raw photo comparison when lighting varies. |
| Skin age estimation | "Your skin age is 34" is clickbait that destroys trust. The number is meaningless without a validated model, and getting it wrong (telling a 25-year-old their skin age is 40) causes distress. Competitors use it as a marketing hook but it has no clinical basis. | Show fine lines TREND (rate of change) and age-adjusted percentile instead. "Your fine lines are progressing slower than 70% of people your age" is useful. "Your skin age is 40" is harmful. |
| Real-time score display during capture | Computing scores while the camera is active would require running the ML pipeline on-device in real-time. This is technically infeasible for histogram-based analysis at acceptable quality. It also creates a "score twitching" UX that's anxiety-inducing. | Capture photo first, then process async. Show scores on a dedicated results screen after processing completes. |
| Social sharing of scores/photos | Users with rosacea, eczema, and acne are self-conscious about their skin. A "share your Glow Score" button pressures vulnerable users and opens the app to comparison anxiety. | No social features. If users want to share, they can screenshot. Do not build sharing mechanics. |
| Gamification (streaks, badges, leaderboards) | Streaks create guilt when missed. Badges trivialize a health concern. Leaderboards are absurd for skin conditions. This isn't Duolingo. | Gentle encouragement: "You've completed 4 weekly check-ins — your trend data is getting more reliable." Frame consistency as data quality, not achievement. |
| Ingredient-level analysis from photo | Cannot determine what products a user is using from a face photo. Some apps imply they can "see" product effects — this is misleading. | Use the existing routine/product tracking from v1. Correlate scores with logged product changes, not photo analysis. |

---

## Feature Complexity Matrix

Complexity relative to a solo/small team building on Next.js + Python ML service.

| Feature | Complexity | Key Drivers | Risk |
|---------|------------|-------------|------|
| Face oval overlay + positioning feedback | Medium | MediaPipe WASM bundle size (~4MB), real-time landmark detection at 15+ FPS on mobile, iOS Safari getUserMedia quirks | MediaPipe WASM may have cold-start latency. Test on low-end devices early. |
| Lighting quality check | Medium | Histogram analysis of video frames, threshold calibration across device cameras, false positive/negative rate tuning | Different phone cameras have different auto-exposure behavior. May need per-device calibration or generous thresholds. |
| Auto-capture trigger | Medium | Stability detection (face landmarks stable for N frames), candidate selection (best frame from 1-2s window), UX feedback (countdown/progress ring) | Edge case: user with tremor or shaky hands may never trigger stability. Need a manual fallback button. |
| 4 primary score computation (histogram-based) | High | Color space conversion (RGB to LAB), per-zone histogram extraction, Fitzpatrick-aware normalization, threshold calibration, reproducibility across lighting conditions | This is the core technical risk. Histogram-based scoring is an MVP approach — accuracy ceiling is lower than ML model-based scoring. Design the interface boundary cleanly so the scoring engine can be swapped later. |
| Glow Score composite | Low | Weighted average of 4 scores, weight tuning, display logic | Straightforward once primary scores exist. |
| Redness zone map | High | Per-zone extraction from MediaPipe landmarks, redness quantification per zone, SVG face diagram rendering, color mapping | Zone extraction accuracy depends on landmark precision. Forehead/chin boundaries are less precise than eye/nose. |
| Fine lines trend + age percentile | High | Texture analysis (not just color), rate-of-change calculation, population baseline data sourcing, age normalization | Texture analysis from phone cameras is noisy. Lighting variation is the enemy. May need to defer to v3 if histogram-based approach can't deliver reliable texture signal. |
| Fitzpatrick type selection | Low | 6-option selector in onboarding, stored in profile, used as input to score normalization | Simple UI, but the downstream impact on score normalization is significant. |
| Founding Contributors flow | Medium | Conditional onboarding branch for Fitz IV-VI, consent for anonymized data, separate data collection pipeline | UX sensitivity is high — must not feel like "you're excluded." Frame as "you're helping us build something better." |
| Weekly check-in cadence | Low | Cron-based push notification (extend v1 notification system), check-in state tracking, "next check-in due" indicator | Reuse existing push notification infrastructure from Phase 4. |
| Score display (tiles + labels + colors) | Medium | 4 score tiles + Glow Score hero, color system, label system, responsive layout, empty states, loading states | This is the new home screen. High design effort, moderate engineering effort. |
| Score history / trend graph | Medium | Time series queries, Recharts line chart, range switcher, delta indicators | Reuse existing graph infrastructure from Phase 5 (progress graphs). |
| Photo upload pipeline (async) | Medium | Client-side compression, EXIF strip, upload to storage, Inngest job queue trigger, status polling or push notification on completion | Extend existing photo infrastructure from REQUIREMENTS.md (PHOTO-01 through PHOTO-04). |
| Home screen redesign | Medium | New layout: Glow Score hero, 4 score tiles, fine lines card, redness zone map, trend mini-graphs, check-in CTA | Significant UI work. This is the "new front door" of the app. |
| Updated onboarding (Fitz + birth year + concerns + first photo) | Medium | Extend existing quiz flow, add new steps, branch for Founding Contributors, trigger first photo capture at end of onboarding | Must not make onboarding feel long. Keep new steps to 3-4 max. |

---

## Feature Dependencies

Build order matters. Features that feed into others must ship first.

```
Fitzpatrick Type Selection (onboarding)
  └── Score Normalization (scores adjust for skin tone)
      └── All 4 Primary Scores (Clarity, Redness, Smoothness, Radiance)

Birth Year Input (onboarding)
  └── Fine Lines Age-Adjusted Percentile

MediaPipe WASM Face Landmarker
  └── Face Oval Overlay + Positioning Feedback
  └── Zone Extraction (forehead, cheeks, nose, chin)
      └── Per-Zone Redness Scoring
          └── Redness Zone Map visualization

getUserMedia + Lighting Check + Positioning Check
  └── Auto-Capture Trigger
      └── Photo Upload Pipeline
          └── Async Score Computation (Python ML service)
              └── 4 Primary Scores
                  └── Glow Score (composite)
                  └── Score Display (tiles + labels + colors)
                  └── Score History / Trend Graph
                  └── Weekly Trend Delta indicators

Score Display + Score History
  └── Home Screen Redesign (new layout consuming score data)

Existing Push Notification System (Phase 4)
  └── Weekly Check-In Reminder

Existing Photo Infrastructure (PHOTO-01 to PHOTO-04)
  └── Photo Upload Pipeline (extend, not rebuild)
```

**Critical path:** MediaPipe setup --> Guided capture UI --> Photo upload pipeline --> Score computation --> Score display --> Home screen

---

## UX Patterns from the Ecosystem

### Guided Capture Flow (based on Innovatrics DOT, Apple Face ID, passport apps)

The established pattern is a 4-phase flow:

1. **Permission + Best Practices** — Show tips before camera opens: "Be in a well-lit room, face the light source, hold phone at eye level." Vector animations, not text walls.
2. **Live Preview with Oval Guide** — Camera feed fills screen (3:4 portrait). Semi-transparent oval overlay. Real-time text feedback: "Move closer," "Center your face," "Turn toward light."
3. **Stay Still Phase** — When all checks pass, visual indicator (progress ring filling, countdown "3...2...1..."). Collect candidate frames for 1-2 seconds. Select highest quality frame.
4. **Confirmation** — Show captured photo. "Use this photo?" with retake option. Then trigger async processing.

Key detail: Always provide a **manual capture button** as fallback. Some users (shaky hands, accessibility needs) may never trigger auto-capture stability threshold.

### Score Display (based on Oura 2025 redesign, Whoop, Apple Health)

The established pattern for health score home screens:

- **Hero Score** at top — one big number with color ring (Oura's Readiness Score, Whoop's Recovery %). For Glowify: Glow Score.
- **Score Shortcuts** below hero — small cards/tiles for sub-scores. Oura shows Readiness, Sleep, Activity, Stress as horizontal scrollable chips. For Glowify: Clarity, Redness, Smoothness, Radiance as 4 tiles.
- **"One Big Thing"** — Oura's redesign emphasizes surfacing the most important insight, not all data. For Glowify: "Your redness improved 8 points this week" as a highlighted card.
- **Color signals body state** — Oura uses color to signal states "at a glance." Green = optimal, yellow = fair, red = attention needed. No need to read numbers first.
- **Trends accessible but not primary** — Trend graphs live one tap away, not on the home screen. Home screen shows direction (arrow + delta), detail screen shows full graph.

### Score Color System (based on health app conventions)

| Tier | Score Range | Color | Label | Semantic |
|------|------------|-------|-------|----------|
| Excellent | 85-100 | Green (#22C55E) | Excellent | Keep doing what you're doing |
| Good | 70-84 | Teal/Light Green (#34D399) | Good | On track |
| Fair | 50-69 | Yellow/Amber (#F59E0B) | Fair | Room for improvement |
| Needs Attention | 30-49 | Orange (#F97316) | Needs Attention | Consider changes |
| Poor | 0-29 | Red (#EF4444) | Poor | Significant concern |

MUST include non-color indicators (icons, patterns, text labels) for accessibility. 12% of men have red-green color deficiency.

### Weekly Check-In Cadence (product opinion, not ecosystem copy)

Most skin analysis apps push daily or even twice-daily scanning (SkinPal does AM/PM). This is wrong for Glowify's audience:

- **Skin changes are weekly, not daily.** A daily score would show noise, not signal, creating anxiety.
- **Target users have skin conditions.** Daily photo-taking of acne/rosacea can worsen body image issues.
- **Weekly cadence matches routine adjustment cycles.** Skincare products take 2-4 weeks to show effect. Weekly check-ins align with this reality.

---

## MVP Recommendation

### Must ship in v2.0:

1. **Guided photo capture** (oval overlay, positioning feedback, lighting check, auto-capture with manual fallback) — this is the entry point for the entire feature set
2. **4 primary scores** (Clarity, Redness, Smoothness, Radiance) with histogram-based computation — the core value proposition
3. **Glow Score** (composite) — the headline number
4. **Score display** (tiles, labels, colors, delta from last check-in) — what users see and share
5. **Fitzpatrick type selection** in onboarding — required for score normalization accuracy
6. **Weekly check-in cadence** with push reminder — the retention mechanism
7. **Score history graph** — proof that tracking works over time

### Should ship in v2.0 if feasible:

8. **Redness zone map** — high-impact differentiator, screenshot-worthy, but complex
9. **Founding Contributors flow** for Fitzpatrick IV-VI — trust and inclusivity signal
10. **Updated onboarding** (birth year, skin concerns, first photo capture) — better first experience

### Defer to v2.1 or v3.0:

11. **Fine lines trend + age-adjusted percentile** — requires reliable texture analysis from phone cameras, which histogram-based approach may not deliver. Research needed.
12. **Score-to-routine correlation** — requires 6+ weeks of score data and a correlation engine. The data schema should support this from day one, but the feature ships later.
13. **Before/after photo comparison** — needs lighting normalization and alignment that the MVP scoring pipeline may not yet deliver reliably.

---

## Sources

- [Oura App Redesign Blog Post](https://ouraring.com/blog/new-app-design/) — Score display UI, Today/Vitals/My Health tabs, color signaling system
- [Innovatrics DOT Face Auto Capture](https://developers.innovatrics.com/digital-onboarding/docs/functionalities/face/auto-capture/) — Auto-capture quality checks, stay-still phase, oval overlay UX
- [MediaPipe Face Mesh (GitHub)](https://github.com/google-ai-edge/mediapipe/blob/master/docs/solutions/face_mesh.md) — 468 landmark face mesh, WASM browser support
- [SkinPal AI](https://skinpalai.app/) — Zone-by-zone analysis, 6 metric scoring, AM/PM check-in model
- [Derma AI](https://getdermaai.com/) — 0-100 scoring per category, 9 skin metrics
- [haut.ai Face Analysis 3.0](https://haut.ai/product/face-skin-analysis) — Professional skin analysis scoring platform
- [Dermalogica Face Mapping](https://www.dermalogica.com/pages/face-mapping) — Zone-based skin analysis concept
- [UXmatters: Color Psychology in Health Apps](https://www.uxmatters.com/mt/archives/2024/07/leveraging-the-psychology-of-color-in-ux-design-for-health-and-wellness-apps.php) — Green/yellow/red health score conventions, accessibility requirements
- [Oura App Redesign (Tech Between the Lines)](https://www.techbetweenthelines.com/oura-rings-major-app-redesign-and-cumulative-stress-feature-now-rolling-out/) — Cumulative Stress, Sleep Debt visualization patterns
- [Fitzpatrick Scale Hex Codes](https://www.arhfoundation.org/fitzpatrick-scale-hex-rgb-codes) — Color values for Fitzpatrick type UI
- [Apple HKFitzpatrickSkinType](https://developer.apple.com/documentation/healthkit/hkfitzpatrickskintype) — Apple's Fitzpatrick type enum (precedent for apps collecting this)
