'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { symptomLog, triggerLog } from '@/lib/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { z } from 'zod';
import {
  submitLogSchema,
  editLogSchema,
} from '@/lib/schemas/log';

// ── Types ──────────────────────────────────────────────────────────────

export interface SymptomRecord {
  id: string;
  condition: string;
  severity: number;
  bodyRegion: string | null;
}

export interface TriggerRecord {
  id: string;
  triggerType: string;
  triggerValue: string;
  quantity: string | null;
}

export interface LogEntry {
  loggedAt: string;
  symptoms: SymptomRecord[];
  triggers: TriggerRecord[];
  notes: string | null;
}

export interface GetLogHistoryResult {
  entries: LogEntry[];
  hasMore: boolean;
}

const PAGE_SIZE = 10;

/**
 * Fetch paginated log history for the authenticated user.
 * Groups symptomLog + triggerLog entries by loggedAt timestamp.
 * Paginated with fixed pageSize=10 to prevent unbounded queries (T-04-12).
 * Auth check ensures userId is always from session (T-04-11).
 */
export async function getLogHistory(
  page: number
): Promise<GetLogHistoryResult | { error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { error: 'Not authenticated' };
  }

  const userId = session.user.id;
  const offset = page * PAGE_SIZE;

  // Fetch distinct loggedAt timestamps for this user (ordered DESC)
  // Using a subquery to get the paginated set of distinct dates
  const distinctDates = await db
    .selectDistinct({ loggedAt: symptomLog.loggedAt })
    .from(symptomLog)
    .where(eq(symptomLog.userId, userId))
    .orderBy(desc(symptomLog.loggedAt))
    .limit(PAGE_SIZE + 1)
    .offset(offset);

  const hasMore = distinctDates.length > PAGE_SIZE;
  const pageDates = distinctDates.slice(0, PAGE_SIZE);

  if (pageDates.length === 0) {
    return { entries: [], hasMore: false };
  }

  const dateValues = pageDates.map((d) => d.loggedAt);

  // Fetch all symptom rows for these dates
  const symptoms = await db
    .select()
    .from(symptomLog)
    .where(
      and(
        eq(symptomLog.userId, userId),
        sql`${symptomLog.loggedAt} = ANY(ARRAY[${sql.join(dateValues.map((d) => sql`${d}::timestamptz`), sql`, `)}]::timestamptz[])`
      )
    );

  // Fetch all trigger rows for these dates
  const triggers = await db
    .select()
    .from(triggerLog)
    .where(
      and(
        eq(triggerLog.userId, userId),
        sql`${triggerLog.loggedAt} = ANY(ARRAY[${sql.join(dateValues.map((d) => sql`${d}::timestamptz`), sql`, `)}]::timestamptz[])`
      )
    );

  // Group by loggedAt
  const entriesMap = new Map<string, LogEntry>();

  for (const date of pageDates) {
    const key = date.loggedAt.toISOString();
    entriesMap.set(key, { loggedAt: key, symptoms: [], triggers: [], notes: null });
  }

  for (const s of symptoms) {
    const key = s.loggedAt.toISOString();
    const entry = entriesMap.get(key);
    if (entry) {
      entry.symptoms.push({
        id: s.id,
        condition: s.condition,
        severity: s.severity,
        bodyRegion: s.bodyRegion ?? null,
      });
      // notes is per symptom row — use first non-null
      if (!entry.notes && s.notes) {
        entry.notes = s.notes;
      }
    }
  }

  for (const t of triggers) {
    const key = t.loggedAt.toISOString();
    const entry = entriesMap.get(key);
    if (entry) {
      entry.triggers.push({
        id: t.id,
        triggerType: t.triggerType,
        triggerValue: t.triggerValue,
        quantity: t.quantity ?? null,
      });
    }
  }

  // Return in sorted order (same as pageDates order — DESC)
  const entries: LogEntry[] = pageDates.map((d) => entriesMap.get(d.loggedAt.toISOString())!);

  return { entries, hasMore };
}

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

  // 3-5. Atomic: ownership check + delete + re-insert in a single transaction
  return await db.transaction(async (tx) => {
    // Ownership check (T-04-09): verify user owns this log session
    const existing = await tx
      .select({ id: symptomLog.id })
      .from(symptomLog)
      .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return { success: false as const, error: 'Not found' };
    }

    // Delete existing entries for this logGroupDate + userId
    await tx
      .delete(symptomLog)
      .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)));

    await tx
      .delete(triggerLog)
      .where(and(eq(triggerLog.loggedAt, logGroupDateObj), eq(triggerLog.userId, userId)));

    // Re-insert new entries
    for (const symptom of symptoms) {
      await tx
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
      await tx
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

    return { success: true as const };
  });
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

  // 3-5. Atomic: ownership check + deletes in a single transaction
  return await db.transaction(async (tx) => {
    const existing = await tx
      .select({ id: symptomLog.id })
      .from(symptomLog)
      .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)))
      .limit(1);

    if (existing.length === 0) {
      return { success: false as const, error: 'Not found' };
    }

    await tx
      .delete(symptomLog)
      .where(and(eq(symptomLog.loggedAt, logGroupDateObj), eq(symptomLog.userId, userId)));

    await tx
      .delete(triggerLog)
      .where(and(eq(triggerLog.loggedAt, logGroupDateObj), eq(triggerLog.userId, userId)));

    return { success: true as const };
  });
}
