'use client';
import { Badge } from '@/components/ui/badge';

export function QuizMidpointPreview() {
  return (
    <div className="w-full max-w-md space-y-4">
      <h2 className="text-lg font-semibold text-center">
        Here is what your routine will look like
      </h2>
      <p className="text-sm text-muted-foreground text-center">
        Just a few more questions to personalize it for you.
      </p>

      {/* Mock AM routine card */}
      <div className="rounded-lg border p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Morning routine</span>
          <Badge variant="secondary">AM</Badge>
        </div>
        <div className="space-y-2">
          {MOCK_AM_STEPS.map((step, i) => (
            <div key={i} className="flex items-start gap-3 p-2 rounded-md bg-muted/50">
              <span className="text-xs font-mono text-muted-foreground mt-0.5">{i + 1}</span>
              <div>
                <p className="text-sm font-medium">{step.productName}</p>
                <p className="text-xs text-muted-foreground">{step.category}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mock PM routine card */}
      <div className="rounded-lg border p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Evening routine</span>
          <Badge variant="secondary">PM</Badge>
        </div>
        <div className="space-y-2">
          {MOCK_PM_STEPS.map((step, i) => (
            <div key={i} className="flex items-start gap-3 p-2 rounded-md bg-muted/50">
              <span className="text-xs font-mono text-muted-foreground mt-0.5">{i + 1}</span>
              <div>
                <p className="text-sm font-medium">{step.productName}</p>
                <p className="text-xs text-muted-foreground">{step.category}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const MOCK_AM_STEPS = [
  { productName: 'Gentle cleanser', category: 'Cleanser' },
  { productName: 'Daily moisturizer', category: 'Moisturizer' },
  { productName: 'SPF 30+ sunscreen', category: 'Sun protection' },
];

const MOCK_PM_STEPS = [
  { productName: 'Evening cleanser', category: 'Cleanser' },
  { productName: 'Night moisturizer', category: 'Moisturizer' },
];
