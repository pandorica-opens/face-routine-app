import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { profile } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { QuizWizard } from '@/components/quiz/quiz-wizard';

export default async function QuizPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect('/auth/sign-in');
  }

  // Quiz already completed — redirect to home (routine view)
  const existingProfile = await db
    .select({ skinType: profile.skinType })
    .from(profile)
    .where(eq(profile.userId, session.user.id))
    .limit(1);

  if (existingProfile[0]?.skinType) {
    redirect('/');
  }

  return (
    <div className="min-h-svh flex flex-col items-center px-4 py-8">
      <QuizWizard userId={session.user.id} />
    </div>
  );
}
