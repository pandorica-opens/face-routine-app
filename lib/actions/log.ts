'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { symptomLog, triggerLog } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import { headers } from 'next/headers';
import { z } from 'zod';
import {
  submitLogSchema,
  editLogSchema,
} from '@/lib/schemas/log';

// Structured result type — same pattern as StepResult in lib/actions/routine.ts
type LogResult =
  | { success: true }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

// ── Server Actions ─────────────────────────────────────────────────

/**
 * Submit a new log session (symptoms + triggers) to the database.
 * Uses onConflictDoNothing on UUID PK for idempotent sync (LOG-09 / D-13).
 * userId is always taken from session — never from client payload (T-04-07).
 */
export async function submitLog(rawInput: unknown): Promise<LogResult> {
  // 1. Auth check — userId from session, never from client payload (T-04-07)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation — re-validates all entries server-side (T-04-08)
  const parsed = submitLogSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.join('.');
      if (!fieldErrors[field]) fieldErrors[field] = [];
      fieldErrors[field].push(issue.message);
    }
    return { success: false, error: 'Invalid input.', fieldErrors };
  }

  const userId = session.user.id;
  const { symptoms, triggers, loggedAt: loggedAtStr, notes } = parsed.data;
  const loggedAt = new Date(loggedAtStr);

  // 3. Insert symptomLog rows with onConflictDoNothing (idempotent sync — LOG-09)
  for (const symptom of symptoms) {
    await db
      .insert(symptomLog)
      .values({
        id: symptom.id,
        userId,
        loggedAt,
        condition: symptom.condition,
        severity: symptom.severity,
        bodyRegion: symptom.bodyRegion ?? null,
        notes: notes ?? null,
      })
      .onConflictDoNothing();
  }

  // 4. Insert triggerLog rows with onConflictDoNothing
  for (const trigger of triggers) {
    await db
      .insert(triggerLog)
      .values({
        id: trigger.id,
        userId,
        loggedAt,
        triggerType: trigger.triggerType,
        triggerValue: trigger.triggerValue,
        quantity: trigger.quantity ?? null,
      })
      .onConflictDoNothing();
  }

  return { success: true };
}

/**
 * Edit an existing log session by deleting and re-inserting entries.
 * Verifies ownership before any mutation (T-04-09 / IDOR protection).
 */
export async function editLog(rawInput: unknown): Promise<LogResult> {
  // 1. Auth check
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation
  const parsed = editLogSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.join('.');
      if (!fieldErrors[field]) fieldErrors[field] = [];
      fieldErrors[field].push(issue.message);
    }
    return { success: false, error: 'Invalid input.', fieldErrors };
  }

  const userId = session.user.id;
  const { logGroupDate, symptoms, triggers, loggedAt: loggedAtStr, notes } = parsed.data;
  const logGroupDateObj = new Date(logGroupDate);
  const loggedAt = new Date(loggedAtStr);

  // 3. Ownership check (T-04-09): verify user owns this log session
  const existing = await db
    .select({ id: symptomLog.id })
    .from(symptomLog)
    .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)))
    .limit(1);

  if (existing.length === 0) {
    return { success: false, error: 'Not found' };
  }

  // 4. Delete existing entries for this logGroupDate + userId
  await db
    .delete(symptomLog)
    .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)));

  await db
    .delete(triggerLog)
    .where(and(eq(triggerLog.loggedAt, logGroupDateObj), eq(triggerLog.userId, userId)));

  // 5. Re-insert new entries (same as submitLog)
  for (const symptom of symptoms) {
    await db
      .insert(symptomLog)
      .values({
        id: symptom.id,
        userId,
        loggedAt,
        condition: symptom.condition,
        severity: symptom.severity,
        bodyRegion: symptom.bodyRegion ?? null,
        notes: notes ?? null,
      })
      .onConflictDoNothing();
  }

  for (const trigger of triggers) {
    await db
      .insert(triggerLog)
      .values({
        id: trigger.id,
        userId,
        loggedAt,
        triggerType: trigger.triggerType,
        triggerValue: trigger.triggerValue,
        quantity: trigger.quantity ?? null,
      })
      .onConflictDoNothing();
  }

  return { success: true };
}

// Schema for deleteLog input
const deleteLogInputSchema = z.object({
  logGroupDate: z.string().datetime(),
});

/**
 * Delete all symptomLog and triggerLog entries for a given log session.
 * Verifies ownership before any mutation (T-04-09 / IDOR protection).
 */
export async function deleteLog(rawInput: unknown): Promise<LogResult> {
  // 1. Auth check
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation
  const parsed = deleteLogInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: 'Invalid input.' };
  }

  const userId = session.user.id;
  const logGroupDateObj = new Date(parsed.data.logGroupDate);

  // 3. Ownership check (T-04-09): verify user owns this log session
  const existing = await db
    .select({ id: symptomLog.id })
    .from(symptomLog)
    .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)))
    .limit(1);

  if (existing.length === 0) {
    return { success: false, error: 'Not found' };
  }

  // 4. Delete symptomLog entries
  await db
    .delete(symptomLog)
    .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)));

  // 5. Delete triggerLog entries
  await db
    .delete(triggerLog)
    .where(and(eq(triggerLog.loggedAt, logGroupDateObj), eq(triggerLog.userId, userId)));

  return { success: true };
}
