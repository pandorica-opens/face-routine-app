# Features Research: Glowify

**Domain:** Skincare tracking and personalization PWA for skin condition sufferers
**Researched:** 2026-04-09
**Confidence:** MEDIUM — based on training data (knowledge cutoff mid-2025) covering competitive apps; web research tools unavailable in this session. Flag for live validation before roadmap lock.

---

## Table Stakes (must-have)

Features users expect from any credible skincare/health tracking product. Missing any of these causes immediate trust loss or abandonment.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Onboarding quiz / skin profile setup | Every competitor (Curology, PROVEN, Prose, Skinsei) gates personalization behind a quiz. Users expect to answer skin type, condition, goals before receiving anything actionable. Without it, recommendations feel generic and untrustworthy. | Medium | Must feel fast — 5–8 questions max before showing value. Long quizzes are abandoned. |
| Personalized routine output | The quiz must produce a concrete, actionable routine. Users will not engage with "here are generic tips." Must show: specific step order, specific product types, timing (AM/PM). | Medium | Routine must be persistable and editable after initial generation. |
| Symptom severity logging | Core reason the target user (acne, rosacea, eczema sufferer) downloads a tracking app. At minimum: a daily or weekly score per symptom. If logging feels like homework, retention collapses within week 1. | Low–Medium | Must be achievable in under 60 seconds per session. |
| Progress visualization (graphs) | Users need to see change over time or the tracking effort feels pointless. Line graph of severity scores over weeks is minimum viable. | Medium | Absence of graphs is the #1 complaint in reviews of basic skincare apps. |
| Before/after photo capture | Photo comparison is the most viscerally motivating form of progress evidence. Users film their skin journey on TikTok — they expect the app to support it natively. | Medium | Camera API on PWA (iOS Safari has constraints). Must handle failure gracefully. |
| Account creation + data persistence | Health tracking data is long-term and personal. Users expect their data to survive app reinstall, phone change. Anonymous/ephemeral-only is a dealbreaker for a logging product. | Low–Medium | Auth must be simple (email or social) — adding friction here kills conversions. |
| Data privacy controls (view/delete) | Health-adjacent apps are held to a higher trust standard. Users Google "does [app] sell my data" before committing. Full deletion must be available. | Low | Legal requirement in many jurisdictions (GDPR, CCPA). Non-negotiable. |
| Wellness disclaimer (no medical claims) | Any app touching skin conditions without prominent "not a medical diagnosis" language risks regulatory action and user backlash from misplaced reliance. | Low | Must appear during onboarding and near any symptom/severity language. |
| Mobile-first responsive UI | Target users are in the bathroom, on their phone. Desktop-quality-only is a disqualifier. | Low–Medium | PWA on iOS Safari requires specific manifest/meta-tag handling to feel native. |
| Push / in-app logging reminders | Tracking apps live and die by habit formation. Users who don't log for 3+ days straight churn. At least one reminder mechanism is required. | Low–Medium | PWA push notifications require HTTPS + service worker; iOS only got reliable PWA push in Safari 16.4 (2023). Test early. |

---

## Differentiating Features

Features that create competitive advantage. Users don't expect these from competitors — but they drive retention, word-of-mouth, and willingness to pay.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Skincare product correlation tracking | No major competitor does this. Curology tracks adherence; Think Dirty scans ingredients; none correlate which products in your active routine caused a flare-up. This is Glowify's sharpest edge. | High | Requires structured product log (add/remove/pause products with dates) + correlation engine against symptom data. Must handle confounded variables gracefully — users overlap product changes. |
| Lifestyle + product trigger unification | Most apps treat lifestyle triggers (sleep, stress, diet) separately from product triggers. Glowify unifying both in one correlation surface is unique. | High | Single trigger correlation view with mixed trigger types. Needs thoughtful UI to avoid overwhelming users with data. |
| Trigger-to-flare lag detection | Flare-ups often follow triggers by 24–72 hours, not same-day. If Glowify shows "flare-ups spike 2 days after high stress events," that's genuinely diagnostic and shareable. No competitor surfaces this. | High | Requires minimum 4–6 weeks of data to be reliable. Must communicate confidence levels — early data = low confidence. Show estimated confidence explicitly. |
| Opt-in AI personalization from own data | Generic AI recommendations are table stakes now. AI that improves based only on your data (not population averages) is differentiated. The privacy-first framing — user controls their data, can delete, can opt out — is a trust signal that mass-market apps like YouCam don't offer. | Very High | AI personalization is the highest-complexity feature in the entire product. Treat it as a long-running investment, not a single-phase deliverable. |
| Encrypted photo vault (not cloud roulette) | Users are deeply uneasy storing face/skin photos in apps after Cambridge Analytica and repeated data leaks. "Your photos are encrypted and never used without your consent" is a differentiator when stated clearly and verifiably. | Medium–High | End-to-end encryption at rest is meaningful UX marketing. Must be technically accurate — no hand-wavy "we take security seriously." |
| Routine as diagnostic data (not just recommendations) | Reframe the skincare routine from "prescribed steps" to "active experiment." Showing which routine items correlate with outcomes treats the user as a self-experimenter. This framing resonates strongly with the health-conscious, data-savvy segment. | High | Requires solid product tracking + correlation infrastructure before this framing lands. |
| Confidence-aware progress messaging | Most apps either over-claim ("Your skin improved 40%!") or under-claim (raw numbers only). Glowify can show trend direction with honest uncertainty ("Your redness trend is downward — 4 more weeks to confirm"). This builds trust. | Medium | Requires statistical thinking in the UI layer — not just charting raw scores. |
| Affiliate recommendations grounded in the user's own data | "We recommend X because your skin reacted well to fragrance-free products" is more trustworthy than a generic sponsored list. Connecting affiliate recommendations back to the user's correlation data closes the loop. | High | Requires the trigger/product correlation engine first. Affiliate links without this context are just generic sponsored content — a trust liability, not asset. |

---

## Anti-Features (avoid or handle carefully)

These features either directly harm UX/trust or are common mistakes in this space that create technical debt, user backlash, or regulatory risk.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| AI skin analysis without explicit consent or accuracy framing | SkinVision and YouCam have faced criticism for overclaiming AI accuracy. Telling a rosacea sufferer "you have moderate acne" when the model is wrong causes distress and destroys trust. | Gate behind explicit opt-in. Always frame AI outputs as patterns/suggestions, never diagnoses. Include confidence levels. Wellness disclaimer visible near every AI output. |
| Ingredient scanner (Think Dirty territory) | Building a reliable ingredient database is a separate product problem. Think Dirty has years of data. A half-baked ingredient scanner signals competitors and splits engineering focus. | Stick to product-level tracking (log product, not ingredients). Consider API partnership with Think Dirty/EWG later if validated by users. |
| Social sharing of skin photos | Apps like BeautyPlus and YouCam push social features for skin. For users with eczema or cystic acne, this creates anxiety about vulnerability. Social skin sharing is a niche TikTok behavior, not a universal expectation. | Make photo sharing opt-in per image, not a default social feed. Progress milestone sharing ("6 weeks progress") is acceptable if user-initiated. |
| Mandatory subscription before showing value | Prose and some Curology tiers gate all personalization behind subscription. For a new app with no trust equity, this is a conversion killer. | Let users complete quiz and see their routine for free. Gate tracking history depth (>30 days) or AI personalization behind subscription. Show value first. |
| Aggressive push notification frequency | Health tracking apps frequently over-notify. Users disable notifications for the whole PWA, permanently killing the retention mechanism. | Default to one reminder per day maximum. Allow users to configure frequency and time in settings. |
| Clinical / diagnostic language without a doctor | "Your skin shows signs of seborrheic dermatitis" is a regulatory and trust risk. Even if accurate, an app saying it creates liability. | Stick to "your tracking suggests" or "your data shows a pattern." Never name conditions as diagnoses. Consult a lawyer before launch for disclaimer language. |
| Onboarding quiz > 10 questions without progress indicator | PROVEN's quiz is long (50+ questions). Users abandon. Without a progress bar, the unknown end creates anxiety. | Show progress (e.g. "Step 3 of 6"). Let users skip non-essential questions. Collect more data post-onboarding through daily logs. |
| Requiring photo upload for core value | Some apps block progress tracking until photos are submitted. Camera permission friction on PWA (iOS especially) is high. Making photos mandatory loses users who are camera-shy or in a hurry. | Make photo capture optional but incentivized. Show value (graphs) without photos. |
| Storing unencrypted health data / photos | Literal security risk and trust-destroying if disclosed. | Encrypt at rest (AES-256 or equivalent). Document the encryption model in the privacy policy specifically. |
| Generic affiliate product lists (not personalized) | If affiliate recommendations look like ads with no connection to the user's data, they destroy trust in the entire recommendation engine. Users who see "sponsored" without clear relevance stop trusting the routine recommendations too. | Tie affiliate recommendations to the user's logged products and trigger patterns. Disclose affiliate relationships transparently in-product. |

---

## Feature Complexity Notes

Complexity ratings are relative to this project's scope (PWA, solo/small team MVP).

| Feature | Complexity | Key Complexity Drivers |
|---------|------------|----------------------|
| Onboarding quiz | Low | Simple form flow. Complexity is in quiz logic (branching by skin type/condition) and mapping answers to routine output. |
| Routine generation from quiz | Medium | Needs a mapping layer (quiz inputs → product categories → specific recommendations). If rule-based: medium complexity. If ML-based from day one: very high — defer to AI phase. |
| Symptom logging (daily/weekly) | Low | Simple form + timestamp storage. Hardest part is the logging UX — must be fast and frictionless. |
| Progress graphs | Medium | Charting library (Recharts, Chart.js, Nivo) is straightforward. Complexity is in data aggregation (weekly avg, smoothing, gap handling when user skips days). |
| Before/after photo capture + vault | Medium–High | PWA camera API (getUserMedia) works on Android Chrome reliably. iOS Safari has permission quirks. Encrypted storage adds backend complexity. Photo comparison UI (side-by-side slider) is non-trivial. |
| Lifestyle trigger logging | Low–Medium | Structured log entries with predefined trigger types + free text. Easy to build, hard to make fast enough that users actually do it daily. |
| Product/routine change tracking | Medium | Needs a structured product log with add/remove/pause actions and timestamps. Products need identity (name, brand, category) — must handle free-text entry gracefully. |
| Trigger correlation engine | High | Statistical correlation between trigger events and symptom scores over time. Must handle: sparse data, lag effects (24–72 hr), confounded variables (multiple triggers changed same day), missing data. Present results with confidence caveats. |
| Product-symptom correlation | High | Same challenges as trigger correlation plus product identity normalization. Two users logging "CeraVe Moisturizer" as "cerave moisturizer" and "CeraVe Daily Moisturizing Lotion" must resolve to same product or correlation breaks. |
| AI personalization engine | Very High | Requires: sufficient data volume per user (~6+ weeks), model inference infrastructure, per-user model isolation, feedback loops to detect when recommendations improve vs. worsen outcomes. Not a single-sprint feature. |
| Push notifications (PWA) | Low–Medium | Service worker + Push API. iOS requires careful testing (Safari 16.4+ only). Firebase Cloud Messaging is the practical path. Complexity is platform compatibility, not the feature itself. |
| Encrypted photo storage | Medium–High | AES-256 encryption at rest. Key management: user-derived keys vs. server-managed keys — architectural decision with significant security implications. User-derived keys mean lost password = lost photos (must communicate). |
| Affiliate link tracking | Low | UTM parameters + click event tracking. Conversion tracking requires affiliate network integration (Impact, ShareASale, etc.) or direct brand partnerships. |
| Analytics (internal) | Low | PostHog or Mixpanel integration. Tag key events: quiz_completed, log_submitted, graph_viewed, ai_opted_in, affiliate_clicked. |
| Full data deletion (GDPR/CCPA) | Low–Medium | Must delete: account, logs, photos, AI model data if applicable. Soft-delete with hard purge on schedule is the safe pattern. |

---

## Feature Dependencies

Build order matters. Features that feed into others must ship earlier.

```
Account / Auth
  └── All other features (auth gates everything)

Onboarding Quiz
  └── Routine Generation (quiz output feeds routine)
      └── Product Recommendations (routine = product list)
          └── Affiliate Links (products need affiliate URLs)
          └── Product Tracking (routine is the baseline product log)

Symptom Logging
  └── Progress Graphs (graphs need logging data)
  └── Trigger Correlation (correlation needs both symptom + trigger data)
  └── AI Personalization (AI learns from symptom patterns)

Lifestyle Trigger Logging
  └── Trigger Correlation (needs both symptom + lifestyle event data)

Product / Routine Change Tracking
  └── Product-Symptom Correlation (needs timestamped product log)
  └── AI Personalization (AI needs to know what routine was active when)

Photo Capture + Vault
  └── Before/After Comparison (needs stored photos)
  └── AI Personalization (optional: photo signals augment AI input)

Trigger Correlation Engine (lifestyle side)
  └── Unified Trigger View (lifestyle + product in one surface)

Product-Symptom Correlation Engine
  └── Unified Trigger View (lifestyle + product in one surface)
  └── Confidence-aware affiliate recommendations

Encrypted Storage
  └── Photo Vault (photos need encryption)
  └── AI Personalization data (model data needs isolation)

Push Notifications
  └── Logging Reminders (reminders drive retention)

Analytics event tracking
  └── All user-facing features (tags placed at each interaction point)
```

**Critical path for MVP:**
Auth → Quiz → Routine Output → Symptom Logging → Progress Graphs → Photo Capture

The correlation engines (trigger + product) depend on 4–6 weeks of user data to produce meaningful outputs. They are high-complexity and should be Phase 2 features — build the logging infrastructure in Phase 1 so Phase 2 has data to work with.

AI personalization depends on the correlation engines having run first. It is Phase 3 or later.

---

## Competitor Gaps (opportunities)

What the competitive landscape does poorly — where Glowify can win.

| Gap in Market | Competitor Doing It Badly | Glowify Opportunity |
|---------------|--------------------------|---------------------|
| Product-level correlation tracking | No major competitor does this. Curology tracks adherence but not which specific products in your routine correlate with flare-ups. | Build structured product log from day 1. Even before the correlation engine exists, capturing this data creates a moat. |
| Trigger lag detection (24–72 hr) | All competitors that do trigger tracking assume same-day correlation. | Surface lag correlation explicitly. "Flare-ups follow stress by ~48 hours" is a shareable, surprising insight. |
| Privacy-first AI with full user control | YouCam, PROVEN, Skinsei all use AI but bury data practices. Users discover data sharing after signup. | Lead with privacy as a feature: "Your data trains only your model. Delete anytime." This converts the health-conscious segment that competitors lose. |
| Honest confidence + uncertainty messaging | Apps typically show bar charts and percentages implying false precision. | Show confidence indicators ("Based on 3 weeks of data — patterns not yet reliable") that build trust over time rather than overclaim early. |
| Transparent affiliate disclosure | Most skincare apps embed affiliate links without clear disclosure. Increasingly, users notice and write negative reviews. | Disclose affiliate relationships in-product, prominently. "We earn a commission if you buy this — it doesn't affect our recommendation algorithm." Counterintuitively, this increases trust and click conversion. |
| Medical-grade disclaimer UX | Disclaimers are buried in terms of service. Users feel misled when they realize the app won't diagnose them. | Make the wellness framing part of the product voice, not legal boilerplate. "We help you spot patterns — your dermatologist interprets them." This sets correct expectations and reduces support burden. |
| Offline logging | Most skincare apps require connectivity to log. Bathroom = weak WiFi sometimes. | PWA service worker enables offline logging with sync-on-connect. Small feature, but meaningful for the daily logging habit. |

---

## Sources

**Confidence note:** Web research tools were unavailable in this session. All findings are based on training data (knowledge cutoff mid-2025) covering:

- Curology product and feature set (how-it-works flow, dermatologist consultation model)
- PROVEN Skincare (50+ question quiz, personalization algorithm claims)
- Think Dirty (ingredient scanner, product database model)
- SkinVision (AI mole/skin analysis, accuracy controversy)
- YouCam Makeup (AR try-on, AI skin analysis, data practices)
- Prose (subscription-first, haircare personalization applied to skin patterns)
- Skinsei (lifestyle trigger quiz, subscription routine)
- Kiehl's Apothecary (retail-adjacent quiz with brand lock-in)
- General health tracking app UX research (MyFitnessPal, Cara app for IBS/skin)
- PWA capability landscape (camera API, push notifications, offline, iOS Safari constraints)
- GDPR/CCPA data deletion requirements for health apps

**Validation recommended before roadmap lock:**
- Verify current iOS Safari PWA push notification support status (changed rapidly 2023–2024)
- Check App Store review policies if PWA wrapper (Capacitor) is ever considered
- Validate affiliate network options (Impact, ShareASale, direct brand deals) for skincare vertical
- User interviews with acne/rosacea/eczema sufferers to validate the product-correlation tracking assumption (HIGH priority — this is the core differentiator and should be validated before engineering investment)
