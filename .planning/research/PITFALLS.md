# Pitfalls Research: Glowify

**Domain:** Health/wellness PWA — skin condition tracking with AI personalization
**Researched:** 2026-04-09
**Confidence:** MEDIUM-HIGH (training knowledge through Aug 2025; WebSearch unavailable — flag legal/regulatory claims for attorney review)

---

## Legal & Compliance Pitfalls

### Pitfall 1: Inadvertent Medical Claims Trigger FDA/FTC Scrutiny

**What goes wrong:** Copywriters or AI-generated product recommendation copy drifts into language that implies diagnostic or treatment capability. Phrases like "helps clear acne" on a recommendation card, "detects rosacea triggers," or "clinically improves skin" all cross the line from wellness into medical device or drug claim territory in FDA and FTC interpretation. A single landing page headline can trigger enforcement letters.

**Why it happens:** The product genuinely helps with skin conditions. The team knows it. Copy naturally gravitates toward describing real outcomes. No one flags "helps you understand your acne triggers" vs. "identifies acne causes" as meaningfully different — but regulators do.

**Warning signs:**
- Any copy using words: treat, cure, diagnose, heal, clinically proven, medical-grade, dermatologist-recommended (without actual endorsement)
- Product recommendation cards that say "good for acne" rather than "users with acne report using this"
- AI output that frames correlation as causation ("Your acne is caused by dairy")

**Prevention:**
- Maintain a prohibited-words list in the design system and content guidelines from Phase 1. Every string that faces users — including AI-generated recommendation text — must pass through it.
- Use "users report," "may support," "wellness tool," "not a substitute for medical advice" framing consistently.
- Disclaimer must appear on every screen that shows a recommendation or correlation, not just a buried terms page. Courts and regulators look at the reasonable user's full experience.
- Add a legal review checkpoint before any public launch of the recommendations engine.

**Phase:** Address in Phase 1 (content guidelines and disclaimer scaffolding). Revisit before every public launch of a new feature that surfaces recommendations.

---

### Pitfall 2: GDPR "Health Data" Classification Surprises

**What goes wrong:** Teams assume GDPR's heightened protection for "health data" (Article 9, Special Category Data) only applies if they're a clinic or store diagnoses. Skin condition symptom scores, photos of skin conditions, and trigger logs all qualify as health data under GDPR. This means explicit consent (not just account creation), a lawful basis beyond "legitimate interest," right to erasure actually deleting encrypted blobs (not just the keys), right to portability in machine-readable format, and appointment of a DPA if processing at scale in the EU.

**Why it happens:** Founders read "health data" and think "blood tests and prescriptions." The GDPR text is broader: any data relating to the physical health of a natural person.

**Warning signs:**
- Privacy policy references "legitimate interest" as the lawful basis for storing symptom data
- "Delete my account" only soft-deletes DB rows; photos remain in object storage
- No data export endpoint
- AI personalization opt-in is bundled with account creation terms rather than a separate explicit consent flow

**Prevention:**
- Treat all symptom scores, trigger logs, and photos as Article 9 Special Category Data from day one.
- Consent UI for AI personalization must be separate, granular, and withdrawable independently from account creation.
- "Delete my data" must cascade to: DB rows, encrypted photo blobs in object storage, AI model embeddings or fine-tune data derived from the user, and analytics event records that are user-linked.
- Build the data export endpoint (JSON of all user data) in the same phase as account management — not as a retrofit.

**Phase:** Data model and auth phase. Do not launch EU users without legal review of the consent flow.

---

### Pitfall 3: HIPAA Applicability Misread

**What goes wrong:** US founders either (a) assume HIPAA applies and over-engineer expensive BAA infrastructure, or (b) assume it doesn't apply and get surprised. HIPAA applies to "covered entities" (healthcare providers, insurers) and their business associates. A direct-to-consumer wellness app that is NOT affiliated with a covered entity is generally NOT a covered entity itself. However, if Glowify integrates with Apple Health, Google Fit, or any covered entity's system, the analysis changes. If a dermatologist recommends the app and it sends data back to them, it changes again.

**Why it happens:** "Health app" + "medical data" makes teams assume HIPAA automatically. The actual trigger is the covered entity relationship.

**Warning signs:**
- Planning Apple Health or Google Fit data sync in early phases without legal review
- Any feature where a clinician can view a patient's Glowify data
- Storing data on a cloud provider without reviewing their HIPAA-eligible service tiers (not all AWS/GCP services are covered under a BAA)

**Prevention:**
- For MVP: position explicitly as a direct-to-consumer wellness tool with no covered entity integration. Document this decision.
- If Apple Health sync is added later, get legal analysis before shipping.
- Choose infrastructure explicitly (AWS has HIPAA-eligible services under a BAA; document which services are and aren't in scope).

**Phase:** Architecture phase decision; revisit if any integration with health platforms is scoped.

---

### Pitfall 4: FTC Affiliate Disclosure Buried or Absent

**What goes wrong:** Affiliate links appear on recommendation cards without a clear, proximate disclosure. "This site may earn a commission" in the footer does not satisfy FTC guidelines. The disclosure must be "clear and conspicuous" — meaning near the link, in readable font, before the user clicks. In mobile UI this is frequently skipped or reduced to an asterisk.

**Warning signs:**
- Disclosure only in footer or Terms of Service
- Affiliate links styled identically to non-affiliate links
- AI-generated recommendation copy doesn't distinguish sponsored from organic suggestions

**Prevention:**
- Every product card that links to an affiliate URL must display "Ad" or "Affiliate link" adjacent to the link, above the fold on the card.
- If AI generates recommendation text, the affiliate badge must be applied at render time based on the URL type — not left to the AI to decide.
- FTC has issued specific guidance on influencer and app affiliate disclosures; assign someone to read the current guidelines before launch.

**Phase:** Recommendations engine phase. The badge component must exist before any affiliate link is surfaced.

---

## AI Personalization Pitfalls

### Pitfall 5: Building AI Infrastructure Before Having Data

**What goes wrong:** Teams invest months in ML pipelines, embedding models, fine-tuning infrastructure, and vector databases before a single real user has logged a week of data. When they launch, the "AI personalization" has nothing meaningful to learn from because the dataset is empty and the data density needed for signal is weeks away per user.

**Why it happens:** AI is exciting to build. Engineers want to solve the interesting problem. Product pressure to ship "AI-powered" features leads to building the ML layer too early.

**Warning signs:**
- Sprint planning includes model training before the logging flow exists
- The AI features are on the critical path for launch
- Architecture requires a vector DB or ML training pipeline at MVP

**Prevention:**
- Phase 1 AI must be rule-based matching with honest internal labeling ("rule engine" in code, "personalized recommendations" in copy). This is not deceptive — the quiz IS personalization. It does not require ML.
- Gate ML-based AI features on having N users with M weeks of data. Define those numbers before starting the ML build (e.g., 500 users with 4+ weeks of daily logs).
- Design the data model for future ML from the start (timestamps, structured enums, not free text) without building the ML pipeline yet.

**Phase:** AI personalization phase should be explicitly Phase 3+ after tracking infrastructure is validated and has real data.

---

### Pitfall 6: "AI Personalization" That Is Actually Just Rule Matching — Undisclosed

**What goes wrong:** The product markets itself as "AI that learns from your data" but ships a decision tree or lookup table that maps quiz answers to static routine templates. There's no learning. The same user logging 12 weeks of data gets the same recommendation as a new user with the same quiz answers. Users who notice feel deceived. If this surfaces publicly, it's a credibility crisis.

**Why it happens:** The plan was always to add real ML later. The rule engine ships first. Nobody updates the copy. Marketing runs with "AI-powered."

**Warning signs:**
- Recommendation output does not change after the user logs data for 4+ weeks
- There is no feedback loop between logged data and recommendation output
- "AI" is used in marketing copy before the ML pipeline exists

**Prevention:**
- Be precise in copy. "Personalized based on your skin profile" is accurate for a rule engine. "Learns from your logged data" should only be used when the feedback loop actually exists.
- The opt-in AI consent screen should accurately describe what the AI does today, not what it will do in the future.
- Build a simple feedback loop even before full ML: "Did this recommendation help?" → use thumbs up/down to surface different rule branches. This is honest adaptive behavior.

**Phase:** Copy audit needed at recommendations engine phase and at every AI feature expansion.

---

### Pitfall 7: Privacy Violations When Training AI on Health Photos

**What goes wrong:** User photos used to improve the model for other users, even anonymized, can violate the consent given. "AI learns from your data" is often interpreted by users as "to improve my recommendations." Using their photos to train a shared model (even without identifying information) is a different consent scope that users frequently have not agreed to.

**Why it happens:** Engineers think "anonymized = safe." But GDPR and CCPA don't treat anonymization as eliminating consent requirements for special category data — particularly for biometric or health-adjacent images.

**Warning signs:**
- AI opt-in consent mentions "improve the app for all users" buried in paragraph 3
- Photos are sent to a centralized model training pipeline without per-user opt-in for that specific use
- "Anonymized aggregate insights" feature planned without separate consent

**Prevention:**
- Two separate consent flows: (1) "Use my data to improve my own recommendations" and (2) "Contribute anonymized data to improve recommendations for all users." These are separate permissions with separate on/off toggles.
- Default: only (1) is on. (2) is off by default.
- Photos used for ML must have a separate, prominent consent acknowledgment that explicitly says "your photos will be processed by AI models."
- If using a third-party AI API (OpenAI Vision, Google Vision): the data processing agreement and terms of that provider must permit health-adjacent images. Review TOS before any photo is sent to an external API.

**Phase:** AI personalization phase design; consent architecture in auth phase.

---

### Pitfall 8: Cold Start Produces Garbage Recommendations That Destroy Trust

**What goes wrong:** A new user completes the quiz and immediately sees "AI-powered personalized recommendations." Because there is no data yet, the AI (or rule engine) returns generic results with high confidence framing ("Perfect for your skin"). The user tries the recommendation, it doesn't work, and they conclude the app doesn't understand their skin. Churn happens before the AI ever had a chance to actually learn.

**Why it happens:** The UX treats the first recommendation as the output of a trained system. It isn't. It's a cold-start guess.

**Prevention:**
- Frame first recommendations explicitly as "Starting point based on your quiz" — not as learned personalization.
- Don't show the AI badge or "personalized" framing until there is at least 2 weeks of logged data and at least one measurable outcome signal.
- Show a "Your recommendations improve as you log" progress indicator that makes the learning arc explicit to the user.
- Resist the temptation to show high-confidence language on cold-start outputs.

**Phase:** Recommendations engine phase and UX design.

---

## Photo & Storage Pitfalls

### Pitfall 9: Client-Side Encryption With No Key Recovery Path

**What goes wrong:** Photos are encrypted client-side using a key derived from the user's password. User forgets their password. Key is unrecoverable. All photos are permanently lost. User is furious. If this happens publicly, it becomes a support crisis and trust problem.

**Why it happens:** Client-side encryption is the right choice for health photos. But it's designed for the happy path. Key recovery is treated as a v2 problem.

**Warning signs:**
- The encryption design document has no "forgot password" section
- Key recovery is listed as a future milestone
- There is only one key derivation path and it goes through the user's password directly

**Prevention:**
- Design key recovery before writing the encryption code. Options include: recovery code (user saves a one-time backup code at setup — must be in onboarding flow), key escrow with zero-knowledge proof (complex, high-assurance), or a secondary passphrase for recovery.
- Recovery code approach is simplest: derive photo encryption key from master key; back up master key encrypted with recovery code; show recovery code at account setup with "save this somewhere safe" UX. This pattern is established (matches 1Password, Bitwarden recovery).
- Make the recovery code prompt impossible to skip without explicit acknowledgment of the risk ("I understand my photos may be unrecoverable without this code").

**Phase:** Photo vault phase — must be designed before any encryption code ships.

---

### Pitfall 10: EXIF Metadata Leaks Location Data

**What goes wrong:** Photos taken with the PWA camera API retain EXIF metadata, including GPS coordinates, device model, and timestamp. If photos are stored server-side (even encrypted), a breach or misconfiguration exposes location history. Even before any breach, this is a GDPR concern: location data attached to health photos constitutes additional special category exposure.

**Why it happens:** Browser camera APIs and canvas APIs do not automatically strip EXIF. Server-side storage of the raw blob preserves it. Teams focus on encrypting the content, not the metadata.

**Prevention:**
- Strip EXIF data client-side before encryption and upload. The `piexifjs` or `exifr` libraries handle this in browser JavaScript. Canvas re-render also strips EXIF but degrades quality.
- Do this at capture time — not as a server-side post-processing step — so the metadata never leaves the device.
- Add an automated test that captures a photo with known EXIF data and asserts the stored version has no GPS fields.

**Phase:** Photo vault phase. Non-negotiable before any photo upload goes to production.

---

### Pitfall 11: Storage Costs Scale Faster Than Revenue

**What goes wrong:** Each active user uploads a photo every few days. At 1MB average per photo after compression, a user with 6 months of daily photos has ~180MB. At 10,000 active users that is 1.8TB. Object storage costs are non-trivial at this scale, and the affiliate revenue model may not cover it.

**Why it happens:** Photo storage feels cheap in testing. Five users uploading five photos is invisible. The math only becomes alarming at scale.

**Prevention:**
- Compress and resize photos client-side before upload. For skin tracking purposes, 800-1200px wide at 70-80% JPEG quality is sufficient. Target under 300KB per photo.
- Set a per-user storage quota at account level. Display used/available in settings. Gate uploads when quota is reached.
- Price the quota into monetization planning: if premium tier is the funding model, photo vault storage limit is a natural premium differentiator (e.g., free = 50 photos, premium = unlimited).
- Monitor storage per-user in analytics from day one.

**Phase:** Photo vault phase for compression; monetization phase for quota model.

---

### Pitfall 12: PWA Camera API Inconsistency Across Platforms

**What goes wrong:** `getUserMedia` with `{ facingMode: 'environment' }` (rear camera) works correctly on Android Chrome. On iOS Safari it has historically had issues: camera access requires HTTPS, permissions must be re-requested per session in some versions, and `ImageCapture` API is not fully supported. Teams build and test on Android, ship, and discover iOS camera is broken.

**Why it happens:** The team develops on Android or desktop. iOS Safari is tested late.

**Warning signs:**
- Camera feature tested only on Chrome during development
- No iOS device in the test matrix for camera flows
- Using `ImageCapture` API without checking iOS compatibility

**Prevention:**
- Test camera flow on physical iOS device (not simulator) from the first sprint it exists.
- Use `<input type="file" accept="image/*" capture="environment">` as the iOS fallback — it opens the native camera on iOS without `getUserMedia` quirks.
- Implement progressive enhancement: try `getUserMedia` first, fall back to input element if it fails or is unavailable.
- Document which iOS Safari version is the minimum support target.

**Phase:** Photo vault phase; also affects daily logging flow if it includes photo capture.

---

## Data Model Pitfalls

### Pitfall 13: Under-Designing the Time-Series Schema Early

**What goes wrong:** Symptom scores, trigger events, and product usage are stored as generic key-value logs or JSON blobs because the exact schema feels uncertain at MVP. Six months later, the query needed for "show me how redness correlated with dairy intake over the last 90 days" requires a full table scan or application-layer processing that is too slow. Adding indexes and normalizing the schema requires a migration across millions of rows.

**Why it happens:** Flexibility feels safer than commitment early on. The analytics queries aren't written yet, so it's hard to see what the schema needs to support.

**Warning signs:**
- Log entries stored as `{ event_type: string, payload: JSON }` with no indexed fields beyond timestamp
- Trigger events and symptom scores in the same table
- No foreign key linking a log entry to the specific product or trigger being tracked

**Prevention:**
- Design the query first. Write the three most important analytics queries in pseudoSQL before writing a single migration. The schema must serve those queries efficiently.
- Normalize: separate tables for symptom_logs, trigger_logs, product_usage_logs. Each with: user_id (indexed), logged_at (indexed), value (numeric for scores), foreign key to the specific symptom/trigger/product entity.
- Use Postgres for time-series queries rather than a document store. Postgres with proper indexes handles this workload well at Glowify's expected scale.
- Add a composite index on (user_id, logged_at) for every log table from the start.

**Phase:** Data model must be finalized in the tracking infrastructure phase — before any log entry is written.

---

### Pitfall 14: No Data Export = GDPR Violation and User Trust Problem

**What goes wrong:** GDPR Article 20 requires data portability: users must be able to receive their personal data in a commonly used, machine-readable format. Most health apps ship without this and retrofit it under pressure. The retrofit is a larger engineering effort than building it correctly the first time, because data is spread across multiple tables, encrypted blobs, and AI model stores.

**Why it happens:** "Export my data" is not a user-facing feature anyone asks for in usability testing. It gets deferred. Legal pressure or a GDPR complaint surfaces it later.

**Prevention:**
- Build the export endpoint in the same phase as account management (not as a separate later milestone).
- Export must include: all symptom logs (with dates), all trigger logs, all product adoption records, all photos (decrypted on request), AI personalization consent records and toggle history, and affiliate click records linked to the user.
- Format: ZIP file containing JSON for structured data and original image files for photos.
- Test the export pipeline with a real user account before launch.

**Phase:** Auth/account phase — same sprint as "delete my account."

---

### Pitfall 15: Correlation Engine Produces Misleading Signals

**What goes wrong:** The trigger correlation feature surfaces "You tend to flare up when stress is high" — which is true in the data, but the user was also traveling, eating differently, and sleeping less during those high-stress periods. The app presents a single trigger when the actual cause was multifactorial. Users act on the single trigger recommendation, nothing changes, and they lose faith in the feature.

**Why it happens:** Simple correlation (look for symptom spikes and find which trigger scores were also elevated) is easy to implement but ignores confounding variables. It produces clean-looking insights that are statistically weak.

**Prevention:**
- Frame all correlations explicitly as "we noticed a pattern, not a cause." Copy: "On days after high stress, your redness score was 40% higher. This is a pattern worth exploring." NOT: "Stress is causing your flare-ups."
- Require a minimum number of data points before surfacing any correlation (e.g., 20+ log entries for both variables). Surface a "not enough data yet" state rather than weak-signal correlations.
- Show the confidence interval or data point count adjacent to every correlation card: "Based on 34 observations."
- Consider surfacing only the top 1-2 correlations rather than a ranked list — a long list encourages users to act on weak signals.

**Phase:** Trigger correlation feature phase; the copy guidelines must be established in Phase 1.

---

### Pitfall 16: Notification Fatigue Destroys Retention

**What goes wrong:** The app sends daily logging reminders. Users who miss one day get a reminder. Users who miss two days get a stronger reminder. Within 3 weeks, users are ignoring all push notifications. Push permission is revoked. The logging cadence collapses. All downstream features (correlation, AI) degrade because data density drops.

**Why it happens:** Retention loops look great in theory. "Daily active use = better AI" is a valid product goal. Notification cadence is tuned for engagement metrics rather than user experience.

**Warning signs:**
- Default notification frequency is daily with no user control
- Notifications increase in frequency after missed days (re-engagement pattern)
- Analytics show high notification send volume but low click-through rate

**Prevention:**
- Let users set their own logging cadence preference: daily, every 2 days, weekly. Default to every 2 days.
- One notification per logging window maximum. Never escalate frequency automatically.
- Notifications should feel like a check-in, not a demand. Copy: "Quick check — how's your skin today?" not "You haven't logged in 3 days!"
- Measure notification opt-out rate as a health metric in analytics. If it exceeds 20% in the first month, the cadence is too aggressive.

**Phase:** Daily logging flow phase. Notification strategy must be agreed before implementation.

---

## PWA & Platform Pitfalls

### Pitfall 17: iOS Push Notifications Have Fundamental Limitations

**What goes wrong:** iOS Safari did not support Web Push at all until iOS 16.4 (March 2023). Even on 16.4+, Web Push requires the user to install the PWA to the home screen first — notification permission cannot be requested from the browser tab. Teams build a notification-dependent feature (daily logging reminders) only to discover a significant portion of their iOS user base either can't receive them or hasn't installed the PWA.

**Warning signs:**
- Notification permission flow does not gate on "add to home screen" detection
- Analytics show large iOS Safari user base but low notification opt-in rate with no explanation

**Prevention:**
- Detect whether the app is running in standalone mode (`window.navigator.standalone` on iOS). If not, prompt "Install to home screen to enable daily reminders" before requesting notification permission.
- Treat push notifications as an enhancement, not a core retention mechanism. Build in-app reminders (badge, prompt on open) as the primary retention loop.
- Target iOS 16.4+ as the minimum for push support; gracefully degrade for older versions.

**Phase:** Notification and daily logging phase.

---

### Pitfall 18: Offline Sync Conflicts in Logging Data

**What goes wrong:** User logs a symptom score while offline (on the subway). Comes home, app syncs. User has also logged on a different device or the server has a scheduled daily record already. Conflict resolution is undefined. Data is either duplicated, dropped, or last-write-wins incorrectly. Time-series data with conflicts produces corrupted graphs.

**Why it happens:** Offline support is added as a PWA feature (service worker, cache-first) but the sync conflict strategy is never designed. "It'll be fine" is assumed.

**Prevention:**
- Use client-generated UUIDs for each log entry, not server-generated IDs. This makes duplicate detection trivial: if the UUID already exists in the server, the insert is idempotent.
- Design the sync strategy before building offline support: offline logs queue locally, sync sends all queued entries with their client-generated IDs, server deduplicates on ID.
- "Last write wins" is acceptable for symptom scores if timestamps are preserved — the user can see their own edit history. Document this decision.
- Test offline/sync with network throttling in browser devtools before shipping.

**Phase:** Logging infrastructure phase.

---

### Pitfall 19: Service Worker Update Cycle Confuses or Breaks Users

**What goes wrong:** Service worker caches old app shell. New version ships. Users on the old version don't see the update until they close and reopen the app — sometimes for days. If the new version changes API response shapes or data formats, cached old code making requests to the new API produces silent errors.

**Why it happens:** Service worker caching strategy is set to cache-first for performance and never revisited. The update flow is not explicitly designed.

**Prevention:**
- Use a `skipWaiting` + `clients.claim` strategy in the service worker so updates activate on next page load, not after a second close-and-reopen.
- Show an in-app "Update available — tap to reload" banner when a new service worker is waiting. Do not silently force reload (disruptive if user is mid-entry).
- Version the API and handle backward compatibility for one major version to allow stragglers on old service workers.

**Phase:** PWA infrastructure phase; revisit at every major version release.

---

## Affiliate & Monetization Pitfalls

### Pitfall 20: Recommending Products for Revenue Over User Benefit

**What goes wrong:** The recommendations engine surfaces Product A (which has a 12% affiliate commission) over Product B (which has a 4% commission) even when Product B is a better fit for the user's skin type. Over time, the affiliate incentive structure quietly distorts which products are recommended. Users notice suboptimal recommendations, churn, and the trust the product was built on is gone.

**Why it happens:** Affiliate revenue is a real business need. The algorithm that weights products by commission feels like a small business decision. There is no visible harm at launch. The distortion compounds over time.

**Prevention:**
- Separate recommendation logic from monetization logic completely in the codebase. The recommendation engine outputs a ranked list based purely on user profile match. A separate monetization layer then selects the affiliate URL for the top-ranked products. It does not rerank.
- Maintain a "why recommended" audit log: each product recommendation must have a stored rationale based on user data, not revenue weight.
- If a recommended product has no affiliate program, it still appears in recommendations. Never suppress a good recommendation because there's no commission.
- Disclose: "Glowify may earn a commission if you purchase through these links. Recommendations are based on your skin profile, not commissions."

**Phase:** Recommendations engine phase — the separation must be architectural, not a later refactor.

---

### Pitfall 21: Affiliate Link Rot Degrades Product Quality

**What goes wrong:** Affiliate links are hardcoded in the database or codebase. Products are discontinued. URLs change. Affiliate programs expire or switch networks. Users click a recommendation link and reach a 404 or a competitor's product. At scale, a significant percentage of affiliate links are broken at any given time.

**Why it happens:** Link validation is not a recurring maintenance task. It's tested once at insertion and never again.

**Prevention:**
- Build a link health check into the backend: scheduled job that verifies affiliate URLs return 200 (or expected redirect) weekly.
- Alert to Slack/email when a link returns 404 or 5xx for 2+ consecutive checks.
- Store affiliate links with an expiry date and a "fallback URL" (e.g., the brand's homepage) when the specific product link is dead.

**Phase:** Recommendations engine phase for architecture; ongoing operations task thereafter.

---

## UX & Engagement Pitfalls

### Pitfall 22: Quiz Is Too Long and Users Drop Before Seeing Value

**What goes wrong:** The onboarding quiz collects everything the product might need: skin type, skin tone, conditions, lifestyle, diet, sleep, stress, water intake, current products, budget, goals. This takes 5-8 minutes. A significant fraction of users — especially mobile users — abandon before completing it. Those who drop see no value (recommendations require quiz completion) and never return.

**Why it happens:** More data = better recommendations. Product teams want as much signal as possible. Each question feels necessary.

**Prevention:**
- Target quiz completion in under 3 minutes. This is approximately 8-10 questions maximum.
- Identify the 5 questions that produce the most differentiated recommendations and prioritize them. Other data can be collected progressively through the app over time.
- Show a progress bar. Show a preview of the recommendation format midway through ("You're almost there — here's what your routine will look like") to motivate completion.
- Track drop-off rate per question in analytics. Any question with >15% drop rate gets redesigned or removed.

**Phase:** Onboarding phase.

---

### Pitfall 23: Progress Graphs Don't Show Progress — Users Lose Motivation

**What goes wrong:** Symptom severity is self-reported on a scale. Real skin improvement is slow (weeks to months). Users log for 2 weeks, see a noisy flat line on the graph with no clear trend, and conclude the tracking isn't working or their skin isn't improving. They stop logging. The tracking loop collapses.

**Why it happens:** The graph shows raw data truthfully. But raw daily symptom scores are noisy — bad sleep one day, period, weather — and the trend is invisible in 2 weeks of data.

**Prevention:**
- Display a 7-day rolling average line over the raw data points. This smooths noise and makes trend direction visible.
- Show a "baseline vs. now" comparison from week 1 to the current week even with limited data. Even a marginal improvement feels meaningful when framed as a 20% reduction.
- Send a weekly "Your skin summary" notification: "This week your redness score averaged 4.2, down from 5.8 when you started." Concretize progress.
- Design the empty state for the graph (0-7 days of data) as motivational: "Log for 2 more weeks to see your first trend." Not just a blank chart.

**Phase:** Progress tracking phase; graph design is critical path for retention.

---

## Summary: Top 5 Critical Pitfalls to Address First

These five cause the most irreversible damage if discovered late.

| Rank | Pitfall | Why First | Phase |
|------|---------|-----------|-------|
| 1 | **Inadvertent Medical Claims** (Pitfall 1) | FTC/FDA enforcement risk; copy must be right from day 1 because fixing it after public launch means correcting cached pages, social shares, and app store copy | Phase 1 — content guidelines |
| 2 | **Under-Designed Time-Series Schema** (Pitfall 13) | A wrong schema means a painful migration across all user data after launch. The fix gets harder as data volume grows. Cannot be retroactively corrected without downtime | Tracking infrastructure phase |
| 3 | **Client-Side Encryption Without Key Recovery** (Pitfall 9) | If a user loses access to their photos because key recovery wasn't designed, that is permanent, irreversible data loss. Trust damage from this is severe in a health context | Photo vault phase — before any encryption ships |
| 4 | **GDPR Health Data Classification** (Pitfall 2) | If the consent flow is wrong at launch and EU users sign up, you cannot retroactively obtain correct consent. You must delete their data and restart. Better to design correctly before first EU user | Auth/account phase |
| 5 | **AI Before Data Exists** (Pitfall 5) | Building ML infrastructure before real user data is available wastes 1-2 sprint cycles and produces a system with no signal. The rule engine ships first; ML gates on data density milestones | AI personalization phase — explicitly deferred |

---

**Confidence notes:**
- Legal/regulatory claims (HIPAA, GDPR, FTC): MEDIUM confidence. The analysis matches established interpretations as of Aug 2025 but regulations update and enforcement priorities shift. Have an attorney review before EU launch and before any health claim appears in public copy.
- Technical pitfalls (camera API, service worker, encryption): HIGH confidence. These are well-documented browser behaviors.
- AI/ML pitfalls: HIGH confidence. These are structural patterns observed repeatedly across health-tech products.
- Business/affiliate pitfalls: MEDIUM-HIGH confidence. Based on documented FTC guidance and common patterns in affiliate-monetized apps.
