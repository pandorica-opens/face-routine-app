import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { routine, routineStep } from '@/lib/schema';
import { eq, and, asc, ne } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';

export const runtime = 'nodejs';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { userId } = await params;

  // Security: user can only fetch their own routine
  if (session.user.id !== userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const userRoutine = await db
    .select()
    .from(routine)
    .where(and(eq(routine.userId, userId), eq(routine.active, true)))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  let steps: (typeof routineStep.$inferSelect)[] = [];
  if (userRoutine) {
    steps = await db
      .select()
      .from(routineStep)
      .where(and(
        eq(routineStep.routineId, userRoutine.id),
        ne(routineStep.status, 'removed')
      ))
      .orderBy(asc(routineStep.order));
  }

  return NextResponse.json({
    routine: userRoutine,
    steps,
    cachedAt: new Date().toISOString(),
  });
}
