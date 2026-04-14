'use client';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRoutineOffline } from '@/lib/hooks/use-routine-offline';
import { useRoutineMutations } from '@/lib/hooks/use-routine-mutations';
import { useSession } from '@/lib/auth-client';
import { useEffect } from 'react';
import { analytics } from '@/lib/analytics';
import Link from 'next/link';
import { RoutineTabs } from '@/components/routine/routine-tabs';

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

export default function HomePage() {
  const { data: session } = useSession();
  const userId = session?.user?.id ?? '';
  const { data, isLoading, source } = useRoutineOffline(userId);
  const mutations = useRoutineMutations(userId);

  useEffect(() => {
    if (data?.steps && data.steps.length > 0) {
      analytics.routineViewed();
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6">
        {/* Loading skeleton */}
        <div className="w-full max-w-md space-y-4 animate-pulse">
          <div className="h-8 bg-muted rounded w-48 mx-auto" />
          <div className="h-4 bg-muted rounded w-64 mx-auto" />
          <div className="h-32 bg-muted rounded" />
        </div>
      </div>
    );
  }

  const hasRoutine = data?.steps && (data.steps as unknown[]).length > 0;

  if (!hasRoutine) {
    // No routine yet — show quiz CTA
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6 text-center gap-4">
        <Sparkles size={64} className="text-muted-foreground" />
        <h1 className="text-xl font-semibold">Your routine lives here</h1>
        <p className="text-base text-muted-foreground max-w-[280px]">
          Complete a quick skin quiz to get your personalized AM and PM routine.
        </p>
        <Button variant="default" className="h-[44px] px-6" asChild>
          <Link href="/quiz">Start skin quiz</Link>
        </Button>
      </div>
    );
  }

  // Has routine — show routine display with AM/PM tabs
  return (
    <div className="flex flex-col items-center min-h-[calc(100svh-128px)] px-4 py-6 w-full">
      {source === 'cache' && (
        <div
          className="text-xs px-3 py-1.5 rounded-[6px] mb-3"
          style={{ backgroundColor: 'var(--offline-bg)', color: 'var(--offline-text)' }}
        >
          Showing cached routine — reconnect to update
        </div>
      )}
      <RoutineTabs
          steps={data.steps as RoutineStep[]}
          onEdit={(values) => mutations.editMutation.mutate(values)}
          onAdd={(values) => mutations.addMutation.mutate(values)}
          onPause={(stepId) => mutations.pauseMutation.mutate({ stepId })}
          onRemove={(stepId) => mutations.removeMutation.mutate({ stepId })}
          onResume={(stepId) => mutations.resumeMutation.mutate({ stepId })}
        />
    </div>
  );
}
