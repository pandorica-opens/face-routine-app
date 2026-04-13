import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { symptomLog, triggerLog } from '@/lib/schema';
import { headers } from 'next/headers';
import { z } from 'zod';

// ── Request body schema ───────────────────────────────────────────────

const syncEntrySchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['symptom', 'trigger']),
  payload: z.record(z.string(), z.unknown()),
});

const batchSyncSchema = z.object({
  entries: z.array(syncEntrySchema),
});

/**
 * POST /api/log — Batch sync endpoint for offline log entries.
 *
 * Receives an array of pendingSyncLogs entries from the client
 * and inserts them into the database with onConflictDoNothing,
 * ensuring idempotent upsert on UUID PK (LOG-09 / D-13).
 *
 * Security:
 *  - Auth check: session required (T-04-07)
 *  - userId taken from session, never from client payload
 *  - All payload fields re-validated server-side (T-04-08)
 */
export async function POST(request: Request) {
  // 1. Auth check — userId from session, never from client payload (T-04-07)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const userId = session.user.id;

  // 2. Parse request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // 3. Validate batch structure
  const parsed = batchSyncSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { entries } = parsed.data;
  const syncedIds: string[] = [];

  // 4. Process each entry — validate payload and insert with onConflictDoNothing (T-04-08)
  for (const entry of entries) {
    if (entry.type === 'symptom') {
      // Re-validate symptom payload fields server-side
      const symptomPayload = z
        .object({
          id: z.string().uuid(),
          condition: z.string().min(1),
          severity: z.number().int().min(1).max(10),
          bodyRegion: z.string().optional(),
          loggedAt: z.string().datetime(),
          notes: z.string().max(500).optional(),
        })
        .safeParse({ ...entry.payload, id: entry.id });

      if (!symptomPayload.success) continue; // Skip invalid entries

      await db
        .insert(symptomLog)
        .values({
          id: entry.id, // client-generated UUID (idempotent sync)
          userId, // from session — never from payload
          loggedAt: new Date(symptomPayload.data.loggedAt),
          condition: symptomPayload.data.condition,
          severity: symptomPayload.data.severity,
          bodyRegion: symptomPayload.data.bodyRegion ?? null,
          notes: symptomPayload.data.notes ?? null,
        })
        .onConflictDoNothing();

      syncedIds.push(entry.id);
    } else if (entry.type === 'trigger') {
      // Re-validate trigger payload fields server-side
      const triggerPayload = z
        .object({
          id: z.string().uuid(),
          triggerType: z.enum(['product', 'food', 'sleep', 'stress', 'environment']),
          triggerValue: z.string().min(1),
          quantity: z.string().optional(),
          loggedAt: z.string().datetime(),
        })
        .safeParse({ ...entry.payload, id: entry.id });

      if (!triggerPayload.success) continue; // Skip invalid entries

      await db
        .insert(triggerLog)
        .values({
          id: entry.id, // client-generated UUID (idempotent sync)
          userId, // from session — never from payload
          loggedAt: new Date(triggerPayload.data.loggedAt),
          triggerType: triggerPayload.data.triggerType,
          triggerValue: triggerPayload.data.triggerValue,
          quantity: triggerPayload.data.quantity ?? null,
        })
        .onConflictDoNothing();

      syncedIds.push(entry.id);
    }
  }

  return NextResponse.json({ synced: syncedIds.length });
}
