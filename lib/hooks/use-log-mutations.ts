'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { submitLog, editLog, deleteLog } from '@/lib/actions/log';
import type { SubmitLogInput, EditLogInput } from '@/lib/schemas/log';
import { analytics } from '@/lib/analytics';

/**
 * useLogMutations: TanStack Query mutations for log CRUD operations.
 *
 * submitLogMutation writes to IndexedDB first (offline-first, D-11),
 * then attempts server sync. If offline, entries remain in the
 * pendingSyncLogs queue for useLogSync to flush later.
 *
 * editLogMutation and deleteLogMutation are online-only — editing
 * and deleting require server confirmation (no offline edit/delete).
 */
export function useLogMutations(userId: string) {
  const queryClient = useQueryClient();

  const submitLogMutation = useMutation({
    mutationFn: async (input: SubmitLogInput) => {
      // 1. Write to IndexedDB first (offline-first — D-11)
      // This ensures entries are never lost, even if server call fails
      if (typeof window !== 'undefined') {
        try {
          const { offlineDb } = await import('@/lib/offline-db');
          const loggedAt = Date.now();

          // Write symptom entries to pendingSyncLogs
          for (const symptom of input.symptoms) {
            await offlineDb.pendingSyncLogs.put({
              id: symptom.id,
              type: 'symptom',
              userId,
              payload: {
                id: symptom.id,
                condition: symptom.condition,
                severity: symptom.severity,
                bodyRegion: symptom.bodyRegion,
                loggedAt: input.loggedAt,
                notes: input.notes,
              },
              synced: false,
              createdAt: loggedAt,
            });
          }

          // Write trigger entries to pendingSyncLogs
          for (const trigger of input.triggers ?? []) {
            await offlineDb.pendingSyncLogs.put({
              id: trigger.id,
              type: 'trigger',
              userId,
              payload: {
                id: trigger.id,
                triggerType: trigger.triggerType,
                triggerValue: trigger.triggerValue,
                quantity: trigger.quantity,
                loggedAt: input.loggedAt,
              },
              synced: false,
              createdAt: loggedAt,
            });
          }
        } catch {
          // IndexedDB write failure is non-fatal — proceed with server call
        }
      }

      // 2. If online, call server action directly
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        const result = await submitLog(input);

        if (result.success) {
          // 3. Mark IndexedDB entries as synced on success
          if (typeof window !== 'undefined') {
            try {
              const { offlineDb } = await import('@/lib/offline-db');
              const ids = [
                ...input.symptoms.map((s) => s.id),
                ...(input.triggers ?? []).map((t) => t.id),
              ];
              await offlineDb.pendingSyncLogs
                .where('id')
                .anyOf(ids)
                .modify({ synced: true });
            } catch {
              // Non-blocking — sync queue will catch up
            }
          }
          return result;
        }
        return result;
      }

      // 4. Offline: entries are in queue, return success
      return { success: true as const };
    },
    onSuccess: (_data, input) => {
      // Show appropriate toast based on connectivity
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        toast.success('Log saved');
      } else {
        toast.success("Log saved locally \u2014 will sync when you're back online");
      }
      // PostHog: log_submitted event — metadata only, no health data (PRIV-01)
      analytics.logSubmitted({
        symptom_count: input.symptoms.length,
        trigger_count: (input.triggers ?? []).length,
        has_notes: Boolean(input.notes),
        is_backfill: input.loggedAt !== new Date().toISOString().split('T')[0],
      });
      // Invalidate log history cache
      void queryClient.invalidateQueries({ queryKey: ['logs', userId] });
      void queryClient.invalidateQueries({ queryKey: ['log-history', userId] });
    },
    onError: () => {
      toast.error('Failed to save log — please try again.');
    },
  });

  const editLogMutation = useMutation({
    mutationFn: (input: EditLogInput) => editLog(input),
    onSuccess: (_data, input) => {
      toast.success('Log updated');
      // PostHog: log_edited event — metadata only, no health data (PRIV-01)
      analytics.logEdited({ log_date: input.logGroupDate });
      void queryClient.invalidateQueries({ queryKey: ['logs', userId] });
      void queryClient.invalidateQueries({ queryKey: ['log-history', userId] });
    },
    onError: () => {
      toast.error('Failed to update log — check your connection and try again.');
    },
  });

  const deleteLogMutation = useMutation({
    mutationFn: (input: { logGroupDate: string }) => deleteLog(input),
    onSuccess: (_data, input) => {
      toast.success('Log deleted');
      // PostHog: log_deleted event — metadata only, no health data (PRIV-01)
      analytics.logDeleted({ log_date: input.logGroupDate });
      void queryClient.invalidateQueries({ queryKey: ['logs', userId] });
      void queryClient.invalidateQueries({ queryKey: ['log-history', userId] });
    },
    onError: () => {
      toast.error('Failed to delete log — check your connection and try again.');
    },
  });

  return {
    submitLogMutation,
    editLogMutation,
    deleteLogMutation,
  };
}
