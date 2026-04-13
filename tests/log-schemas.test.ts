import { describe, it, expect } from 'vitest';
import {
  symptomEntrySchema,
  triggerEntrySchema,
  submitLogSchema,
} from '@/lib/schemas/log';

const validUuid = '550e8400-e29b-41d4-a716-446655440000';

describe('symptomEntrySchema', () => {
  it('accepts valid symptom entry', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      condition: 'acne',
      severity: 5,
      bodyRegion: 'cheek',
    });
    expect(result.success).toBe(true);
  });

  it('accepts entry without optional bodyRegion', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      condition: 'rosacea',
      severity: 7,
    });
    expect(result.success).toBe(true);
  });

  it('rejects severity 0 (below minimum)', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      condition: 'acne',
      severity: 0,
    });
    expect(result.success).toBe(false);
  });

  it('rejects severity 11 (above maximum)', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      condition: 'acne',
      severity: 11,
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing condition', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      severity: 5,
    });
    expect(result.success).toBe(false);
  });

  it('rejects empty condition string', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      condition: '',
      severity: 5,
    });
    expect(result.success).toBe(false);
  });

  it('rejects non-integer severity', () => {
    const result = symptomEntrySchema.safeParse({
      id: validUuid,
      condition: 'acne',
      severity: 5.5,
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid UUID for id', () => {
    const result = symptomEntrySchema.safeParse({
      id: 'not-a-uuid',
      condition: 'acne',
      severity: 5,
    });
    expect(result.success).toBe(false);
  });
});

describe('triggerEntrySchema', () => {
  it('accepts valid trigger entry', () => {
    const result = triggerEntrySchema.safeParse({
      id: validUuid,
      triggerType: 'food',
      triggerValue: 'dairy',
    });
    expect(result.success).toBe(true);
  });

  it('accepts all valid triggerType values', () => {
    const types = ['product', 'food', 'sleep', 'stress', 'environment'] as const;
    for (const t of types) {
      const result = triggerEntrySchema.safeParse({
        id: validUuid,
        triggerType: t,
        triggerValue: 'test',
      });
      expect(result.success, `Expected ${t} to be valid`).toBe(true);
    }
  });

  it('accepts optional quantity as string', () => {
    const result = triggerEntrySchema.safeParse({
      id: validUuid,
      triggerType: 'sleep',
      triggerValue: '7 hours',
      quantity: '7.5',
    });
    expect(result.success).toBe(true);
  });

  it('rejects unknown triggerType', () => {
    const result = triggerEntrySchema.safeParse({
      id: validUuid,
      triggerType: 'weather',
      triggerValue: 'hot',
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing triggerValue', () => {
    const result = triggerEntrySchema.safeParse({
      id: validUuid,
      triggerType: 'food',
    });
    expect(result.success).toBe(false);
  });

  it('rejects empty triggerValue', () => {
    const result = triggerEntrySchema.safeParse({
      id: validUuid,
      triggerType: 'stress',
      triggerValue: '',
    });
    expect(result.success).toBe(false);
  });
});

describe('submitLogSchema', () => {
  it('accepts valid log with one symptom', () => {
    const result = submitLogSchema.safeParse({
      symptoms: [{ id: validUuid, condition: 'acne', severity: 5 }],
      loggedAt: '2026-04-13T10:00:00Z',
    });
    expect(result.success).toBe(true);
  });

  it('accepts empty triggers array explicitly', () => {
    const result = submitLogSchema.safeParse({
      symptoms: [{ id: validUuid, condition: 'acne', severity: 5 }],
      triggers: [],
      loggedAt: '2026-04-13T10:00:00Z',
    });
    expect(result.success).toBe(true);
  });

  it('defaults triggers to empty array when not provided', () => {
    const result = submitLogSchema.safeParse({
      symptoms: [{ id: validUuid, condition: 'acne', severity: 5 }],
      loggedAt: '2026-04-13T10:00:00Z',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.triggers).toEqual([]);
    }
  });

  it('requires at least one symptom entry', () => {
    const result = submitLogSchema.safeParse({
      symptoms: [],
      loggedAt: '2026-04-13T10:00:00Z',
    });
    expect(result.success).toBe(false);
  });

  it('accepts optional notes', () => {
    const result = submitLogSchema.safeParse({
      symptoms: [{ id: validUuid, condition: 'eczema', severity: 3 }],
      loggedAt: '2026-04-13T10:00:00Z',
      notes: 'Feeling better today',
    });
    expect(result.success).toBe(true);
  });

  it('rejects notes exceeding 500 characters', () => {
    const result = submitLogSchema.safeParse({
      symptoms: [{ id: validUuid, condition: 'acne', severity: 5 }],
      loggedAt: '2026-04-13T10:00:00Z',
      notes: 'a'.repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it('rejects missing symptoms field', () => {
    const result = submitLogSchema.safeParse({
      loggedAt: '2026-04-13T10:00:00Z',
    });
    expect(result.success).toBe(false);
  });
});
