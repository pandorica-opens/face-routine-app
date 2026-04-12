// Pure TypeScript recommendation engine — no I/O, no DB imports, no side effects.
// Called from Server Actions (Plan 04) only.

export type TimeOfDay = 'am' | 'pm';

export interface StepTemplate {
  timeOfDay: TimeOfDay;
  productCategory: string; // 'cleanser' | 'moisturizer' | 'treatment' | 'spf'
  productName: string;
  instructions: string;
}

// ── Base routines per skin type ────────────────────────────────────────────────
// NOTE: SPF step must always appear last in AM steps — enforced by generateRoutine.

const BASE_ROUTINES: Record<string, StepTemplate[]> = {
  oily: [
    {
      timeOfDay: 'am',
      productCategory: 'cleanser',
      productName: 'Foaming gel cleanser',
      instructions:
        'Users with oily skin often find a foaming cleanser may support a fresher complexion. Massage gently onto wet skin for 30 seconds, then rinse.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'moisturizer',
      productName: 'Oil-free lightweight moisturizer',
      instructions:
        'Users with oily skin often find an oil-free formula may support hydration without adding shine. Apply a small amount after cleansing.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'spf',
      productName: 'SPF 30+ oil-free sunscreen',
      instructions:
        'Apply daily as the final step of your morning routine. Users often find broad-spectrum SPF may support skin health over time.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'cleanser',
      productName: 'Gentle foaming cleanser',
      instructions:
        'Users with oily skin often find an evening cleanse may support cleaner-looking pores. Massage gently, then rinse thoroughly.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'moisturizer',
      productName: 'Lightweight gel moisturizer',
      instructions:
        'Users with oily skin often find a gel-based moisturizer may support overnight hydration without heaviness. Apply after cleansing.',
    },
  ],

  dry: [
    {
      timeOfDay: 'am',
      productCategory: 'cleanser',
      productName: 'Cream cleanser',
      instructions:
        'Users with dry skin often find a cream cleanser may support a comfortable cleanse without stripping moisture. Apply to dry or damp skin, then rinse.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'moisturizer',
      productName: 'Rich moisturizer with ceramides',
      instructions:
        'Users with dry skin often find a ceramide-rich, hydrating cream may support a softer skin feel. Apply generously after cleansing.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'spf',
      productName: 'SPF 30+ moisturizing sunscreen',
      instructions:
        'Apply as the final morning step. Users often find a moisturizing SPF formula may support both protection and hydration.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'cleanser',
      productName: 'Gentle cream cleanser',
      instructions:
        'Users with dry skin often find a cream-based evening cleanser may support comfort after cleansing. Rinse with lukewarm water.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'moisturizer',
      productName: 'Overnight repair cream',
      instructions:
        'Users with dry skin often find a rich overnight cream may support skin recovery while sleeping. Apply liberally as the last step.',
    },
  ],

  combination: [
    {
      timeOfDay: 'am',
      productCategory: 'cleanser',
      productName: 'Gentle gel cleanser',
      instructions:
        'Users with combination skin often find a gentle gel cleanser may support balanced cleansing across the face. Massage onto wet skin and rinse.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'moisturizer',
      productName: 'Lightweight moisturizer (oil-free for T-zone)',
      instructions:
        'Users with combination skin often find a lightweight oil-free formula may support hydration where needed. Focus heavier application on drier areas.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'spf',
      productName: 'SPF 30+ broad-spectrum sunscreen',
      instructions:
        'Apply as the last morning step. Users often find consistent SPF use may support overall skin health.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'cleanser',
      productName: 'Gentle gel cleanser',
      instructions:
        'Users with combination skin often find an evening cleanse may support removing daily buildup. Rinse thoroughly with lukewarm water.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'moisturizer',
      productName: 'Balancing moisturizer',
      instructions:
        'Users with combination skin often find a balancing moisturizer may support a more even skin feel overnight. Apply after cleansing.',
    },
  ],

  sensitive: [
    {
      timeOfDay: 'am',
      productCategory: 'cleanser',
      productName: 'Fragrance-free micellar cleanser',
      instructions:
        'Users with sensitive skin often find a fragrance-free micellar cleanser may support gentle cleansing. Gently apply with a cotton pad or rinse off with lukewarm water.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'moisturizer',
      productName: 'Fragrance-free calming moisturizer',
      instructions:
        'Users with sensitive skin often find a fragrance-free, calming formula may support comfort throughout the day. Apply a gentle amount after cleansing.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'spf',
      productName: 'Mineral SPF 30+ sunscreen',
      instructions:
        'Apply as the final morning step. Users with sensitive skin often find mineral SPF may support protection with less irritation.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'cleanser',
      productName: 'Fragrance-free micellar cleanser',
      instructions:
        'Users with sensitive skin often find a fragrance-free gentle cleanser may support comfortable evening cleansing. Avoid rubbing — rinse or pat off.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'moisturizer',
      productName: 'Fragrance-free night cream',
      instructions:
        'Users with sensitive skin often find a gentle, fragrance-free night cream may support overnight skin recovery. Apply after cleansing.',
    },
  ],

  normal: [
    {
      timeOfDay: 'am',
      productCategory: 'cleanser',
      productName: 'Gentle cleanser',
      instructions:
        'Users with normal skin often find a gentle daily cleanser may support a fresh complexion. Massage onto wet skin for 30 seconds, then rinse.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'moisturizer',
      productName: 'Daily moisturizer',
      instructions:
        'Users with normal skin often find a daily moisturizer may support a comfortable skin feel. Apply after cleansing each morning.',
    },
    {
      timeOfDay: 'am',
      productCategory: 'spf',
      productName: 'SPF 30+ sunscreen',
      instructions:
        'Apply as the last morning step. Users often find daily SPF may support long-term skin health.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'cleanser',
      productName: 'Gentle cleanser',
      instructions:
        'Users with normal skin often find a gentle evening cleanse may support clean, comfortable skin overnight. Rinse thoroughly.',
    },
    {
      timeOfDay: 'pm',
      productCategory: 'moisturizer',
      productName: 'Night moisturizer',
      instructions:
        'Users with normal skin often find a night moisturizer may support overnight hydration. Apply after evening cleansing.',
    },
  ],
};

// ── Condition-specific additions ───────────────────────────────────────────────

const CONDITION_ADDITIONS: Record<string, StepTemplate[]> = {
  acne: [
    {
      timeOfDay: 'pm',
      productCategory: 'treatment',
      productName: 'BHA exfoliant (2% salicylic acid)',
      instructions:
        'Users with acne-prone skin often find this may support clearer skin. Apply 2-3x weekly to problem areas.',
    },
  ],

  rosacea: [
    {
      timeOfDay: 'am',
      productCategory: 'treatment',
      productName: 'Niacinamide serum (5-10%)',
      instructions:
        'Users with rosacea often find niacinamide may support calmer-looking skin. Apply after cleansing.',
    },
  ],

  eczema: [
    {
      timeOfDay: 'pm',
      productCategory: 'treatment',
      productName: 'Ceramide barrier repair cream',
      instructions:
        'Users with eczema often find a ceramide-rich cream may support skin barrier recovery. Apply generously.',
    },
  ],

  combination: [
    {
      timeOfDay: 'pm',
      productCategory: 'treatment',
      productName: 'Gentle AHA exfoliant',
      instructions:
        'Users with combination concerns often find a mild AHA may support smoother texture. Use 1-2x weekly.',
    },
  ],

  other: [],
};

// ── Core engine function ───────────────────────────────────────────────────────

/**
 * Generate a personalized routine from skin type and condition tags.
 * Returns StepTemplate[] that maps directly to routineStep table columns
 * (minus id, routineId, and order — added by the Server Action).
 *
 * @param skinType - One of 'oily' | 'dry' | 'combination' | 'sensitive' | 'normal'
 * @param conditions - Array of condition strings e.g. ['acne', 'rosacea']
 */
export function generateRoutine(skinType: string, conditions: string[]): StepTemplate[] {
  // 1. Look up base routine — fall back to 'normal' for unknown types
  const base: StepTemplate[] = (BASE_ROUTINES[skinType] ?? BASE_ROUTINES['normal']).map(
    (step) => ({ ...step })
  );

  // 2. Build a dedup key set from base steps
  const existingKeys = new Set<string>(base.map((s) => `${s.productCategory}:${s.timeOfDay}`));

  // 3. Collect condition additions, skipping duplicates
  const additions: StepTemplate[] = [];
  for (const condition of conditions) {
    const conditionSteps = CONDITION_ADDITIONS[condition] ?? [];
    for (const step of conditionSteps) {
      const key = `${step.productCategory}:${step.timeOfDay}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        additions.push({ ...step });
      }
    }
  }

  // 4. Combine base + filtered additions
  const combined = [...base, ...additions];

  // 5. Ensure SPF is the last AM step
  const amSteps = combined.filter((s) => s.timeOfDay === 'am');
  const pmSteps = combined.filter((s) => s.timeOfDay === 'pm');

  const spfIndex = amSteps.findIndex((s) => s.productCategory === 'spf');
  if (spfIndex !== -1 && spfIndex !== amSteps.length - 1) {
    // Move SPF to end of AM steps
    const [spfStep] = amSteps.splice(spfIndex, 1);
    amSteps.push(spfStep);
  }

  return [...amSteps, ...pmSteps];
}
