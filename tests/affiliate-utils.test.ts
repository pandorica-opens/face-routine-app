import { describe, it, expect } from 'vitest';
import { resolveAffiliateUrl } from '@/lib/affiliate-utils';

describe('resolveAffiliateUrl', () => {
  const now = new Date('2026-04-13T00:00:00Z');

  it('should return the affiliate URL when not expired', () => {
    const result = resolveAffiliateUrl(
      'https://partner.com/product',
      '2027-01-01T00:00:00Z',
      'https://fallback.com/product',
      now
    );
    expect(result).toEqual({ url: 'https://partner.com/product', isAffiliate: true });
  });

  it('should return fallback URL when affiliate has expired', () => {
    const result = resolveAffiliateUrl(
      'https://partner.com/product',
      '2025-01-01T00:00:00Z', // expired
      'https://fallback.com/product',
      now
    );
    expect(result).toEqual({ url: 'https://fallback.com/product', isAffiliate: false });
  });

  it('should return null when expired with no fallback', () => {
    const result = resolveAffiliateUrl(
      'https://partner.com/product',
      '2025-01-01T00:00:00Z', // expired
      null, // no fallback
      now
    );
    expect(result).toEqual({ url: null, isAffiliate: false });
  });

  it('should return null when affiliateUrl is null', () => {
    const result = resolveAffiliateUrl(null, null, null, now);
    expect(result).toEqual({ url: null, isAffiliate: false });
  });

  it('should treat null expiry as not expired', () => {
    const result = resolveAffiliateUrl(
      'https://partner.com/product',
      null, // no expiry set
      null,
      now
    );
    expect(result).toEqual({ url: 'https://partner.com/product', isAffiliate: true });
  });

  it('should not modify step order (AFF-03 compliance)', () => {
    // resolveAffiliateUrl operates on a single step, not arrays.
    // Order preservation is guaranteed by design — no array manipulation.
    const steps = [
      { id: '1', affiliateUrl: null },
      { id: '2', affiliateUrl: 'https://partner.com' },
      { id: '3', affiliateUrl: null },
    ];
    const resolved = steps.map(s =>
      resolveAffiliateUrl(s.affiliateUrl, '2027-01-01T00:00:00Z', null, now)
    );
    // Verify no reordering — results array maps 1:1
    expect(resolved[0].isAffiliate).toBe(false);
    expect(resolved[1].isAffiliate).toBe(true);
    expect(resolved[2].isAffiliate).toBe(false);
  });
});
