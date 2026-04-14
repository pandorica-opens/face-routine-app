import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { consentRecord } from '@/lib/schema';
import { eq, and } from 'drizzle-orm';
import { AIConsentForm } from '@/components/onboarding/ai-consent-form';

export default async function AIConsentPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect('/auth/sign-in');
  }

  // If user already made an AI consent decision, redirect home
  const existing = await db
    .select({ id: consentRecord.id })
    .from(consentRecord)
    .where(
      and(
        eq(consentRecord.userId, session.user.id),
        eq(consentRecord.consentType, 'ai_personalization')
      )
    )
    .limit(1);

  if (existing.length > 0) {
    redirect('/');
  }

  return <AIConsentForm />;
}
