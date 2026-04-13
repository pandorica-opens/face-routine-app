'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';

const PRODUCT_EVENTS = ['introduced', 'continued', 'paused', 'removed'] as const;

interface RoutineStepRow {
  id: string;
  productCategory: string;
  productName: string;
  status: string;
}

interface ProductTriggerSelectorProps {
  routineSteps: RoutineStepRow[];
  productEvents: Map<string, string>;
  onProductEventChange: (stepId: string, event: string | undefined) => void;
}

export function ProductTriggerSelector({
  routineSteps,
  productEvents,
  onProductEventChange,
}: ProductTriggerSelectorProps) {
  // Show all steps regardless of active/paused status — filter happens at query level
  if (routineSteps.length === 0) {
    return null;
  }

  return (
    <section aria-label="Product events">
      <h2 className="text-xl font-semibold mb-4">Product events (optional)</h2>
      <div className="flex flex-col gap-4">
        {routineSteps.map((step) => {
          const displayName = step.productName || step.productCategory;
          const currentEvent = productEvents.get(step.id);

          return (
            <div key={step.id} className="flex flex-col gap-2">
              <span className="text-sm text-muted-foreground">{displayName}</span>
              <div className="flex flex-wrap gap-2">
                {PRODUCT_EVENTS.map((event) => {
                  const isSelected = currentEvent === event;
                  return (
                    <button
                      key={event}
                      type="button"
                      onClick={() =>
                        onProductEventChange(step.id, isSelected ? undefined : event)
                      }
                      className="min-h-[44px] px-3 flex items-center"
                      aria-pressed={isSelected}
                      aria-label={`${event} for ${displayName}`}
                    >
                      <Badge
                        variant={isSelected ? 'default' : 'outline'}
                        className="pointer-events-none select-none capitalize"
                        style={
                          isSelected
                            ? { backgroundColor: 'var(--color-primary)', borderColor: 'var(--color-primary)' }
                            : undefined
                        }
                      >
                        {event}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
