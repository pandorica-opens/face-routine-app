'use client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { WellnessBadge } from '@/components/ui/wellness-badge';
import { RoutineStepCard } from './routine-step-card';

interface RoutineStep {
  id: string;
  order: number;
  timeOfDay: string;
  productName: string;
  productCategory: string;
  instructions: string | null;
}

interface RoutineTabsProps {
  steps: RoutineStep[];
}

export function RoutineTabs({ steps }: RoutineTabsProps) {
  const amSteps = steps
    .filter(s => s.timeOfDay === 'am')
    .sort((a, b) => a.order - b.order);
  const pmSteps = steps
    .filter(s => s.timeOfDay === 'pm')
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
          {amSteps.map((step, i) => (
            <RoutineStepCard key={step.id} step={step} stepNumber={i + 1} />
          ))}
        </TabsContent>

        <TabsContent value="pm" className="space-y-3 mt-4">
          {pmSteps.map((step, i) => (
            <RoutineStepCard key={step.id} step={step} stepNumber={i + 1} />
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
