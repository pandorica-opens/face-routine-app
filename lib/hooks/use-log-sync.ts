'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useOfflineStatus } from '@/lib/hooks/use-offline-status';

/**
 * useLogSync: Manages the offline log sync queue.
 * Flushes pending IndexedDB entries to /api/log when connectivity is available.
 *
 * Triggers:
 *  - On mount (handles app reopen with pending entries — D-12)
 *  - When wasOffline transitions to true (came back online)
 *  - On visibilitychange to visible (tab reopen, app reopen on mobile)
 */
export function useLogSync(userId: string) {
  const { wasOffline } = useOfflineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const isFlushing = useRef(false);

  const refreshPendingCount = useCallback(async () => {
    if (typeof window === 'undefined') return;
    try {
      const { offlineDb } = await import('@/lib/offline-db');
      const count = await offlineDb.pendingSyncLogs
        .where({ userId, synced: false })
        .count();
      setPendingCount(count);
    } catch {
      // Non-blocking — silently ignore (e.g., IndexedDB not available)
    }
  }, [userId]);

  const flushSyncQueue = useCallback(async (): Promise<void> => {
    if (typeof window === 'undefined') return;
    if (isFlushing.current) return;

    isFlushing.current = true;
    try {
      const { offlineDb } = await import('@/lib/offline-db');

      // Query all unsynced entries for this user
      const pending = await offlineDb.pendingSyncLogs
        .where({ userId, synced: false })
        .toArray();

      if (pending.length === 0) return;

      const ids = pending.map((e) => e.id);

      // POST batch to sync endpoint
      const response = await fetch('/api/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: pending.map((e) => ({
            id: e.id,
            type: e.type,
            payload: e.payload,
          })),
        }),
      });

      if (response.ok) {
        const { syncedIds } = await response.json();
        // Only mark entries the server actually persisted
        await offlineDb.pendingSyncLogs
          .where('id')
          .anyOf(syncedIds)
          .modify({ synced: true });
      }
      // On error: silently catch — entries remain in queue for next flush attempt
    } catch {
      // Non-blocking — queue remains for next flush
    } finally {
      isFlushing.current = false;
      // Refresh count after flush attempt
      await refreshPendingCount();
    }
  }, [userId, refreshPendingCount]);

  // Flush on mount (handles app reopen with stale pending entries — D-12)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    void flushSyncQueue();
    void refreshPendingCount();
  }, [flushSyncQueue, refreshPendingCount]);

  // Flush when wasOffline transitions (came back online — D-12)
  useEffect(() => {
    if (!wasOffline) return;
    void flushSyncQueue();
  }, [wasOffline, flushSyncQueue]);

  // Flush on visibilitychange to visible (mobile app reopen)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void flushSyncQueue();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [flushSyncQueue]);

  return { flushSyncQueue, pendingCount };
}
