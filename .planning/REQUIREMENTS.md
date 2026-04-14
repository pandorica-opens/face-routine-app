# Requirements: Glowify

**Defined:** 2026-04-14
**Core Value:** Progress tracking — ML-scored evidence that skin is improving through weekly photo check-ins and 4 primary scores.

## v2.0 Requirements

Requirements for UX Pivot + CV Skin Scoring milestone. Combines activity feed UX model with photo-based ML scoring pipeline.

### UX Foundation & Activity Feed

- [ ] **UXF-01**: Home screen displays an activity feed / timeline showing recent logs, score results, routine updates, and system messages in reverse chronological order
- [ ] **UXF-02**: FAB "+" button is anchored bottom-right, opens a bottom sheet with 4 quick actions: Log Products, Log Reaction, Take Skin Photo, Add Note
- [ ] **UXF-03**: Each quick action opens an inline bottom sheet form — not a full page navigation — so the user stays in context
- [ ] **UXF-04**: Activity feed items are typed cards: score_result, log_entry, routine_change, system_message, photo_checkin — each with distinct visual treatment
- [ ] **UXF-05**: Feed loads incrementally (infinite scroll or "load more") with skeleton loading states
- [ ] **UXF-06**: Feed renders from locally cached IndexedDB data when offline, with a sync indicator when reconnecting

### KPI Dashboard

- [ ] **KPI-01**: Dashboard section above the feed shows 4 summary cards: Skin Score (or placeholder before first photo), Routine Adherence %, Reaction Count (7d), Trend direction
- [ ] **KPI-02**: Each KPI card is tappable for progressive disclosure — expands to show detail view or navigates to drill-down screen
- [ ] **KPI-03**: Skin Score card shows Glow Score value when available, or "Take your first photo" CTA when no check-ins exist
- [ ] **KPI-04**: Routine Adherence card calculates % of routine steps logged as "used" in the current week via micro-logging
- [ ] **KPI-05**: Trend card shows directional indicator (improving / stable / worsening) based on 4-week rolling Glow Score average

### Micro-logging

- [ ] **MLG-01**: User can tap routine steps to mark them as "used today" in under 5 seconds — no form, just tap toggles
- [ ] **MLG-02**: Micro-log entries persist to IndexedDB immediately and sync to server when online
- [ ] **MLG-03**: Weekly routine adherence is calculated from micro-log tap data (steps used / total active steps)
- [ ] **MLG-04**: Quick reaction log via FAB captures severity (1-5 emoji scale), optional body region, optional note — completes in under 15 seconds

### Progress Visualization

- [ ] **PROG-01**: User sees a line graph of symptom severity over time for each tracked condition, with a 7-day rolling average overlay
- [ ] **PROG-02**: User can switch graph range: last 2 weeks, 30 days, 90 days, all time
- [ ] **PROG-03**: User sees a "baseline vs. now" card showing week-1 average severity versus current-week average
- [ ] **PROG-04**: Graph empty state shows "Log for X more days to see your first trend" — not a blank chart
- [ ] **PROG-05**: User sees a calendar heatmap showing logged vs. skipped days
- [ ] **PROG-06**: User receives a weekly in-app summary: "This week your [condition] score averaged X, down from Y"
- [ ] **PROG-07**: Graphs render from locally cached IndexedDB data when offline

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

- [ ] **DSP-01**: Home KPI section shows 4 score tiles (Clarity, Redness, Smoothness, Radiance) with score value, week-on-week delta, and plain-language sub-label
- [ ] **DSP-02**: Glow Score is displayed as headline number in the Skin Score KPI card
- [ ] **DSP-03**: Score labels map to ranges: Clear (80+), Mild (65-79), Moderate (45-64), Elevated (25-44), High (0-24)
- [ ] **DSP-04**: Each score tile uses its designated color (Clarity green, Redness coral, Smoothness blue, Radiance amber)
- [ ] **DSP-05**: Tapping Radiance tile shows disclosure explaining what it measures and what it cannot measure
- [ ] **DSP-06**: Redness zone map displays as SVG face diagram with per-zone severity coloring
- [ ] **DSP-07**: Scores only shown in trend context — no standalone score without at least one prior check-in for comparison

### Onboarding v2

- [ ] **ONB-01**: User selects Fitzpatrick skin type (I-VI) via visual swatch chart during onboarding
- [ ] **ONB-02**: User enters birth year during onboarding (for future fine lines calibration)
- [ ] **ONB-03**: User selects main skin concerns (multi-select: redness, breakouts, dark spots, fine lines, texture, oiliness)
- [ ] **ONB-04**: Users who select Fitzpatrick IV-VI see conditional messaging about current accuracy limitations and Founding Contributors invitation
- [ ] **ONB-05**: Founding Contributor status stored separately from training data consent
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
| Daily photo check-ins | Weekly cadence confirmed; less friction, gives routine time to show effect |
| Social sharing / gamification | Anxiety risk for skin condition users; not core to tracking loop |
| Before/after photo comparison | Needs lighting normalization the MVP may not deliver; defer to v2.1 |
| Score-to-routine correlation | Requires 6+ weeks data; schema supports it, UI deferred |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| UXF-01 | Phase 5 | Pending |
| UXF-02 | Phase 5 | Pending |
| UXF-03 | Phase 5 | Pending |
| UXF-04 | Phase 5 | Pending |
| UXF-05 | Phase 5 | Pending |
| UXF-06 | Phase 5 | Pending |
| KPI-01 | Phase 6 | Pending |
| KPI-02 | Phase 6 | Pending |
| KPI-03 | Phase 6 | Pending |
| KPI-04 | Phase 6 | Pending |
| KPI-05 | Phase 6 | Pending |
| MLG-01 | Phase 6 | Pending |
| MLG-02 | Phase 6 | Pending |
| MLG-03 | Phase 6 | Pending |
| MLG-04 | Phase 6 | Pending |
| PROG-01 | Phase 7 | Pending |
| PROG-02 | Phase 7 | Pending |
| PROG-03 | Phase 7 | Pending |
| PROG-04 | Phase 7 | Pending |
| PROG-05 | Phase 7 | Pending |
| PROG-06 | Phase 7 | Pending |
| PROG-07 | Phase 7 | Pending |
| CAP-01 | Phase 8 | Pending |
| CAP-02 | Phase 8 | Pending |
| CAP-03 | Phase 8 | Pending |
| CAP-04 | Phase 8 | Pending |
| CAP-05 | Phase 8 | Pending |
| SCR-01 | Phase 9 | Pending |
| SCR-02 | Phase 9 | Pending |
| SCR-03 | Phase 9 | Pending |
| SCR-04 | Phase 9 | Pending |
| SCR-05 | Phase 9 | Pending |
| SCR-06 | Phase 9 | Pending |
| SCR-07 | Phase 9 | Pending |
| DSP-01 | Phase 10 | Pending |
| DSP-02 | Phase 10 | Pending |
| DSP-03 | Phase 10 | Pending |
| DSP-04 | Phase 10 | Pending |
| DSP-05 | Phase 10 | Pending |
| DSP-06 | Phase 10 | Pending |
| DSP-07 | Phase 10 | Pending |
| ONB-01 | Phase 10 | Pending |
| ONB-02 | Phase 10 | Pending |
| ONB-03 | Phase 10 | Pending |
| ONB-04 | Phase 10 | Pending |
| ONB-05 | Phase 10 | Pending |
| ONB-06 | Phase 10 | Pending |
| PRV-01 | Phase 8 | Pending |
| PRV-02 | Phase 10 | Pending |
| PRV-03 | Phase 9 | Pending |
| NTF-01 | Phase 10 | Pending |
| NTF-02 | Phase 10 | Pending |

**Coverage:**
- v2.0 requirements: 51 total
- Mapped to phases: 51
- Unmapped: 0

---
*Requirements defined: 2026-04-14*
*Last updated: 2026-04-14 — merged UX pivot + ML scoring requirements*
