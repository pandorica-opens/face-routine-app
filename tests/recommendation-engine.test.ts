import { describe, it, expect } from 'vitest';
import { generateRoutine, type StepTemplate } from '@/lib/recommendation-engine';

const CLINICAL_WORDS = [
  /\btr[ea]+ts?\b/gi,
  /\bcures?\b/gi,
  /\bdiagnoses?\b/gi,
  /\bclinically\s+proven\b/gi,
  /\bmedically\s+proven\b/gi,
  /\bdermatologist[-\s]approved\b/gi,
];

function hasClinicalLanguage(text: string): boolean {
  return CLINICAL_WORDS.some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(text);
  });
}

describe('generateRoutine', () => {
  // Test 1: oily skin base routine
  it('oily skin returns AM cleanser + moisturizer + SPF, PM cleanser + moisturizer', () => {
    const steps = generateRoutine('oily', []);
    const amSteps = steps.filter((s) => s.timeOfDay === 'am');
    const pmSteps = steps.filter((s) => s.timeOfDay === 'pm');

    const amCategories = amSteps.map((s) => s.productCategory);
    expect(amCategories).toContain('cleanser');
    expect(amCategories).toContain('moisturizer');
    expect(amCategories).toContain('spf');

    const pmCategories = pmSteps.map((s) => s.productCategory);
    expect(pmCategories).toContain('cleanser');
    expect(pmCategories).toContain('moisturizer');
  });

  // Test 2: dry skin — hydrating/cream-based products
  it('dry skin returns AM steps with hydrating/cream-based products', () => {
    const steps = generateRoutine('dry', []);
    const allText = steps.map((s) => `${s.productName} ${s.instructions}`).join(' ').toLowerCase();
    const hasHydrating = allText.includes('hydrat') || allText.includes('cream') || allText.includes('ceramide') || allText.includes('rich');
    expect(hasHydrating).toBe(true);
  });

  // Test 3: sensitive skin — gentle/fragrance-free products
  it('sensitive skin returns AM steps with gentle/fragrance-free products', () => {
    const steps = generateRoutine('sensitive', []);
    const allText = steps.map((s) => `${s.productName} ${s.instructions}`).join(' ').toLowerCase();
    const hasGentle = allText.includes('gentle') || allText.includes('fragrance-free') || allText.includes('fragrance free') || allText.includes('calming');
    expect(hasGentle).toBe(true);
  });

  // Test 4: normal skin — basic AM/PM routine
  it('normal skin returns a basic AM/PM routine', () => {
    const steps = generateRoutine('normal', []);
    const amSteps = steps.filter((s) => s.timeOfDay === 'am');
    const pmSteps = steps.filter((s) => s.timeOfDay === 'pm');
    expect(amSteps.length).toBeGreaterThanOrEqual(3);
    expect(pmSteps.length).toBeGreaterThanOrEqual(2);
  });

  // Test 5: combination skin — routine exists
  it('combination skin returns a routine', () => {
    const steps = generateRoutine('combination', []);
    expect(steps.length).toBeGreaterThan(0);
    const amSteps = steps.filter((s) => s.timeOfDay === 'am');
    const pmSteps = steps.filter((s) => s.timeOfDay === 'pm');
    expect(amSteps.length).toBeGreaterThanOrEqual(1);
    expect(pmSteps.length).toBeGreaterThanOrEqual(1);
  });

  // Test 6: acne condition adds BHA treatment step
  it('acne condition adds a BHA treatment step in PM', () => {
    const steps = generateRoutine('oily', ['acne']);
    const treatments = steps.filter(
      (s) => s.timeOfDay === 'pm' && s.productCategory === 'treatment'
    );
    expect(treatments.length).toBeGreaterThanOrEqual(1);
    const treatmentText = treatments.map((s) => `${s.productName} ${s.instructions}`).join(' ').toLowerCase();
    const hasBHA = treatmentText.includes('salicylic') || treatmentText.includes('bha');
    expect(hasBHA).toBe(true);
  });

  // Test 7: eczema condition adds ceramide/barrier repair step
  it('eczema condition adds a ceramide/barrier repair treatment step', () => {
    const steps = generateRoutine('dry', ['eczema']);
    const treatments = steps.filter((s) => s.productCategory === 'treatment');
    expect(treatments.length).toBeGreaterThanOrEqual(1);
    const treatmentText = treatments.map((s) => `${s.productName} ${s.instructions}`).join(' ').toLowerCase();
    const hasBarrier = treatmentText.includes('ceramide') || treatmentText.includes('barrier');
    expect(hasBarrier).toBe(true);
  });

  // Test 8: rosacea condition adds niacinamide serum step
  it('rosacea condition adds a niacinamide serum step in AM', () => {
    const steps = generateRoutine('sensitive', ['rosacea']);
    const treatments = steps.filter(
      (s) => s.timeOfDay === 'am' && s.productCategory === 'treatment'
    );
    expect(treatments.length).toBeGreaterThanOrEqual(1);
    const treatmentText = treatments.map((s) => `${s.productName} ${s.instructions}`).join(' ').toLowerCase();
    expect(treatmentText.includes('niacinamide')).toBe(true);
  });

  // Test 9: multiple conditions add multiple treatment steps
  it('multiple conditions (acne + rosacea) add both treatment steps', () => {
    const steps = generateRoutine('oily', ['acne', 'rosacea']);
    const treatments = steps.filter((s) => s.productCategory === 'treatment');
    expect(treatments.length).toBeGreaterThanOrEqual(2);
  });

  // Test 10: no duplicate productCategory+timeOfDay combos
  it('does NOT duplicate productCategory+timeOfDay combinations', () => {
    const steps = generateRoutine('oily', ['acne', 'rosacea']);
    const keys = steps.map((s) => `${s.productCategory}:${s.timeOfDay}`);
    const unique = new Set(keys);
    expect(unique.size).toBe(keys.length);
  });

  // Test 11: no clinical language in any instructions
  it('no clinical language in any step instructions', () => {
    const allSkinTypes = ['oily', 'dry', 'combination', 'sensitive', 'normal'] as const;
    const allConditions = ['acne', 'rosacea', 'eczema'];

    for (const skinType of allSkinTypes) {
      for (const conditions of [[], allConditions]) {
        const steps = generateRoutine(skinType, conditions);
        for (const step of steps) {
          const text = `${step.productName} ${step.instructions}`;
          expect(hasClinicalLanguage(text), `Clinical language found in: "${text}"`).toBe(false);
        }
      }
    }
  });

  // Test 12: every step has all required fields non-empty
  it('every returned step has non-empty productCategory, productName, instructions, and timeOfDay', () => {
    const steps = generateRoutine('oily', ['acne']);
    for (const step of steps) {
      expect(step.productCategory).toBeTruthy();
      expect(step.productName).toBeTruthy();
      expect(step.instructions).toBeTruthy();
      expect(step.timeOfDay).toBeTruthy();
    }
  });

  // Test 13: unknown skin type falls back to normal
  it('unknown skin type falls back to normal routine', () => {
    const unknownSteps = generateRoutine('unknown_type', []);
    const normalSteps = generateRoutine('normal', []);
    expect(unknownSteps).toEqual(normalSteps);
  });

  // Test 14: SPF is always last AM step
  it('SPF is always the last AM step', () => {
    const skinTypes = ['oily', 'dry', 'combination', 'sensitive', 'normal'];
    for (const skinType of skinTypes) {
      const steps = generateRoutine(skinType, []);
      const amSteps = steps.filter((s) => s.timeOfDay === 'am');
      const lastAm = amSteps[amSteps.length - 1];
      expect(lastAm.productCategory, `SPF should be last AM step for ${skinType}`).toBe('spf');
    }
  });

  // Bonus: oily with no conditions has at least 5 steps total
  it('oily skin with no conditions returns at least 5 steps (3 AM + 2 PM)', () => {
    const steps = generateRoutine('oily', []);
    expect(steps.length).toBeGreaterThanOrEqual(5);
  });

  // Bonus: oily + acne returns at least 6 steps
  it('oily skin with acne returns at least 6 steps', () => {
    const steps = generateRoutine('oily', ['acne']);
    expect(steps.length).toBeGreaterThanOrEqual(6);
  });
});
