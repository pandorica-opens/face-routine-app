'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { consentRecord } from '@/lib/schema';
import { headers } from 'next/headers';
import { createHash } from 'crypto';

async function getHashedContext() {
  const headersList = await headers();
  const ip =
    headersList.get('x-forwarded-for') ?? headersList.get('x-real-ip') ?? 'unknown';
  const ua = headersList.get('user-agent') ?? 'unknown';
  return {
    ipHash: createHash('sha256').update(ip).digest('hex'),
    userAgentHash: createHash('sha256').update(ua).digest('hex'),
  };
}

export async function acknowledgeWellnessDisclaimer() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error('Not authenticated');

  const { ipHash, userAgentHash } = await getHashedContext();

  // Append-only INSERT — never UPDATE existing rows (D-06)
  await db.insert(consentRecord).values({
    userId: session.user.id,
    consentType: 'wellness_disclaimer',
    grantedAt: new Date(),
    ipHash,
    userAgentHash,
  });
  // Note: Server Actions cannot call PostHog client-side code directly.
  // The client form component calling this action should call
  // analytics.wellnessDisclaimerAcknowledged() after this action resolves.
}

export async function grantAIConsent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error('Not authenticated');

  const { ipHash, userAgentHash } = await getHashedContext();

  await db.insert(consentRecord).values({
    userId: session.user.id,
    consentType: 'ai_personalization',
    grantedAt: new Date(),
    ipHash,
    userAgentHash,
  });
}

export async function withdrawAIConsent() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error('Not authenticated');

  const { ipHash, userAgentHash } = await getHashedContext();

  // Withdrawal = new row with withdrawnAt populated (NEVER update existing row)
  await db.insert(consentRecord).values({
    userId: session.user.id,
    consentType: 'ai_personalization',
    withdrawnAt: new Date(),
    ipHash,
    userAgentHash,
  });
}
