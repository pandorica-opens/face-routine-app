// Cadence interval map in milliseconds
const CADENCE_INTERVALS: Record<string, number> = {
  daily: 24 * 60 * 60 * 1000,
  every_2_days: 48 * 60 * 60 * 1000,
  weekly: 168 * 60 * 60 * 1000,
};

/**
 * Pure eligibility function — determines whether a user should receive a
 * push notification now based on their cadence preference and when they were
 * last notified (LOG-11: at most one push per chosen cadence window).
 *
 * Exported for unit testing without pulling in DB dependencies.
 */
export function isEligibleForNotification(cadence: string, lastNotifiedAt: Date | null): boolean {
  if (cadence === 'off') return false;
  if (lastNotifiedAt === null) return true;

  const intervalMs = CADENCE_INTERVALS[cadence];
  if (!intervalMs) return false;

  return Date.now() >= lastNotifiedAt.getTime() + intervalMs;
}
