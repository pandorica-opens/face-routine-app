// Auth tables are generated and owned by Better Auth.
// Import from './auth-schema' — do NOT redefine these here.
export { user, session, account, verification } from './auth-schema';

import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  decimal,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { ne } from 'drizzle-orm';
import { user } from '@/lib/auth-schema';

// ── Timestamps helper ─────────────────────────────────────────────
const timestamps = {
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

// ── Profile ────────────────────────────────────────────────────
export const profile = pgTable(
  'profile',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    quizVersion: integer('quiz_version').default(1),
    skinType: text('skin_type'), // 'oily' | 'dry' | 'combination' | 'sensitive' | 'normal'
    conditionTags: text('condition_tags').array(),
    answers: jsonb('answers'), // full quiz response blob
    notificationCadence: text('notification_cadence').default('daily'), // 'daily' | 'every_2_days' | 'weekly' | 'off'
    lastNotifiedAt: timestamp('last_notified_at', { withTimezone: true }), // when last push was sent
    ...timestamps,
  },
  (t) => [
    index('profile_user_id_idx').on(t.userId),
    uniqueIndex('profile_user_id_unique').on(t.userId),
  ]
);

// ── Routine ────────────────────────────────────────────────────
export const routine = pgTable(
  'routine',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    version: integer('version').default(1).notNull(),
    source: text('source').notNull(), // 'quiz_rule' | 'ai_delta' | 'manual'
    active: boolean('active').default(true).notNull(),
    generatedAt: timestamp('generated_at').defaultNow().notNull(),
    ...timestamps,
  },
  (t) => [index('routine_user_id_idx').on(t.userId)]
);

// ── RoutineStep ────────────────────────────────────────────────
export const routineStep = pgTable('routine_step', {
  id: uuid('id').primaryKey().defaultRandom(),
  routineId: uuid('routine_id')
    .notNull()
    .references(() => routine.id, { onDelete: 'cascade' }),
  order: integer('order').notNull(),
  timeOfDay: text('time_of_day').notNull(), // 'am' | 'pm' | 'as_needed'
  productName: text('product_name').notNull(),
  productCategory: text('product_category').notNull(), // 'cleanser' | 'moisturizer' | 'treatment' | 'spf'
  instructions: text('instructions'),
  affiliateUrl: text('affiliate_url'),
  affiliateExpiry: timestamp('affiliate_expiry'),
  affiliateFallbackUrl: text('affiliate_fallback_url'),
  status: text('status').default('active').notNull(), // 'active' | 'paused' | 'removed'
  pausedAt: timestamp('paused_at', { withTimezone: true }),
  ...timestamps,
});

// ── ProductAdoptionEvent (append-only, Phase 6 correlation input) ──
export const productAdoptionEvent = pgTable(
  'product_adoption_event',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    routineStepId: uuid('routine_step_id')
      .notNull()
      .references(() => routineStep.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(), // 'introduced' | 'paused' | 'removed'
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('adoption_event_user_time_idx').on(t.userId, t.occurredAt)]
);

// ── SymptomLog (time-series, high write) ─────────────────────
export const symptomLog = pgTable(
  'symptom_log',
  {
    id: uuid('id').primaryKey(), // client-generated UUID for idempotent sync — NO defaultRandom()
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    loggedAt: timestamp('logged_at', { withTimezone: true }).notNull(),
    condition: text('condition').notNull(), // 'acne' | 'redness' | 'rosacea' | etc.
    severity: integer('severity').notNull(), // 1-10
    bodyRegion: text('body_region'),
    notes: text('notes'),
    ...timestamps,
  },
  (t) => [index('symptom_log_user_time_idx').on(t.userId, t.loggedAt)]
);

// ── TriggerLog (time-series, high write) ─────────────────────
export const triggerLog = pgTable(
  'trigger_log',
  {
    id: uuid('id').primaryKey(), // client-generated UUID — NO defaultRandom()
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    loggedAt: timestamp('logged_at', { withTimezone: true }).notNull(),
    triggerType: text('trigger_type').notNull(), // 'product' | 'food' | 'sleep' | 'stress' | 'environment'
    triggerValue: text('trigger_value').notNull(),
    quantity: decimal('quantity'),
    ...timestamps,
  },
  (t) => [index('trigger_log_user_time_idx').on(t.userId, t.loggedAt)]
);

// ── PhotoEntry ─────────────────────────────────────────────────
export const photoEntry = pgTable(
  'photo_entry',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    takenAt: timestamp('taken_at', { withTimezone: true }).notNull(),
    storageRef: text('storage_ref'), // Vercel Blob URL
    encrypted: boolean('encrypted').default(true).notNull(),
    encryptionKeyId: text('encryption_key_id'), // reference only, never the key
    conditionTags: text('condition_tags').array(),
    symptomLogId: uuid('symptom_log_id').references(() => symptomLog.id, {
      onDelete: 'set null',
    }),
    ...timestamps,
  },
  (t) => [index('photo_entry_user_time_idx').on(t.userId, t.takenAt)]
);

// ── AffiliateEvent ─────────────────────────────────────────────
export const affiliateEvent = pgTable('affiliate_event', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }), // nullable — may be anonymous
  sessionId: text('session_id'),
  routineStepId: uuid('routine_step_id').references(() => routineStep.id, {
    onDelete: 'set null',
  }),
  eventType: text('event_type').notNull(), // 'click' | 'conversion'
  occurredAt: timestamp('occurred_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ── ConsentRecord (append-only) ───────────────────────────────
// NO updatedAt — this table is strictly append-only.
// Withdrawals insert a new row with withdrawnAt populated, never mutate existing rows.
export const consentRecord = pgTable(
  'consent_record',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    consentType: text('consent_type').notNull(), // 'wellness_disclaimer' | 'ai_personalization' | 'aggregate_insights'
    grantedAt: timestamp('granted_at', { withTimezone: true }),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    ipHash: text('ip_hash'), // SHA-256 of IP, not the IP itself
    userAgentHash: text('user_agent_hash'), // SHA-256 of UA string
    // NO updatedAt — append-only enforcement
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('consent_record_user_type_idx').on(t.userId, t.consentType),
  ]
);

// ── PushSubscription ───────────────────────────────────────────
// Stores Web Push API subscription data per user device.
export const pushSubscription = pgTable(
  'push_subscription',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    endpoint: text('endpoint').notNull().unique(),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    expirationTime: timestamp('expiration_time', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index('push_sub_user_idx').on(t.userId),
  ]
);
