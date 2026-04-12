'use client';

import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { SkinCondition, QuizAnswers } from '@/lib/schemas/quiz';

interface StepProps {
  onComplete: (data: Partial<QuizAnswers>) => void;
  onSkip: () => void;
  onBack: () => void;
  defaultValues?: Partial<QuizAnswers>;
}

const CONDITIONS: { value: SkinCondition; label: string; description: string }[] = [
  { value: 'acne', label: 'Acne', description: 'Breakouts, pimples, blackheads' },
  { value: 'rosacea', label: 'Rosacea', description: 'Redness, flushing, visible blood vessels' },
  { value: 'eczema', label: 'Eczema', description: 'Dry, itchy, inflamed skin patches' },
  { value: 'combination', label: 'Combination', description: 'Mix of oily and dry areas' },
  { value: 'other', label: 'Other', description: 'Any other skin concern' },
];

export function QuizStepConditions({ onComplete, onBack, defaultValues }: StepProps) {
  const [selected, setSelected] = useState<SkinCondition[]>(
    defaultValues?.conditionTags ?? []
  );
  const [error, setError] = useState<string | null>(null);

  function toggle(value: SkinCondition) {
    setSelected(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]
    );
    setError(null);
  }

  function handleNext() {
    if (selected.length === 0) {
      setError('Please select at least one skin condition.');
      return;
    }
    onComplete({ conditionTags: selected });
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">What skin conditions do you deal with?</h2>
        <p className="text-sm text-muted-foreground">Select all that apply.</p>
      </div>

      <div className="space-y-3" role="group" aria-label="Skin conditions">
        {CONDITIONS.map(({ value, label, description }) => {
          const id = `condition-${value}`;
          const checked = selected.includes(value);
          return (
            <label
              key={value}
              htmlFor={id}
              className="flex items-center gap-3 rounded-lg border p-4 cursor-pointer hover:bg-accent transition-colors min-h-[44px]"
            >
              <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={() => toggle(value)}
                aria-label={label}
              />
              <div className="flex-1 min-w-0">
                <span className="font-medium">{label}</span>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
            </label>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={onBack} className="min-h-[44px]">
          Back
        </Button>
        <Button onClick={handleNext} className="flex-1 min-h-[44px]">
          Next
        </Button>
      </div>
    </div>
  );
}
