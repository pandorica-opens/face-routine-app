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
