'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { QuizAnswers } from '@/lib/schemas/quiz';

interface StepProps {
  onComplete: (data: Partial<QuizAnswers>) => void;
  onSkip: () => void;
  onBack: () => void;
  defaultValues?: Partial<QuizAnswers>;
}

export function QuizStepLifestyle({ onComplete, onSkip, onBack, defaultValues }: StepProps) {
  const [sleepHours, setSleepHours] = useState<string>(
    defaultValues?.lifestyle?.sleepHours?.toString() ?? ''
  );
  const [stressLevel, setStressLevel] = useState<string>(
    defaultValues?.lifestyle?.stressLevel?.toString() ?? ''
  );
  const [waterIntake, setWaterIntake] = useState<string>(
    defaultValues?.lifestyle?.waterIntakeLiters?.toString() ?? ''
  );

  function handleNext() {
    const lifestyle: QuizAnswers['lifestyle'] = {};

    const sleep = parseFloat(sleepHours);
    if (!isNaN(sleep) && sleep >= 0 && sleep <= 24) {
      lifestyle.sleepHours = sleep;
    }

    const stress = parseFloat(stressLevel);
    if (!isNaN(stress) && stress >= 1 && stress <= 10) {
      lifestyle.stressLevel = stress;
    }

    const water = parseFloat(waterIntake);
    if (!isNaN(water) && water >= 0 && water <= 10) {
      lifestyle.waterIntakeLiters = water;
    }

    onComplete({
      lifestyle: Object.keys(lifestyle).length > 0 ? lifestyle : undefined,
    });
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Tell us about your lifestyle</h2>
        <p className="text-sm text-muted-foreground">
          These help us personalize your routine. All fields are optional.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="sleep-hours">Average sleep hours per night</Label>
          <Input
            id="sleep-hours"
            type="number"
            placeholder="7"
            min={0}
            max={24}
            step={0.5}
            value={sleepHours}
            onChange={(e) => setSleepHours(e.target.value)}
            className="min-h-[44px]"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stress-level">Stress level (1 = low, 10 = high)</Label>
          <Input
            id="stress-level"
            type="number"
            placeholder="5"
            min={1}
            max={10}
            step={1}
            value={stressLevel}
            onChange={(e) => setStressLevel(e.target.value)}
            className="min-h-[44px]"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="water-intake">Daily water intake (liters)</Label>
          <Input
            id="water-intake"
            type="number"
            placeholder="2"
            min={0}
            max={10}
            step={0.25}
            value={waterIntake}
            onChange={(e) => setWaterIntake(e.target.value)}
            className="min-h-[44px]"
          />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={onBack} className="min-h-[44px]">
          Back
        </Button>
        <Button variant="ghost" onClick={onSkip} className="min-h-[44px]">
          Skip
        </Button>
        <Button onClick={handleNext} className="flex-1 min-h-[44px]">
          Next
        </Button>
      </div>
    </div>
  );
}
