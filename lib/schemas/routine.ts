import { z } from 'zod';

export const productCategoryEnum = z.enum([
  'cleanser',
  'moisturizer',
  'treatment',
  'spf',
  'serum',
  'toner',
  'exfoliant',
  'mask',
  'eye_cream',
  'lip_care',
  'other',
]);

export const editStepSchema = z.object({
  stepId: z.string().uuid(),
  productName: z.string().min(1, 'Product name is required').max(100),
  productCategory: productCategoryEnum,
  instructions: z.string().max(500).optional().or(z.literal('')),
});

export const addStepSchema = z.object({
  productName: z.string().min(1, 'Product name is required').max(100),
  productCategory: productCategoryEnum,
  timeOfDay: z.enum(['am', 'pm']),
  instructions: z.string().max(500).optional().or(z.literal('')),
});

export const stepIdSchema = z.object({
  stepId: z.string().uuid(),
});

export type EditStepInput = z.infer<typeof editStepSchema>;
export type AddStepInput = z.infer<typeof addStepSchema>;
