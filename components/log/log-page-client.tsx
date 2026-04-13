'use client';

import * as React from 'react';
import { LogForm } from '@/components/log/log-form';
import type { SubmitLogData } from '@/lib/schemas/log';

interface RoutineStepRow {
  id: string;
  productCategory: string;
  productName: string;
  status: string;
}

interface LogPageClientProps {
  conditions: string[];
  routineSteps?: RoutineStepRow[];
}

export function LogPageClient({ conditions, routineSteps = [] }: LogPageClientProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (data: SubmitLogData) => {
    setIsSubmitting(true);
    try {
      // Stub: Plan 05 (useLogMutations) will wire real submit logic
      console.log('[LogForm] submit stub — will be wired in Plan 05:', data);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <LogForm
      conditions={conditions}
      routineSteps={routineSteps}
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
    />
  );
}
