# Glowify

## What This Is

Glowify is a skin consistency tracker (PWA) that connects visible skin changes to lifestyle habits and products over time. v1.0 shipped auth, quiz-based routine generation, full routine management, daily symptom/trigger logging with offline sync, and push notifications. v2.0 pivots the UX from form-heavy sliders to an activity feed + FAB quick actions + KPI dashboard + CV-powered photo analysis.

## Core Value

Progress tracking — showing users concrete, scored evidence that their skin is improving (or helping them identify why it isn't) through weekly photo check-ins and 4 primary scores.

## Current Milestone: v2.0

**Goal:** Rebuild the frontend around an activity feed UX model with CV-powered skin scoring, replacing the v1 form-heavy slider UI.

**UX patterns:**
- Activity feed / timeline as the home screen
- FAB "+" with bottom sheet quick actions (log products, log reaction, take skin photo, add note)
- KPI dashboard cards (Skin Score, Routine Adherence, Reaction Count, Trend)
- CV photo analysis as primary symptom logger (replaces manual sliders)
- Micro-logging for product usage (tap routine steps used this week)
- Progressive disclosure for metric drill-downs

## Requirements

### Validated

- ✓ Email/password + Google + Apple OAuth with session persistence — v1.0
- ✓ 8-question skin quiz with rule-based AM/PM routine generation — v1.0
- ✓ Full routine management (add, edit, pause, remove) with offline sync — v1.0
- ✓ Daily symptom/trigger logging (<60s mobile) with offline-first sync — v1.0
- ✓ Push notifications with configurable cadence and non-guilt prompts — v1.0
- ✓ Wellness disclaimer on all recommendation surfaces — v1.0
- ✓ PostHog cookieless analytics — v1.0
- ✓ Affiliate link scaffolding with disclosure labels — v1.0
- ✓ Product adoption event tracking for future correlation — v1.0

### Active

**UX Pivot**
- [ ] Activity feed / timeline home screen
- [ ] FAB "+" with bottom sheet quick actions
- [ ] KPI dashboard cards (Skin Score, Routine Adherence, Reaction Count, Trend)
- [ ] Micro-logging for product usage

**CV & Photo Scoring**
- [ ] Guided photo capture with face overlay
- [ ] ML scoring pipeline (Clarity, Redness, Smoothness, Radiance)
- [ ] Glow Score composite
- [ ] Fitzpatrick-stratified scoring thresholds

**Progress Visualization** (carried from v1 Phase 5)
- [ ] Symptom severity graphs with rolling averages
- [ ] Calendar heatmap
- [ ] Baseline vs. now comparison
- [ ] Weekly in-app summary

### Out of Scope

- Diagnosed medical conditions / clinical advice — wellness tool only
- In-app messaging or community features — not core to tracking loop
- Desktop-first experience — mobile-first PWA
- Third-party data sharing — user data stays isolated
- SegFormer fine-tuning — histogram-based MVP first
- Native iOS/Android app — web-first confirmed
- Daily micro-log cadence — weekly check-in confirmed

## Context

Shipped v1.0 with ~47,400 LOC TypeScript across 227 files.
Tech stack: Next.js 16.2, Drizzle + Neon, Better Auth, Serwist PWA, PostHog, Dexie.js.
v1 backend is solid (auth, quiz, routine CRUD, logging, offline sync, push). v1 UI (form-heavy sliders) is being replaced by activity feed + CV-powered scoring in v2.
US market targeting, CCPA compliance (not GDPR). Neon in AWS US East 1.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| PWA over native app | Faster MVP, no App Store approval | ✓ Good |
| Progress tracking is retention core | Quiz gets users in; tracking keeps them returning | ✓ Good |
| v1.0 cut at Phase 4 | Ship core tracking loop, defer graphs/correlation/AI/photos | ✓ Good |
| Next.js + Drizzle + Neon for v2 | Existing foundation works, add Python ML service separately | ✓ Good |
| Activity feed UX model | Replace form-heavy Phase 4 UI with feed + FAB + KPI dashboard | — Pending |
| CV photo analysis replaces manual sliders | Primary symptom logger is photo-based, not slider-based | — Pending |
| Histogram-based scoring for MVP | Skip SegFormer, use color/texture analysis. Clean boundary for later swap | — Pending |
| Fitzpatrick I-III first | Rosacea/sensitive skin skews lighter; Fitz IV-VI via Founding Contributors | — Pending |
| Weekly check-in cadence | Less friction than daily; gives routine time to show effect | — Pending |
| Brand partnership revenue (no subscription) | Recommendations unrestricted; partner placements capped 1 in 3 | — Pending |

## Constraints

- **Compliance**: Wellness disclaimer required on all health-adjacent claims
- **Privacy**: User data isolated per account; CCPA biometric consent for photos
- **Platform**: PWA — must work on mobile browsers (iOS Safari, Android Chrome)
- **Security**: Photos and health data require encryption at rest

---
*Last updated: 2026-04-14 after v1.0 milestone completion*
