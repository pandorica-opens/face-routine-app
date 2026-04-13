'use client';

import * as React from 'react';
import { LogForm } from '@/components/log/log-form';
import type { SubmitLogData } from '@/lib/schemas/log';

interface LogPageClientProps {
  conditions: string[];
}

export function LogPageClient({ conditions }: LogPageClientProps) {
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
      onSubmit={handleSubmit}
      isSubmitting={isSubmitting}
    />
  );
}
