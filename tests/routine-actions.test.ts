import { describe, it, expect } from 'vitest';
import { editStepSchema, addStepSchema, stepIdSchema } from '@/lib/schemas/routine';

describe('editStep schema', () => {
  it('should accept valid edit input', () => {
    const result = editStepSchema.safeParse({
      stepId: '550e8400-e29b-41d4-a716-446655440000',
      productName: 'Gentle Cleanser',
      productCategory: 'cleanser',
      instructions: 'Apply morning and evening',
    });
    expect(result.success).toBe(true);
  });

  it('should reject empty product name', () => {
    const result = editStepSchema.safeParse({
      stepId: '550e8400-e29b-41d4-a716-446655440000',
      productName: '',
      productCategory: 'cleanser',
    });
    expect(result.success).toBe(false);
  });

  it('should reject invalid product category', () => {
    const result = editStepSchema.safeParse({
      stepId: '550e8400-e29b-41d4-a716-446655440000',
      productName: 'Test',
      productCategory: 'invalid_category',
    });
    expect(result.success).toBe(false);
  });
});

describe('addStep schema', () => {
  it('should accept valid add input with timeOfDay', () => {
    const result = addStepSchema.safeParse({
      productName: 'SPF 50',
      productCategory: 'spf',
      timeOfDay: 'am',
      instructions: 'Apply last in morning routine',
    });
    expect(result.success).toBe(true);
  });

  it('should reject missing timeOfDay', () => {
    const result = addStepSchema.safeParse({
      productName: 'SPF 50',
      productCategory: 'spf',
    });
    expect(result.success).toBe(false);
  });
});

describe('stepId schema', () => {
  it('should accept valid UUID', () => {
    const result = stepIdSchema.safeParse({ stepId: '550e8400-e29b-41d4-a716-446655440000' });
    expect(result.success).toBe(true);
  });

  it('should reject non-UUID string', () => {
    const result = stepIdSchema.safeParse({ stepId: 'not-a-uuid' });
    expect(result.success).toBe(false);
  });
});
