# Requirements: Glowify

**Defined:** 2026-04-14
**Core Value:** Progress tracking — ML-scored evidence that skin is improving through weekly photo check-ins and 4 primary scores.

## v2.0 Requirements

Requirements for ML Skin Scoring milestone. Each maps to roadmap phases.

### Photo Capture

- [ ] **CAP-01**: User sees a guided camera view with face outline overlay that turns green when positioning, lighting, and angle are correct
- [ ] **CAP-02**: Photo auto-captures after 2 seconds of passing all validation conditions (lighting, angle < 15deg, face size > 50% of frame)
- [ ] **CAP-03**: User can review the captured photo and retake or confirm before upload
- [ ] **CAP-04**: On iOS Safari PWA where getUserMedia fails, user falls back to native file input with camera capture
- [ ] **CAP-05**: User sees plain-language fail reasons ("Too dark — move closer to the window", "Turn to face the camera more directly")

### Scoring Pipeline

- [ ] **SCR-01**: Uploaded photo is processed asynchronously via Inngest job queue with status updates (uploading → processing → scored → failed)
- [ ] **SCR-02**: Python ML service on Modal extracts 6 face zones (forehead, left cheek, right cheek, nose, chin, under-eye) using MediaPipe landmarks
- [ ] **SCR-03**: Each zone crop is color-normalized (grey world white balance, histogram equalization) before scoring
- [ ] **SCR-04**: Service computes 4 primary scores (Clarity, Redness, Smoothness, Radiance) 0-100, higher is always better
- [ ] **SCR-05**: Service computes composite Glow Score from weighted primary scores (Clarity 25%, Redness 28%, Smoothness 22%, Radiance 25%)
- [ ] **SCR-06**: Service produces per-zone redness severity map (0-3 per zone)
- [ ] **SCR-07**: Scoring thresholds are stratified by Fitzpatrick type group (I-III, IV-VI) to mitigate documented skin tone bias

### Score Display

- [ ] **DSP-01**: Home screen shows 4 score tiles (Clarity, Redness, Smoothness, Radiance) with score value, week-on-week delta (up/down/stable), and plain-language sub-label
- [ ] **DSP-02**: Glow Score is displayed as headline number above the 4 tiles
- [ ] **DSP-03**: Score labels map to ranges: Clear (80+), Mild (65-79), Moderate (45-64), Elevated (25-44), High (0-24)
- [ ] **DSP-04**: Each score tile uses its designated color (Clarity green, Redness coral, Smoothness blue, Radiance amber)
- [ ] **DSP-05**: Tapping Radiance tile shows disclosure explaining what it measures and what it cannot measure
- [ ] **DSP-06**: Redness zone map displays as SVG face diagram with per-zone severity coloring
- [ ] **DSP-07**: Scores only shown in trend context — no standalone score without at least one prior check-in for comparison

### Onboarding

- [ ] **ONB-01**: User selects Fitzpatrick skin type (I-VI) via visual swatch chart during onboarding
- [ ] **ONB-02**: User enters birth year during onboarding (for future fine lines calibration)
- [ ] **ONB-03**: User selects main skin concerns (multi-select: redness, breakouts, dark spots, fine lines, texture, oiliness)
- [ ] **ONB-04**: Users who select Fitzpatrick IV-VI see conditional messaging about current accuracy limitations and Founding Contributors invitation
- [ ] **ONB-05**: Founding Contributor status stored separately from training data consent — user can be a Contributor without consenting to data sharing
- [ ] **ONB-06**: User completes first guided photo check-in during onboarding (not skippable)

### Privacy & Compliance

- [ ] **PRV-01**: CCPA biometric consent notice shown before first photo capture, explaining facial photo collection and processing
- [ ] **PRV-02**: User can delete any check-in photo with immediate removal from storage
- [ ] **PRV-03**: Zone crops are deleted after scoring — only scores and raw model output retained

### Notifications

- [ ] **NTF-01**: User receives weekly push notification reminder for photo check-in on their chosen day/time
- [ ] **NTF-02**: User is notified when check-in scoring is complete and scores are ready to view

## v3.0 Requirements (Deferred)

### Ingredient Correlation
- **ICR-01**: User sees which ingredients correlate with score improvements after 6+ weeks of data

### Fine Lines Trend
- **FLT-01**: User sees fine lines rate-of-change trend with age-adjusted percentile

### Recommendation Engine
- **REC-01**: User sees product recommendations matched to skin profile and tracked routine data
- **REC-02**: Partner placements capped at 1 in 3 visible recommendations

### On-Device ML
- **ODM-01**: Scoring inference runs on-device (CoreML/TFLite) for privacy

## Out of Scope

| Feature | Reason |
|---------|--------|
| SegFormer fine-tuning | Histogram-based MVP first; clean inference boundary allows later swap |
| Fine lines scoring | Research flagged feasibility risk with histogram approach; defer to v3 |
| Product recommendations | Needs 6+ weeks of user data; architecture supports it but no UI in v2 |
| Brand partnerships | Revenue model deferred until user base validated |
| Native iOS/Android app | Web-first MVP confirmed; native in future |
| On-device ML inference | Server-side for MVP; migrate to on-device as privacy feature later |
| Daily micro-log | Weekly cadence confirmed; test at 4/8 week retention marks |
| Aggregate insights / training consent | Photo consent flow built but not pushed at launch (Assumption A8) |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| CAP-01 | TBD | Pending |
| CAP-02 | TBD | Pending |
| CAP-03 | TBD | Pending |
| CAP-04 | TBD | Pending |
| CAP-05 | TBD | Pending |
| SCR-01 | TBD | Pending |
| SCR-02 | TBD | Pending |
| SCR-03 | TBD | Pending |
| SCR-04 | TBD | Pending |
| SCR-05 | TBD | Pending |
| SCR-06 | TBD | Pending |
| SCR-07 | TBD | Pending |
| DSP-01 | TBD | Pending |
| DSP-02 | TBD | Pending |
| DSP-03 | TBD | Pending |
| DSP-04 | TBD | Pending |
| DSP-05 | TBD | Pending |
| DSP-06 | TBD | Pending |
| DSP-07 | TBD | Pending |
| ONB-01 | TBD | Pending |
| ONB-02 | TBD | Pending |
| ONB-03 | TBD | Pending |
| ONB-04 | TBD | Pending |
| ONB-05 | TBD | Pending |
| ONB-06 | TBD | Pending |
| PRV-01 | TBD | Pending |
| PRV-02 | TBD | Pending |
| PRV-03 | TBD | Pending |
| NTF-01 | TBD | Pending |
| NTF-02 | TBD | Pending |

**Coverage:**
- v2.0 requirements: 30 total
- Mapped to phases: 0
- Unmapped: 30

---
*Requirements defined: 2026-04-14*
*Last updated: 2026-04-14 after initial definition*
