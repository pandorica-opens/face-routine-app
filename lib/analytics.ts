/**
 * Typed analytics event wrappers for PostHog.
 * All PostHog calls go through this module — never call posthog.capture() directly.
 *
 * PostHog is initialized in cookieless mode (persistence: 'memory').
 * No PII is sent in event properties — only pseudonymous identifiers.
 */
import posthog from 'posthog-js';

function capture(event: string, properties?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  // Guard: PostHog not yet initialized (SSR or missing POSTHOG_KEY)
  if (!posthog.__loaded) return;
  posthog.capture(event, properties);
}

export const analytics = {
  // ── Auth events (Phase 1) ──────────────────────────────────────────
  signUpCompleted: (method: 'email' | 'google' | 'apple') =>
    capture('sign_up_completed', { method }),

  signInCompleted: (method: 'email' | 'google' | 'apple') =>
    capture('sign_in_completed', { method }),

  // ── GDPR consent events (Phase 1) ─────────────────────────────────
  wellnessDisclaimerAcknowledged: () =>
    capture('wellness_disclaimer_acknowledged'),

  aiConsentGranted: () =>
    capture('ai_consent_granted'),

  aiConsentSkipped: () =>
    capture('ai_consent_skipped'),

  // ── PWA events (Phase 1) ──────────────────────────────────────────
  pwaInstallPromptShown: () =>
    capture('pwa_install_prompt_shown'),

  pwaInstalled: () =>
    capture('pwa_installed'),

  // ── Quiz funnel stubs (wired now per D-16 — emitted in Phase 2) ───
  quizStarted: () =>
    capture('quiz_started'),

  quizStepCompleted: (step: number, total: number) =>
    capture('quiz_step_completed', { step, total }),

  quizCompleted: () =>
    capture('quiz_completed'),

  // ── Routine view stub (Phase 2 will emit) ─────────────────────────
  routineViewed: () =>
    capture('routine_viewed'),

  // ── Log events (Phase 4) ──────────────────────────────────────────
  // PRIV-01: No health data (severity scores, conditions, trigger values) sent to analytics.
  logSubmitted: (properties: {
    symptom_count: number;
    trigger_count: number;
    has_notes: boolean;
    is_backfill: boolean;
  }) => capture('log_submitted', properties),

  logEdited: (properties: { log_date: string }) =>
    capture('log_edited', properties),

  logDeleted: (properties: { log_date: string }) =>
    capture('log_deleted', properties),

  // ANA-08: Push notification opt-out tracking
  pushNotificationOptedOut: () =>
    capture('push_notification_opted_out'),
} as const;
