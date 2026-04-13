/// <reference lib="webworker" />

import { defaultCache } from '@serwist/next/worker';
import { NetworkFirst, ExpirationPlugin, Serwist } from 'serwist';

declare const self: ServiceWorkerGlobalScope &
  typeof globalThis & { __SW_MANIFEST: (string | { url: string; revision: string | null })[]; };

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    // Network-First for routine API — serves cached version when offline (REC-10)
    {
      matcher: ({ url }: { url: URL }) => url.pathname.startsWith('/api/routine'),
      handler: new NetworkFirst({
        cacheName: 'routine-api-cache',
        networkTimeoutSeconds: 3, // fallback to cache after 3 seconds
        plugins: [
          new ExpirationPlugin({
            maxEntries: 10,               // at most 10 routine responses cached
            maxAgeSeconds: 60 * 60 * 24 * 7, // 7 days
          }),
        ],
      }),
    },
    // Default cache strategies for everything else
    ...defaultCache,
  ],
});

serwist.addEventListeners();

// Push notification event handler (LOG-12)
self.addEventListener('push', (event: PushEvent) => {
  const data = event.data?.json() ?? {};
  const title = data.title ?? 'Glowify';
  const options: NotificationOptions = {
    body: data.body ?? "Quick check \u2014 how's your skin today?",
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    data: { url: data.url ?? '/log' },
    tag: 'daily-log-reminder',
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click handler — opens /log tab on tap
self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/log';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList: readonly WindowClient[]) => {
      for (const client of clientList) {
        if (client.url.includes(url) && 'focus' in client) return client.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
