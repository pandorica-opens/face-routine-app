/**
 * Post-ranking affiliate URL resolution (AFF-03, D-13).
 * This utility resolves the affiliate URL for a step, checking expiry
 * and falling back as needed. It NEVER reorders or filters steps.
 */

export interface AffiliateResolution {
  url: string | null;
  isAffiliate: boolean;
}

/**
 * Resolve the effective affiliate URL for a routine step.
 * - If affiliateUrl is null -> { url: null, isAffiliate: false }
 * - If affiliateUrl is present and not expired -> { url: affiliateUrl, isAffiliate: true }
 * - If affiliateUrl is present but expired:
 *   - If fallback exists -> { url: fallbackUrl, isAffiliate: false }
 *   - If no fallback -> { url: null, isAffiliate: false }
 *
 * Per AFF-03: this function is called AFTER ranking. It does not sort or filter.
 * Per AFF-04: steps are always displayed regardless of affiliate URL presence.
 * Per Pitfall 5: expiry is checked at render time, not just in background jobs.
 */
export function resolveAffiliateUrl(
  affiliateUrl: string | null,
  affiliateExpiry: string | Date | null,
  affiliateFallbackUrl: string | null,
  now: Date = new Date()
): AffiliateResolution {
  if (!affiliateUrl) {
    return { url: null, isAffiliate: false };
  }

  const isExpired = affiliateExpiry
    ? new Date(affiliateExpiry).getTime() < now.getTime()
    : false;

  if (isExpired) {
    return {
      url: affiliateFallbackUrl ?? null,
      isAffiliate: false,
    };
  }

  return { url: affiliateUrl, isAffiliate: true };
}
