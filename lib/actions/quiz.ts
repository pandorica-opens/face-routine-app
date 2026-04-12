'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { profile, routine, routineStep } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { generateRoutine } from '@/lib/recommendation-engine';
import { quizAnswersSchema, type QuizAnswers } from '@/lib/schemas/quiz';
import { ZodError } from 'zod';

// Structured result type so the client can distinguish success from validation
// errors and display field-level error messages via toast, not a generic message.
type QuizResult =
  | {
      success: true;
      routineId: string;
      steps: Array<{
        timeOfDay: string;
        productCategory: string;
        productName: string;
        instructions: string;
        id: string;
        order: number;
      }>;
    }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function saveQuizAndGenerateRoutine(rawAnswers: QuizAnswers): Promise<QuizResult> {
  // 1. Auth check — userId read from session, NEVER from client payload (T-02-08)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // 2. Server-side validation with structured error return (T-02-09).
  //    ZodError is caught and mapped to fieldErrors so the client can display
  //    per-field messages (e.g. "conditionTags: Select at least one condition").
  let answers: QuizAnswers;
  try {
    answers = quizAnswersSchema.parse(rawAnswers);
  } catch (err) {
    if (err instanceof ZodError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of err.issues) {
        const field = issue.path.join('.');
        if (!fieldErrors[field]) fieldErrors[field] = [];
        fieldErrors[field].push(issue.message);
      }
      return {
        success: false,
        error: 'Invalid quiz answers. Please check your responses.',
        fieldErrors,
      };
    }
    return { success: false, error: 'Validation failed. Please try again.' };
  }

  // 3. Upsert profile — uniqueIndex on userId enables onConflictDoUpdate
  await db
    .insert(profile)
    .values({
      userId: session.user.id,
      skinType: answers.skinType,
      conditionTags: answers.conditionTags,
      answers: answers,
      quizVersion: 1,
    })
    .onConflictDoUpdate({
      target: profile.userId,
      set: {
        skinType: answers.skinType,
        conditionTags: answers.conditionTags,
        answers: answers,
        quizVersion: 1,
        updatedAt: new Date(),
      },
    });

  // 4. Generate rule-based routine (pure function, no I/O)
  const steps = generateRoutine(answers.skinType, answers.conditionTags);

  // 5. Deactivate any existing active routine for this user
  await db
    .update(routine)
    .set({ active: false, updatedAt: new Date() })
    .where(eq(routine.userId, session.user.id));

  // 6. Insert new routine
  const [newRoutine] = await db
    .insert(routine)
    .values({
      userId: session.user.id,
      version: 1,
      source: 'quiz_rule',
      active: true,
    })
    .returning();

  // 7. Insert routine steps
  if (steps.length > 0) {
    await db.insert(routineStep).values(
      steps.map((step, i) => ({
        routineId: newRoutine.id,
        order: i,
        timeOfDay: step.timeOfDay,
        productName: step.productName,
        productCategory: step.productCategory,
        instructions: step.instructions,
      }))
    );
  }

  return {
    success: true,
    routineId: newRoutine.id,
    steps: steps.map((step, i) => ({
      ...step,
      id: `temp-${i}`, // client can use for React keys
      order: i,
    })),
  };
}
