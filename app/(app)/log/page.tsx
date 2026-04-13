import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { profile, routine, routineStep } from '@/lib/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { LogPageClient } from '@/components/log/log-page-client';

export default async function LogPage() {
  // Auth check — redirect unauthenticated users (T-04-04)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    redirect('/auth/sign-in');
  }

  const userId = session.user.id;

  // Fetch user's profile to get conditionTags
  const userProfile = await db
    .select({ conditionTags: profile.conditionTags })
    .from(profile)
    .where(eq(profile.userId, userId))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  // Null-guard: conditionTags may be null if quiz not completed
  const conditionTags: string[] = userProfile?.conditionTags ?? [];

  // Fetch user's active/paused routine steps for the product trigger selector (T-04-06)
  // Only fetch steps from the user's own active routine
  const activeRoutineSteps = await db
    .select({
      id: routineStep.id,
      productCategory: routineStep.productCategory,
      productName: routineStep.productName,
      status: routineStep.status,
    })
    .from(routineStep)
    .innerJoin(routine, eq(routine.id, routineStep.routineId))
    .where(
      and(
        eq(routine.userId, userId),
        eq(routine.active, true),
        inArray(routineStep.status, ['active', 'paused'])
      )
    );

  return (
    <main className="w-full max-w-lg mx-auto">
      <LogPageClient conditions={conditionTags} routineSteps={activeRoutineSteps} />
    </main>
  );
}
