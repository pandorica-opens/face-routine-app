'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useOfflineStatus } from '@/lib/hooks/use-offline-status';

interface RoutineStep {
  id: string;
  order: number;
  timeOfDay: string;
  productName: string;
  productCategory: string;
  instructions: string | null;
  status: string;
  pausedAt: string | null;
  affiliateUrl: string | null;
  affiliateExpiry: string | null;
  affiliateFallbackUrl: string | null;
}

interface RoutineData {
  routine: { id: string; userId: string; version: number; source: string; active: boolean } | null;
  steps: RoutineStep[];
  cachedAt: string;
}

async function fetchRoutineFromServer(userId: string): Promise<RoutineData> {
  const response = await fetch(`/api/routine/${userId}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function getDexieCache(userId: string): Promise<RoutineData | undefined> {
  const { getCachedRoutine } = await import('@/lib/offline-db');
  const cached = await getCachedRoutine(userId);
  return cached?.data as RoutineData | undefined;
}

export function useRoutineOffline(userId: string) {
  const { isOffline } = useOfflineStatus();
  const queryClient = useQueryClient();

  // On mount, pre-populate the TanStack Query cache from Dexie if no server data yet.
  // This avoids a flash of empty state on slow connections.
  useEffect(() => {
    if (!userId) return;
    const existing = queryClient.getQueryData<RoutineData>(['routine', userId]);
    if (!existing) {
      getDexieCache(userId).then((cachedData) => {
        if (cachedData) {
          // Only seed from Dexie if query still has no server data
          const current = queryClient.getQueryData<RoutineData>(['routine', userId]);
          if (!current) {
            queryClient.setQueryData(['routine', userId], cachedData);
          }
        }
      });
    }
  }, [userId, queryClient]);

  const query = useQuery<RoutineData>({
    queryKey: ['routine', userId],
    queryFn: () => fetchRoutineFromServer(userId),
    enabled: !!userId && !isOffline,
    staleTime: 60 * 1000,
  });

  // When online fetch succeeds, update Dexie cache (fire-and-forget)
  const data = query.data;
  if (data?.routine) {
    import('@/lib/offline-db').then(({ cacheRoutineOffline }) => {
      const routineObj = data.routine as { id: string };
      cacheRoutineOffline(routineObj.id, userId, data);
    });
  }

  const source: 'server' | 'cache' | null = query.data
    ? 'server'
    : null;

  return {
    data: query.data ?? null,
    isLoading: query.isLoading,
    isOffline,
    source: isOffline ? ('cache' as const) : source,
    error: query.error ?? null,
  };
}
