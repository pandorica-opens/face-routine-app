'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { routine, routineStep, productAdoptionEvent } from '@/lib/schema';
import { eq, and, ne, count, max } from 'drizzle-orm';
import { headers } from 'next/headers';
import { editStepSchema, addStepSchema, stepIdSchema } from '@/lib/schemas/routine';

// Structured result type — same pattern as QuizResult in lib/actions/quiz.ts
type StepResult =
  | { success: true; data?: unknown }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

// ── Helpers ────────────────────────────────────────────────────────────────

/**
 * Verify the step exists and belongs to the authenticated user.
 * Joins routineStep → routine → checks routine.userId === userId.
 * Prevents IDOR / elevation of privilege (T-03-04).
 */
async function verifyStepOwnership(stepId: string, userId: string): Promise<boolean> {
  const result = await db
    .select({ stepId: routineStep.id })
    .from(routineStep)
    .innerJoin(routine, eq(routineStep.routineId, routine.id))
    .where(and(eq(routineStep.id, stepId), eq(routine.userId, userId)))
    .limit(1);
  return result.length > 0;
}

/**
 * On the first mutation to a routine, retroactively write "introduced" events
 * for all existing active/paused steps (D-08: quiz-generated steps had no events).
 * Only fires when no ProductAdoptionEvent exists for any step in that routine.
 */
async function ensureRetroactiveIntroducedEvents(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  routineId: string,
  userId: string
): Promise<void> {
  const [existingEvents] = await tx
    .select({ cnt: count() })
    .from(productAdoptionEvent)
    .innerJoin(routineStep, eq(productAdoptionEvent.routineStepId, routineStep.id))
    .where(eq(routineStep.routineId, routineId));

  if (existingEvents?.cnt === 0) {
    const activeSteps = await tx
      .select({ id: routineStep.id, createdAt: routineStep.createdAt })
      .from(routineStep)
      .where(and(eq(routineStep.routineId, routineId), ne(routineStep.status, 'removed')));

    if (activeSteps.length > 0) {
      await tx.insert(productAdoptionEvent).values(
        activeSteps.map((s) => ({
          routineStepId: s.id,
          userId,
          eventType: 'introduced' as const,
          occurredAt: s.createdAt,
        }))
      );
    }
  }
}

// ── Server Actions ─────────────────────────────────────────────────────────

/**
 * Edit a routine step's product name, category, and instructions.
 * Validates input, verifies ownership, updates step.
 */
export async function editStep(rawInput: unknown): Promise<StepResult> {
  // 1. Auth check — userId from session, never from client payload (T-03-01)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation (T-03-05)
  const parsed = editStepSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.join('.');
      if (!fieldErrors[field]) fieldErrors[field] = [];
      fieldErrors[field].push(issue.message);
    }
    return { success: false, error: 'Invalid input.', fieldErrors };
  }

  const { stepId, productName, productCategory, instructions } = parsed.data;

  // 3. Ownership check (T-03-04)
  const owned = await verifyStepOwnership(stepId, session.user.id);
  if (!owned) {
    return { success: false, error: 'Step not found or access denied.' };
  }

  // 4. Update step
  await db
    .update(routineStep)
    .set({
      productName,
      productCategory,
      instructions: instructions ?? null,
      updatedAt: new Date(),
    })
    .where(eq(routineStep.id, stepId));

  return { success: true };
}

/**
 * Add a new step to the user's active routine.
 * Writes "introduced" ProductAdoptionEvent atomically.
 * Also writes retroactive "introduced" events for existing steps if none exist (D-08).
 */
export async function addStep(rawInput: unknown): Promise<StepResult> {
  // 1. Auth check (T-03-01)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation (T-03-05)
  const parsed = addStepSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.join('.');
      if (!fieldErrors[field]) fieldErrors[field] = [];
      fieldErrors[field].push(issue.message);
    }
    return { success: false, error: 'Invalid input.', fieldErrors };
  }

  const { productName, productCategory, timeOfDay, instructions } = parsed.data;
  const userId = session.user.id;

  // 3. Find active routine
  const [activeRoutine] = await db
    .select()
    .from(routine)
    .where(and(eq(routine.userId, userId), eq(routine.active, true)))
    .limit(1);

  if (!activeRoutine) {
    return { success: false, error: 'No active routine found.' };
  }

  // 4. Atomic: retroactive events + insert step + insert introduced event
  const newStep = await db.transaction(async (tx) => {
    // Retroactively write introduced events for quiz-generated steps (D-08 / Pitfall 3)
    await ensureRetroactiveIntroducedEvents(tx, activeRoutine.id, userId);

    // Get next order number
    const [orderResult] = await tx
      .select({ maxOrder: max(routineStep.order) })
      .from(routineStep)
      .where(eq(routineStep.routineId, activeRoutine.id));

    const nextOrder = (orderResult?.maxOrder ?? -1) + 1;

    // Insert step
    const [step] = await tx
      .insert(routineStep)
      .values({
        routineId: activeRoutine.id,
        order: nextOrder,
        timeOfDay,
        productName,
        productCategory,
        instructions: instructions ?? null,
        status: 'active',
      })
      .returning();

    // Insert introduced event
    await tx.insert(productAdoptionEvent).values({
      routineStepId: step.id,
      userId,
      eventType: 'introduced',
      occurredAt: new Date(),
    });

    return step;
  });

  return { success: true, data: newStep };
}

/**
 * Remove a routine step by setting its status to "removed".
 * Writes a "removed" ProductAdoptionEvent atomically.
 */
export async function removeStep(rawInput: unknown): Promise<StepResult> {
  // 1. Auth check (T-03-01)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation (T-03-05)
  const parsed = stepIdSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: 'Invalid step ID.' };
  }

  const { stepId } = parsed.data;
  const userId = session.user.id;

  // 3. Ownership check (T-03-04)
  const owned = await verifyStepOwnership(stepId, userId);
  if (!owned) {
    return { success: false, error: 'Step not found or access denied.' };
  }

  // 4. Get routineId for retroactive events
  const [step] = await db
    .select({ routineId: routineStep.routineId })
    .from(routineStep)
    .where(eq(routineStep.id, stepId))
    .limit(1);

  if (!step) {
    return { success: false, error: 'Step not found.' };
  }

  // 5. Atomic: retroactive events + update status + insert removed event
  await db.transaction(async (tx) => {
    await ensureRetroactiveIntroducedEvents(tx, step.routineId, userId);

    await tx
      .update(routineStep)
      .set({ status: 'removed', updatedAt: new Date() })
      .where(eq(routineStep.id, stepId));

    await tx.insert(productAdoptionEvent).values({
      routineStepId: stepId,
      userId,
      eventType: 'removed',
      occurredAt: new Date(),
    });
  });

  return { success: true };
}

/**
 * Pause a routine step by setting its status to "paused" and recording pausedAt.
 * Writes a "paused" ProductAdoptionEvent atomically.
 */
export async function pauseStep(rawInput: unknown): Promise<StepResult> {
  // 1. Auth check (T-03-01)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation (T-03-05)
  const parsed = stepIdSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: 'Invalid step ID.' };
  }

  const { stepId } = parsed.data;
  const userId = session.user.id;

  // 3. Ownership check (T-03-04)
  const owned = await verifyStepOwnership(stepId, userId);
  if (!owned) {
    return { success: false, error: 'Step not found or access denied.' };
  }

  // 4. Get routineId for retroactive events
  const [step] = await db
    .select({ routineId: routineStep.routineId })
    .from(routineStep)
    .where(eq(routineStep.id, stepId))
    .limit(1);

  if (!step) {
    return { success: false, error: 'Step not found.' };
  }

  // 5. Atomic: retroactive events + update status + insert paused event
  const now = new Date();
  await db.transaction(async (tx) => {
    await ensureRetroactiveIntroducedEvents(tx, step.routineId, userId);

    await tx
      .update(routineStep)
      .set({ status: 'paused', pausedAt: now, updatedAt: now })
      .where(eq(routineStep.id, stepId));

    await tx.insert(productAdoptionEvent).values({
      routineStepId: stepId,
      userId,
      eventType: 'paused',
      occurredAt: now,
    });
  });

  return { success: true };
}

/**
 * Resume a paused routine step by setting status back to "active" and clearing pausedAt.
 * No ProductAdoptionEvent is written — "continued" is not actively logged (D-08).
 */
export async function resumeStep(rawInput: unknown): Promise<StepResult> {
  // 1. Auth check (T-03-01)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Zod validation (T-03-05)
  const parsed = stepIdSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: 'Invalid step ID.' };
  }

  const { stepId } = parsed.data;
  const userId = session.user.id;

  // 3. Ownership check (T-03-04)
  const owned = await verifyStepOwnership(stepId, userId);
  if (!owned) {
    return { success: false, error: 'Step not found or access denied.' };
  }

  // 4. Update step — no ProductAdoptionEvent (D-08: "continued" not logged)
  await db
    .update(routineStep)
    .set({ status: 'active', pausedAt: null, updatedAt: new Date() })
    .where(eq(routineStep.id, stepId));

  return { success: true };
}
