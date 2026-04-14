'use client';

import * as React from 'react';
import { LogForm } from '@/components/log/log-form';
import { LogHistoryList } from '@/components/log/log-history-list';
import { OfflineBanner } from '@/components/shell/offline-banner';
import { useLogMutations } from '@/lib/hooks/use-log-mutations';
import { useLogSync } from '@/lib/hooks/use-log-sync';
import { useOfflineStatus } from '@/lib/hooks/use-offline-status';
import type { SubmitLogData } from '@/lib/schemas/log';

interface RoutineStepRow {
  id: string;
  productCategory: string;
  productName: string;
  status: string;
}

interface LogPageClientProps {
  userId: string;
  conditions: string[];
  routineSteps?: RoutineStepRow[];
}

export function LogPageClient({ userId, conditions, routineSteps = [] }: LogPageClientProps) {
  const { isOffline } = useOfflineStatus();
  const { pendingCount } = useLogSync(userId);
  const { submitLogMutation } = useLogMutations(userId);

  const handleSubmit = async (data: SubmitLogData) => {
    await submitLogMutation.mutateAsync(data);
  };

  return (
    <div className="flex flex-col gap-6 px-4 pb-24 pt-6">
      {/* Offline banner — shown when user is disconnected */}
      {isOffline && <OfflineBanner />}

      {/* Pending sync count — shown when there are unsynced entries */}
      {pendingCount > 0 && !isOffline && (
        <p className="text-xs text-muted-foreground">
          {pendingCount} {pendingCount === 1 ? 'log' : 'logs'} pending sync
        </p>
      )}

      {/* Log form */}
      <LogForm
        conditions={conditions}
        routineSteps={routineSteps}
        onSubmit={handleSubmit}
        isSubmitting={submitLogMutation.isPending}
      />

      {/* Divider */}
      <div className="border-t" />

      {/* Log history list — positioned below form per D-20 */}
      <LogHistoryList userId={userId} />
    </div>
  );
}
