'use client';

import { useState } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { SkinType, QuizAnswers } from '@/lib/schemas/quiz';

interface StepProps {
  onComplete: (data: Partial<QuizAnswers>) => void;
  onSkip: () => void;
  onBack: () => void;
  defaultValues?: Partial<QuizAnswers>;
}

const SKIN_TYPES: { value: SkinType; label: string; description: string }[] = [
  { value: 'oily', label: 'Oily', description: 'Shiny, enlarged pores, prone to breakouts' },
  { value: 'dry', label: 'Dry', description: 'Tight, flaky, rough texture' },
  { value: 'combination', label: 'Combination', description: 'Oily T-zone, dry cheeks' },
  { value: 'sensitive', label: 'Sensitive', description: 'Easily irritated, reacts to products' },
  { value: 'normal', label: 'Normal', description: 'Balanced, few imperfections' },
];

export function QuizStepSkinType({ onComplete, onBack, defaultValues }: StepProps) {
  const [selected, setSelected] = useState<SkinType | undefined>(
    defaultValues?.skinType
  );
  const [error, setError] = useState<string | null>(null);

  function handleNext() {
    if (!selected) {
      setError('Please select your skin type.');
      return;
    }
    onComplete({ skinType: selected });
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">What is your skin type?</h2>
        <p className="text-sm text-muted-foreground">Select the one that best describes your skin.</p>
      </div>

      <RadioGroup
        value={selected}
        onValueChange={(v) => {
          setSelected(v as SkinType);
          setError(null);
        }}
        className="space-y-3"
        aria-label="Skin type"
      >
        {SKIN_TYPES.map(({ value, label, description }) => {
          const id = `skin-type-${value}`;
          return (
            <label
              key={value}
              htmlFor={id}
              className="flex items-center gap-3 rounded-lg border p-4 cursor-pointer hover:bg-accent transition-colors min-h-[44px]"
            >
              <RadioGroupItem id={id} value={value} aria-label={label} />
              <div className="flex-1 min-w-0">
                <span className="font-medium">{label}</span>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
            </label>
          );
        })}
      </RadioGroup>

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
