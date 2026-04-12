'use client';

interface RoutineStep {
  id: string;
  order: number;
  timeOfDay: string;
  productName: string;
  productCategory: string;
  instructions: string | null;
}

interface RoutineStepCardProps {
  step: RoutineStep;
  stepNumber: number;
}

export function RoutineStepCard({ step, stepNumber }: RoutineStepCardProps) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
        {stepNumber}
      </span>
      <div className="space-y-1 min-w-0">
        <p className="text-sm font-medium leading-tight">{step.productName}</p>
        <p className="text-xs text-muted-foreground capitalize">{step.productCategory}</p>
        {step.instructions && (
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            {step.instructions}
          </p>
        )}
      </div>
    </div>
  );
}
