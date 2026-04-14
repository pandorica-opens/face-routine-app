'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { profile } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { z } from 'zod';

type CadenceResult = { success: true } | { success: false; error: string };

const cadenceSchema = z.object({
  cadence: z.enum(['daily', 'every_2_days', 'weekly', 'off']),
});

/**
 * Server Action to update the user's notification cadence preference (LOG-10).
 * Validates input and updates profile.notificationCadence.
 */
export async function updateNotificationCadence(rawInput: unknown): Promise<CadenceResult> {
  // Auth check — userId always from session, never from client payload
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return { success: false, error: 'Not authenticated' };
  }

  // Zod validation
  const parsed = cadenceSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: 'Invalid cadence value.' };
  }

  const { cadence } = parsed.data;

  await db
    .update(profile)
    .set({ notificationCadence: cadence, updatedAt: new Date() })
    .where(eq(profile.userId, session.user.id));

  return { success: true };
}
