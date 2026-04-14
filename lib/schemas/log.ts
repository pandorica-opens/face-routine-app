import { z } from 'zod';

// ── Enums ────────────────────────────────────────────────────────────

export const bodyRegionEnum = z.enum([
  'cheek',
  'forehead',
  'chin',
  'neck',
  'other',
]);

export const triggerTypeEnum = z.enum([
  'product',
  'food',
  'sleep',
  'stress',
  'environment',
]);

export const productEventEnum = z.enum([
  'introduced',
  'continued',
  'paused',
  'removed',
]);

// ── Entry schemas ────────────────────────────────────────────────────

/**
 * Represents a single symptom log entry.
 * id is client-generated via crypto.randomUUID() for idempotent sync.
 */
export const symptomEntrySchema = z.object({
  id: z.string().uuid(),
  condition: z.string().min(1), // matches profile.conditionTags values: 'acne', 'rosacea', 'eczema', etc.
  severity: z.number().int().min(1).max(10),
  bodyRegion: bodyRegionEnum.optional(),
});

/**
 * Represents a single trigger log entry.
 * quantity stored as string to match Drizzle decimal column.
 */
export const triggerEntrySchema = z.object({
  id: z.string().uuid(),
  triggerType: triggerTypeEnum,
  triggerValue: z.string().min(1),
  quantity: z.string().optional(),
});

// ── Submission schemas ───────────────────────────────────────────────

/**
 * Schema for submitting a new log session.
 * Requires at least one symptom entry (per D-07).
 */
export const submitLogSchema = z.object({
  symptoms: z.array(symptomEntrySchema).min(1),
  triggers: z.array(triggerEntrySchema).default([]),
  loggedAt: z.string().datetime(),
  notes: z.string().max(500).optional(),
});

/**
 * Schema for editing an existing log session.
 * Identifies the session by logGroupDate (the original loggedAt timestamp).
 */
export const editLogSchema = z.object({
  logGroupDate: z.string().datetime(),
  symptoms: z.array(symptomEntrySchema).min(1),
  triggers: z.array(triggerEntrySchema).default([]),
  loggedAt: z.string().datetime(),
  notes: z.string().max(500).optional(),
});

// ── Inferred types ────────────────────────────────────────────────────

export type SymptomEntry = z.infer<typeof symptomEntrySchema>;
export type TriggerEntry = z.infer<typeof triggerEntrySchema>;
export type SubmitLogInput = z.infer<typeof submitLogSchema>;
/** Alias for SubmitLogInput — used by log form components */
export type SubmitLogData = SubmitLogInput;
export type EditLogInput = z.infer<typeof editLogSchema>;
export type BodyRegion = z.infer<typeof bodyRegionEnum>;
export type TriggerType = z.infer<typeof triggerTypeEnum>;
export type ProductEvent = z.infer<typeof productEventEnum>;
