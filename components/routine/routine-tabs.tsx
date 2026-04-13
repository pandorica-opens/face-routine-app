'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { WellnessBadge } from '@/components/ui/wellness-badge';
import { RoutineStepCard } from './routine-step-card';
import { RoutineAddSheet } from './routine-add-sheet';
import type { EditStepInput, AddStepInput } from '@/lib/schemas/routine';

interface RoutineStep {
  id: string;
  order: number;
  timeOfDay: string;
  productName: string;
  productCategory: string;
  instructions: string | null;
  status: string; // 'active' | 'paused' | 'removed'
  pausedAt: string | null;
  affiliateUrl: string | null;
  affiliateExpiry: string | null;
  affiliateFallbackUrl: string | null;
}

interface RoutineTabsProps {
  steps: RoutineStep[];
  onEdit?: (values: EditStepInput) => void;
  onAdd?: (values: AddStepInput) => void;
  onPause?: (stepId: string) => void;
  onRemove?: (stepId: string) => void;
  onResume?: (stepId: string) => void;
}

export function RoutineTabs({ steps, onEdit, onAdd, onPause, onRemove, onResume }: RoutineTabsProps) {
  // Exclude removed steps (defense in depth — server should not send them)
  const visibleSteps = steps.filter((s) => s.status !== 'removed');

  const amSteps = visibleSteps
    .filter((s) => s.timeOfDay === 'am')
    .sort((a, b) => a.order - b.order);
  const pmSteps = visibleSteps
    .filter((s) => s.timeOfDay === 'pm')
    .sort((a, b) => a.order - b.order);

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your routine</h1>
        <Badge variant="outline" className="text-xs">
          Starting point based on your quiz answers
        </Badge>
      </div>

      <WellnessBadge />

      <Tabs defaultValue="am" className="w-full">
        <TabsList className="w-full">
          <TabsTrigger value="am" className="flex-1">
            Morning ({amSteps.length})
          </TabsTrigger>
          <TabsTrigger value="pm" className="flex-1">
            Evening ({pmSteps.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="am" className="space-y-3 mt-4">
          {amSteps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm font-semibold text-foreground">No steps yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Tap &apos;+ Add step&apos; to build your routine.
              </p>
            </div>
          ) : (
            amSteps.map((step, i) => (
              <RoutineStepCard
                key={step.id}
                step={step}
                stepNumber={i + 1}
                onEdit={onEdit}
                onPause={onPause}
                onRemove={onRemove}
                onResume={onResume}
              />
            ))
          )}
          <RoutineAddSheet timeOfDay="am" onAdd={onAdd ?? (() => {})} />
        </TabsContent>

        <TabsContent value="pm" className="space-y-3 mt-4">
          {pmSteps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm font-semibold text-foreground">No steps yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Tap &apos;+ Add step&apos; to build your routine.
              </p>
            </div>
          ) : (
            pmSteps.map((step, i) => (
              <RoutineStepCard
                key={step.id}
                step={step}
                stepNumber={i + 1}
                onEdit={onEdit}
                onPause={onPause}
                onRemove={onRemove}
                onResume={onResume}
              />
            ))
          )}
          <RoutineAddSheet timeOfDay="pm" onAdd={onAdd ?? (() => {})} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
