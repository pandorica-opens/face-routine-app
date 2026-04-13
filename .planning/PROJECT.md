# Glowify

## What This Is

Glowify is a skin consistency tracker (PWA) that connects visible skin changes to lifestyle habits and products over time. Think Oura Ring for skin: 4 core scores from weekly photo check-ins, daily lifestyle logging, weekly trend insights, and honest product recommendations matched to what's actually working. Built for rosacea-prone, sensitive skin (Fitzpatrick I-III first), with a Founding Contributors programme for IV-VI.

## Core Value

Progress tracking — showing users concrete, ML-scored evidence that their skin is improving (or helping them identify why it isn't) through weekly photo check-ins and 4 primary scores.

## Current Milestone: v2.0 ML Skin Scoring

**Goal:** Add photo-based skin scoring — users take a guided weekly selfie, the ML pipeline extracts face zones and computes 4 primary scores (Clarity, Redness, Smoothness, Radiance) + Glow Score, displayed on a redesigned home screen with weekly trends.

**Target features:**
- Guided photo capture with MediaPipe WASM face overlay + auto-capture
- Photo upload pipeline with async job queue (Inngest)
- Python ML service on Modal: zone extraction + color normalization
- Histogram-based score computation (MVP — no SegFormer training needed)
- Home screen redesign: 4 score tiles + Glow Score + fine lines trend
- Updated onboarding: Fitzpatrick type, birth year, skin concerns, first photo capture
- Founding Contributors programme for Fitzpatrick IV-VI users

## Requirements

### Validated

(None yet — ship to validate)

### Active

**User Inputs & Onboarding**
- [ ] Skin symptoms input (redness, acne, irritation, etc.)
- [ ] Skin tone / type selection
- [ ] Lifestyle & routine inputs (water intake, sleep, stress, existing skincare habits)
- [ ] Trigger tracking inputs (pollution, hard water, sun exposure, specific products)

**Recommendations Engine**
- [ ] Map quiz inputs → personalized skincare routine
- [ ] Product suggestions with affiliate brand links
- [ ] Track product adoption over time

**Progress Tracking (core)**
- [ ] Symptom severity scores — self-reported scale (e.g. redness 3/10 → 1/10) graphed over time
- [ ] Trigger correlation — detect patterns between lifestyle/product inputs and flare-ups (e.g. "flare-ups spike 2 days after high stress")
- [ ] Skincare product correlation — track which products in the routine correlate with improvement or worsening
- [ ] Before/after photo comparison — visual side-by-side over weeks/months
- [ ] Daily/weekly logging flow optimized for mobile

**AI Personalization (opt-in, MVP)**
- [ ] User opts in explicitly before AI accesses their data/photos
- [ ] AI learns from user's own symptom data and photos to improve routine recommendations
- [ ] Routine suggestions update dynamically as patterns emerge
- [ ] Data stored securely, isolated per user — no raw data shared
- [ ] Aggregate insights only for baseline improvements (anonymized)
- [ ] User can toggle AI off and delete all data at any time

**Photo Vault**
- [ ] Encrypted photo storage
- [ ] User controls: delete photos, toggle AI personalization on/off
- [ ] Photos support both progress graphs and AI personalization features
- [ ] Camera-native capture (PWA camera API)

**Analytics**
- [ ] Signup & waitlist entry tracking
- [ ] Quiz completion rate tracking
- [ ] Graph engagement tracking
- [ ] AI toggle opt-in rate tracking
- [ ] Affiliate / product link click & conversion tracking

**Affiliate & Brand Integrations**
- [ ] Product suggestions linked to affiliate URLs
- [ ] Click and conversion tracking per product recommendation

**Security & Privacy**
- [ ] Encrypted storage for photos and personal health data
- [ ] Wellness app disclaimer — no diagnostic claims made anywhere in product
- [ ] Opt-in required before AI personalization activates
- [ ] Full data deletion available to user at any time

### Out of Scope

- Diagnosed medical conditions / clinical advice — wellness tool only, no diagnostic claims
- In-app messaging or community features — not core to the tracking loop
- Desktop-first experience — PWA is mobile-first; desktop is acceptable but not optimized
- Third-party data sharing — user data stays isolated, never sold or shared raw

## Context

- **Platform**: Progressive Web App (PWA) — mobile-first, installable on home screen, no App Store required. Enables camera access, push notifications, offline logging. Chosen over native (React Native/Flutter) to ship MVP faster without app store overhead.
- **Target user**: People actively managing a skin condition (acne, rosacea, eczema) who are frustrated by trial-and-error with products and want data-backed answers about what's working.
- **Key differentiator**: Most skincare apps track lifestyle triggers. Glowify also tracks which specific skincare products correlate with improvement or worsening — turning the routine itself into diagnostic data.
- **Monetization**: Affiliate links on product recommendations. Analytics tracked to understand conversion performance.
- **AI approach**: Opt-in personalization that learns from the user's own data over time — not generic recommendations. Privacy-first design is a trust signal for health-adjacent users.

## Constraints

- **Compliance**: Wellness disclaimer required on all health-adjacent claims — no diagnostic or medical language
- **Privacy**: User data must be isolated per account; AI uses only the individual's own data; raw data never aggregated or shared
- **Platform**: PWA — must work well on mobile browsers (iOS Safari, Android Chrome); camera and notification APIs must be handled gracefully
- **Security**: Photos and personal health data require encryption at rest

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| PWA over native app | Faster MVP shipping, no App Store approval, camera/notifications still available via browser APIs | ✓ Good |
| Progress tracking is the retention core | Quiz gets users in; tracking keeps them returning weekly | ✓ Good |
| v1.0 cut at Phase 5 (2026-04-14) | Ship core tracking loop first, defer correlation/AI/photos to v2 | ✓ Good |
| Keep Next.js + Drizzle + Neon for v2 | Existing foundation works, avoid rewrite. Add Python ML service separately | — Pending |
| Histogram-based scoring for MVP | Skip SegFormer fine-tuning initially, use color/texture analysis. Clean inference boundary allows swap later | — Pending |
| Fitzpatrick I-III first | Rosacea/sensitive skin skews lighter tones; public datasets have better coverage. Fitz IV-VI via Founding Contributors | — Pending |
| Weekly check-in cadence | Less friction than daily; gives routine time to show effect | — Pending |
| Brand partnership revenue (no subscription) | Recommendations unrestricted; partner placements capped at 1 in 3 | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-09 after initialization*
