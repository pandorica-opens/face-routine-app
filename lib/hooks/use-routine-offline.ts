'use client';
import { useState, useEffect } from 'react';
import { useOfflineStatus } from '@/lib/hooks/use-offline-status';

interface RoutineData {
  routine: unknown | null;
  steps: unknown[];
  cachedAt: string;
}

interface UseRoutineOfflineResult {
  data: RoutineData | null;
  isLoading: boolean;
  isOffline: boolean;
  source: 'server' | 'cache' | null;
  error: Error | null;
}

export function useRoutineOffline(userId: string): UseRoutineOfflineResult {
  const { isOffline } = useOfflineStatus();
  const [data, setData] = useState<RoutineData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [source, setSource] = useState<'server' | 'cache' | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchRoutine() {
      try {
        setIsLoading(true);

        if (isOffline) {
          // Offline path: read from Dexie IndexedDB
          const { getCachedRoutine } = await import('@/lib/offline-db');
          const cached = await getCachedRoutine(userId);
          if (!cancelled && cached) {
            setData(cached.data as RoutineData);
            setSource('cache');
          }
        } else {
          // Online path: fetch from API
          const response = await fetch(`/api/routine/${userId}`);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const json: RoutineData = await response.json();

          if (!cancelled) {
            setData(json);
            setSource('server');

            // Cache in IndexedDB for offline use
            if (json.routine) {
              const { cacheRoutineOffline } = await import('@/lib/offline-db');
              const routineObj = json.routine as { id: string };
              await cacheRoutineOffline(routineObj.id, userId, json);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          // Network failed — try IndexedDB fallback
          try {
            const { getCachedRoutine } = await import('@/lib/offline-db');
            const cached = await getCachedRoutine(userId);
            if (cached) {
              setData(cached.data as RoutineData);
              setSource('cache');
            } else {
              setError(err instanceof Error ? err : new Error('Unknown error'));
            }
          } catch {
            setError(err instanceof Error ? err : new Error('Unknown error'));
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchRoutine();
    return () => {
      cancelled = true;
    };
  }, [userId, isOffline]);

  return { data, isLoading, isOffline, source, error };
}
