'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  editStep,
  addStep,
  removeStep,
  pauseStep,
  resumeStep,
} from '@/lib/actions/routine';
import type { EditStepInput, AddStepInput } from '@/lib/schemas/routine';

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

async function syncDexieCache(
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string
): Promise<void> {
  const freshData = queryClient.getQueryData<RoutineData>(['routine', userId]);
  if (freshData?.routine) {
    const { cacheRoutineOffline } = await import('@/lib/offline-db');
    await cacheRoutineOffline(freshData.routine.id, userId, freshData);
  }
}

export function useRoutineMutations(userId: string) {
  const queryClient = useQueryClient();

  const editMutation = useMutation({
    mutationFn: (values: EditStepInput) => editStep(values),
    onMutate: async (values) => {
      await queryClient.cancelQueries({ queryKey: ['routine', userId] });
      const previous = queryClient.getQueryData<RoutineData>(['routine', userId]);
      queryClient.setQueryData<RoutineData>(['routine', userId], (old) => {
        if (!old) return old;
        return {
          ...old,
          steps: old.steps.map((s) =>
            s.id === values.stepId
              ? {
                  ...s,
                  productName: values.productName,
                  productCategory: values.productCategory,
                  instructions: values.instructions ?? null,
                }
              : s
          ),
        };
      });
      return { previous };
    },
    onError: (_err, _values, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['routine', userId], context.previous);
      }
      toast.error('Change not saved — check your connection and try again.');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['routine', userId] });
      await syncDexieCache(queryClient, userId);
    },
  });

  const addMutation = useMutation({
    mutationFn: (values: AddStepInput) => addStep(values),
    onMutate: async (values) => {
      await queryClient.cancelQueries({ queryKey: ['routine', userId] });
      const previous = queryClient.getQueryData<RoutineData>(['routine', userId]);
      queryClient.setQueryData<RoutineData>(['routine', userId], (old) => {
        if (!old) return old;
        const maxOrder = old.steps.reduce((max, s) => Math.max(max, s.order), -1);
        const tempStep: RoutineStep = {
          id: `temp-${Date.now()}`,
          order: maxOrder + 1,
          timeOfDay: values.timeOfDay,
          productName: values.productName,
          productCategory: values.productCategory,
          instructions: values.instructions ?? null,
          status: 'active',
          pausedAt: null,
          affiliateUrl: null,
          affiliateExpiry: null,
          affiliateFallbackUrl: null,
        };
        return { ...old, steps: [...old.steps, tempStep] };
      });
      return { previous };
    },
    onError: (_err, _values, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['routine', userId], context.previous);
      }
      toast.error('Something went wrong. Please try again.');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['routine', userId] });
      await syncDexieCache(queryClient, userId);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (input: { stepId: string }) => removeStep(input),
    onMutate: async ({ stepId }) => {
      await queryClient.cancelQueries({ queryKey: ['routine', userId] });
      const previous = queryClient.getQueryData<RoutineData>(['routine', userId]);
      queryClient.setQueryData<RoutineData>(['routine', userId], (old) => {
        if (!old) return old;
        return { ...old, steps: old.steps.filter((s) => s.id !== stepId) };
      });
      return { previous };
    },
    onError: (_err, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['routine', userId], context.previous);
      }
      toast.error('Change not saved — check your connection and try again.');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['routine', userId] });
      await syncDexieCache(queryClient, userId);
    },
  });

  const pauseMutation = useMutation({
    mutationFn: (input: { stepId: string }) => pauseStep(input),
    onMutate: async ({ stepId }) => {
      await queryClient.cancelQueries({ queryKey: ['routine', userId] });
      const previous = queryClient.getQueryData<RoutineData>(['routine', userId]);
      queryClient.setQueryData<RoutineData>(['routine', userId], (old) => {
        if (!old) return old;
        return {
          ...old,
          steps: old.steps.map((s) =>
            s.id === stepId
              ? { ...s, status: 'paused', pausedAt: new Date().toISOString() }
              : s
          ),
        };
      });
      return { previous };
    },
    onError: (_err, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['routine', userId], context.previous);
      }
      toast.error('Change not saved — check your connection and try again.');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['routine', userId] });
      await syncDexieCache(queryClient, userId);
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (input: { stepId: string }) => resumeStep(input),
    onMutate: async ({ stepId }) => {
      await queryClient.cancelQueries({ queryKey: ['routine', userId] });
      const previous = queryClient.getQueryData<RoutineData>(['routine', userId]);
      queryClient.setQueryData<RoutineData>(['routine', userId], (old) => {
        if (!old) return old;
        return {
          ...old,
          steps: old.steps.map((s) =>
            s.id === stepId ? { ...s, status: 'active', pausedAt: null } : s
          ),
        };
      });
      return { previous };
    },
    onError: (_err, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['routine', userId], context.previous);
      }
      toast.error('Change not saved — check your connection and try again.');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['routine', userId] });
      await syncDexieCache(queryClient, userId);
    },
  });

  return {
    editMutation,
    addMutation,
    removeMutation,
    pauseMutation,
    resumeMutation,
  };
}
