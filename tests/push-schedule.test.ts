import { describe, it, expect } from 'vitest';
import { isEligibleForNotification } from '@/lib/push-utils';

describe('isEligibleForNotification', () => {
  it('returns true when cadence is daily and lastNotifiedAt is null (never notified)', () => {
    expect(isEligibleForNotification('daily', null)).toBe(true);
  });

  it('returns true when cadence is daily and lastNotifiedAt was 25 hours ago', () => {
    const lastNotifiedAt = new Date(Date.now() - 25 * 60 * 60 * 1000);
    expect(isEligibleForNotification('daily', lastNotifiedAt)).toBe(true);
  });

  it('returns false when cadence is daily and lastNotifiedAt was 2 hours ago', () => {
    const lastNotifiedAt = new Date(Date.now() - 2 * 60 * 60 * 1000);
    expect(isEligibleForNotification('daily', lastNotifiedAt)).toBe(false);
  });

  it('returns true when cadence is every_2_days and lastNotifiedAt was 49 hours ago', () => {
    const lastNotifiedAt = new Date(Date.now() - 49 * 60 * 60 * 1000);
    expect(isEligibleForNotification('every_2_days', lastNotifiedAt)).toBe(true);
  });

  it('returns false when cadence is every_2_days and lastNotifiedAt was 20 hours ago', () => {
    const lastNotifiedAt = new Date(Date.now() - 20 * 60 * 60 * 1000);
    expect(isEligibleForNotification('every_2_days', lastNotifiedAt)).toBe(false);
  });

  it('returns true when cadence is weekly and lastNotifiedAt was 8 days ago', () => {
    const lastNotifiedAt = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    expect(isEligibleForNotification('weekly', lastNotifiedAt)).toBe(true);
  });

  it('returns false when cadence is weekly and lastNotifiedAt was 3 days ago', () => {
    const lastNotifiedAt = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    expect(isEligibleForNotification('weekly', lastNotifiedAt)).toBe(false);
  });

  it('returns false when cadence is off regardless of lastNotifiedAt', () => {
    expect(isEligibleForNotification('off', null)).toBe(false);
    expect(isEligibleForNotification('off', new Date(0))).toBe(false);
    expect(isEligibleForNotification('off', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))).toBe(false);
  });
});
