import { describe, it, expect } from 'vitest';
import { quizAnswersSchema } from '@/lib/schemas/quiz';

describe('quizAnswersSchema', () => {
  it('validates correct input', () => {
    const result = quizAnswersSchema.parse({ skinType: 'oily', conditionTags: ['acne'] });
    expect(result.skinType).toBe('oily');
    expect(result.conditionTags).toEqual(['acne']);
  });

  it('rejects invalid skinType', () => {
    expect(() =>
      quizAnswersSchema.parse({ skinType: 'invalid', conditionTags: ['acne'] })
    ).toThrow();
  });

  it('rejects empty conditionTags', () => {
    expect(() =>
      quizAnswersSchema.parse({ skinType: 'oily', conditionTags: [] })
    ).toThrow();
  });

  it('accepts optional lifestyle fields', () => {
    const result = quizAnswersSchema.parse({
      skinType: 'dry',
      conditionTags: ['rosacea'],
      lifestyle: { sleepHours: 8, stressLevel: 3 },
    });
    expect(result.lifestyle?.sleepHours).toBe(8);
  });

  it('rejects existingProducts exceeding 20 items', () => {
    expect(() =>
      quizAnswersSchema.parse({
        skinType: 'normal',
        conditionTags: ['other'],
        existingProducts: Array(21).fill('product'),
      })
    ).toThrow();
  });
});
