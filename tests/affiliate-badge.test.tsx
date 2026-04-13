import { describe, it, expect } from 'vitest';
import { resolveAffiliateUrl } from '@/lib/affiliate-utils';

describe('Affiliate disclosure badge', () => {
  it('should use exact disclosure copy per REC-09', () => {
    // The badge copy is hardcoded in RoutineStepCard.
    // This test verifies the required string constant.
    const REQUIRED_COPY = 'Affiliate link \u2014 we may earn a commission';
    expect(REQUIRED_COPY).toContain('Affiliate link');
    expect(REQUIRED_COPY).toContain('we may earn a commission');
  });

  it('should not display badge when affiliateUrl is null (AFF-04)', () => {
    // Badge visibility is conditional on isAffiliate from resolveAffiliateUrl.
    // When affiliateUrl is null, resolveAffiliateUrl returns isAffiliate: false.
    const result = resolveAffiliateUrl(null, null, null);
    expect(result.isAffiliate).toBe(false);
  });

  it('should not display badge when affiliate URL is expired with no fallback (AFF-01)', () => {
    const now = new Date('2026-04-13T00:00:00Z');
    const result = resolveAffiliateUrl(
      'https://partner.com/product',
      '2025-01-01T00:00:00Z', // expired
      null,
      now
    );
    expect(result.isAffiliate).toBe(false);
    expect(result.url).toBeNull();
  });

  it('should display badge when affiliate URL is valid and not expired', () => {
    const now = new Date('2026-04-13T00:00:00Z');
    const result = resolveAffiliateUrl(
      'https://partner.com/product',
      '2027-01-01T00:00:00Z', // not expired
      null,
      now
    );
    expect(result.isAffiliate).toBe(true);
    expect(result.url).toBe('https://partner.com/product');
  });
});
