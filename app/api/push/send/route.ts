import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';
import { db } from '@/lib/db';
import { pushSubscription, profile } from '@/lib/schema';
import { eq, ne } from 'drizzle-orm';
import { isEligibleForNotification } from '@/lib/push-utils';

// Re-export for backwards compatibility and test imports
export { isEligibleForNotification };

/**
 * POST /api/push/send — Vercel cron target (runs daily at 18:00 UTC)
 *
 * Security: guarded by CRON_SECRET Bearer token (T-04-13).
 * Only Vercel infrastructure can call this — no user-facing trigger (T-04-15).
 */
export async function POST(request: NextRequest) {
  // Cron secret guard (T-04-13) — only Vercel cron can trigger this
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Configure VAPID — VAPID_PRIVATE_KEY is server-only, never exposed to client (T-04-14)
  webpush.setVapidDetails(
    'mailto:hello@glowify.app',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  // Query all users with push subscriptions where cadence is not 'off'
  const subscriptions = await db
    .select({
      endpoint: pushSubscription.endpoint,
      p256dh: pushSubscription.p256dh,
      auth: pushSubscription.auth,
      expirationTime: pushSubscription.expirationTime,
      userId: pushSubscription.userId,
      notificationCadence: profile.notificationCadence,
      lastNotifiedAt: profile.lastNotifiedAt,
    })
    .from(pushSubscription)
    .innerJoin(profile, eq(pushSubscription.userId, profile.userId))
    .where(ne(profile.notificationCadence, 'off'));

  let sent = 0;

  for (const sub of subscriptions) {
    const cadence = sub.notificationCadence ?? 'daily';
    const eligible = isEligibleForNotification(cadence, sub.lastNotifiedAt);

    if (!eligible) continue;

    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          expirationTime: sub.expirationTime ? sub.expirationTime.getTime() : null,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        JSON.stringify({
          body: "Quick check \u2014 how's your skin today?",
          url: '/log',
        })
      );

      // Update lastNotifiedAt on success (LOG-11: at most one push per cadence window)
      await db
        .update(profile)
        .set({ lastNotifiedAt: new Date() })
        .where(eq(profile.userId, sub.userId));

      sent++;
    } catch (err: unknown) {
      // 410 Gone: stale subscription — remove from DB (Research Pitfall 2)
      if (
        err &&
        typeof err === 'object' &&
        'statusCode' in err &&
        (err as { statusCode: number }).statusCode === 410
      ) {
        await db
          .delete(pushSubscription)
          .where(eq(pushSubscription.endpoint, sub.endpoint));
      }
      // Other errors: log and continue — don't fail entire batch
      console.error('[push/send] sendNotification error:', err);
    }
  }

  return NextResponse.json({ sent }, { status: 200 });
}
