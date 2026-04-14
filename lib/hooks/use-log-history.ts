'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { getLogHistory, type LogEntry, type GetLogHistoryResult } from '@/lib/actions/log';

export type { LogEntry };

interface UseLogHistoryResult {
  entries: LogEntry[];
  isLoading: boolean;
  hasMore: boolean;
  loadMore: () => void;
  isFetchingNextPage: boolean;
}

/**
 * useLogHistory: TanStack Query infinite query for paginated log history.
 * Groups entries by loggedAt timestamp (as returned by getLogHistory server action).
 * Page size: 10 entries per page (T-04-12 — no unbounded queries).
 */
export function useLogHistory(userId: string): UseLogHistoryResult {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['log-history', userId],
      queryFn: async ({ pageParam = 0 }) => {
        const result = await getLogHistory(pageParam as number);
        if ('error' in result) {
          throw new Error(result.error);
        }
        return result as GetLogHistoryResult;
      },
      initialPageParam: 0,
      getNextPageParam: (lastPage, allPages) => {
        if (!lastPage.hasMore) return undefined;
        return allPages.length;
      },
    });

  const entries: LogEntry[] = data?.pages.flatMap((page) => page.entries) ?? [];

  return {
    entries,
    isLoading,
    hasMore: hasNextPage ?? false,
    loadMore: () => void fetchNextPage(),
    isFetchingNextPage,
  };
}
