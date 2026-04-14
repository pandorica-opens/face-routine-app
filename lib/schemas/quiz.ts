import { z } from 'zod';

export const skinConditionEnum = z.enum(['acne', 'rosacea', 'eczema', 'combination', 'other']);
export const skinTypeEnum = z.enum(['oily', 'dry', 'combination', 'sensitive', 'normal']);

export const quizAnswersSchema = z.object({
  skinType: skinTypeEnum,
  conditionTags: z.array(skinConditionEnum).min(1, 'Select at least one condition'),
  lifestyle: z.object({
    sleepHours: z.number().min(0).max(24).optional(),
    stressLevel: z.number().min(1).max(10).optional(),
    waterIntakeLiters: z.number().min(0).max(10).optional(),
  }).optional(),
  existingProducts: z.array(z.string().min(1).max(100)).max(20).optional(),
});

export type QuizAnswers = z.infer<typeof quizAnswersSchema>;
export type SkinCondition = z.infer<typeof skinConditionEnum>;
export type SkinType = z.infer<typeof skinTypeEnum>;
