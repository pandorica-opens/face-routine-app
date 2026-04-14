import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { consentRecord } from '@/lib/schema';
import { eq, and, isNotNull } from 'drizzle-orm';
import { WellnessDisclaimerForm } from '@/components/onboarding/wellness-disclaimer-form';

export default async function WellnessDisclaimerPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect('/auth/sign-up');
  }

  // If already acknowledged, skip ahead
  const existing = await db
    .select({ id: consentRecord.id })
    .from(consentRecord)
    .where(
      and(
        eq(consentRecord.userId, session.user.id),
        eq(consentRecord.consentType, 'wellness_disclaimer'),
        isNotNull(consentRecord.grantedAt)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    redirect('/onboarding/ai-consent');
  }

  return <WellnessDisclaimerForm />;
}
