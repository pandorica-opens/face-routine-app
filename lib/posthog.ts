import posthog from 'posthog-js';

export function initPostHog(): void {
  if (typeof window === 'undefined') return; // SSR guard
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return; // skip if not configured

  // Already initialized guard
  if (posthog.__loaded) return;

  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com',
    persistence: 'memory',           // PRIV-06: cookieless — no localStorage, no cookies
    autocapture: false,              // Health app: explicit events only
    capture_pageview: false,         // Manual pageview tracking only
    disable_session_recording: true, // Privacy: no session replay
    loaded: (ph) => {
      if (process.env.NODE_ENV === 'development') {
        ph.debug(); // verbose logging in dev only
      }
    },
  });
}

/**
 * Call after successful login to link PostHog anonymous ID to user.
 * Per PRIV-06: userId is pseudonymous — PostHog receives userId, not email.
 */
export function identifyUser(userId: string): void {
  if (typeof window === 'undefined') return;
  posthog.identify(userId);
}

/**
 * Call on sign-out to clear the in-memory PostHog state.
 */
export function resetPostHog(): void {
  if (typeof window === 'undefined') return;
  posthog.reset();
}
