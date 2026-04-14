'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

/**
 * Converts a URL-safe base64 VAPID public key to Uint8Array for Web Push.
 * Standard Web Push helper required by pushManager.subscribe.
 */
function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer as ArrayBuffer;
}

/**
 * Shows a non-guilt push notification permission prompt.
 * Only renders when Notification.permission === 'default' (not yet decided).
 * Never auto-prompts on page load — only fires on explicit button click (D-15).
 */
export function NotificationPermissionPrompt() {
  const [permission, setPermission] = React.useState<NotificationPermission | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  // Guard: only check Notification API in browser (SSR-safe)
  React.useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // Don't render during SSR or if permission already decided
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return null;
  }
  if (permission !== 'default') {
    return null;
  }

  async function handleEnableReminders() {
    setIsLoading(true);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === 'granted') {
        // Register push subscription and send to server
        const registration = await navigator.serviceWorker.ready;
        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

        if (!vapidKey) {
          console.error('[NotificationPermissionPrompt] NEXT_PUBLIC_VAPID_PUBLIC_KEY not set');
          toast.error('Could not enable reminders. Please try again later.');
          return;
        }

        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey),
        });

        const subJson = subscription.toJSON();

        const res = await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subJson.keys?.p256dh ?? '',
              auth: subJson.keys?.auth ?? '',
            },
            expirationTime: subscription.expirationTime,
          }),
        });

        if (!res.ok) {
          console.error('[NotificationPermissionPrompt] subscribe failed:', res.status);
          toast.error('Could not enable reminders. Please try again later.');
          return;
        }

        toast.success('Reminders enabled');
      }
    } catch (err) {
      console.error('[NotificationPermissionPrompt] error enabling reminders:', err);
      toast.error('Could not enable reminders. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="mb-4">
      <CardContent className="pt-4 pb-4">
        <p className="text-sm text-muted-foreground mb-3">
          Get a gentle daily reminder to check in. No guilt — just one tap.
        </p>
        <Button
          variant="default"
          className="min-h-[44px] w-full"
          onClick={handleEnableReminders}
          disabled={isLoading}
        >
          {isLoading ? 'Enabling...' : 'Enable reminders'}
        </Button>
      </CardContent>
    </Card>
  );
}
