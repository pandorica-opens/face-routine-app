'use client';

import * as React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface LifestyleAccordionProps {
  sleepHours: number | undefined;
  onSleepChange: (val: number | undefined) => void;
  stressLevel: number | undefined;
  onStressChange: (val: number | undefined) => void;
  dietNotes: string;
  onDietNotesChange: (val: string) => void;
  envNotes: string;
  onEnvNotesChange: (val: string) => void;
}

export function LifestyleAccordion({
  sleepHours,
  onSleepChange,
  stressLevel,
  onStressChange,
  dietNotes,
  onDietNotesChange,
  envNotes,
  onEnvNotesChange,
}: LifestyleAccordionProps) {
  const stressAriaLabel =
    stressLevel !== undefined
      ? `Stress level, ${stressLevel} out of 10`
      : 'Stress level, not set';

  return (
    <Accordion type="single" collapsible>
      <AccordionItem value="lifestyle" className="border rounded-lg px-4">
        <AccordionTrigger className="text-sm font-semibold py-3 min-h-[44px]">
          Lifestyle triggers (optional)
        </AccordionTrigger>
        <AccordionContent>
          <div className="flex flex-col gap-4 pb-2">
            {/* Sleep hours */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="sleep-hours" className="text-sm font-semibold">
                Sleep hours
              </Label>
              <Input
                id="sleep-hours"
                type="number"
                min={0}
                max={24}
                step={0.5}
                placeholder="e.g. 7.5"
                value={sleepHours !== undefined ? String(sleepHours) : ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '' || raw === undefined) {
                    onSleepChange(undefined);
                  } else {
                    const parsed = parseFloat(raw);
                    onSleepChange(isNaN(parsed) ? undefined : parsed);
                  }
                }}
                className="min-h-[44px]"
              />
            </div>

            {/* Stress level */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-sm font-semibold">Stress level</Label>
                <span
                  className="min-w-[2rem] text-right text-sm font-semibold tabular-nums"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {stressLevel !== undefined ? String(stressLevel) : '--'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-semibold select-none">
                  1
                </span>
                <div className="flex-1 min-h-[44px] flex items-center">
                  <Slider
                    min={1}
                    max={10}
                    step={1}
                    value={stressLevel !== undefined ? [stressLevel] : []}
                    onValueChange={(vals: number[]) => {
                      if (vals.length > 0) onStressChange(vals[0]);
                    }}
                    aria-label={stressAriaLabel}
                    className="[&_[data-slot=slider-thumb]]:bg-[oklch(57%_0.12_42)] [&_.bg-primary]:bg-[oklch(57%_0.12_42)]"
                  />
                </div>
                <span className="text-xs text-muted-foreground font-semibold select-none">
                  10
                </span>
              </div>
              {stressLevel !== undefined && (
                <button
                  type="button"
                  onClick={() => onStressChange(undefined)}
                  className="self-start text-xs text-muted-foreground underline min-h-[44px] px-0"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Diet notes */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="diet-notes" className="text-sm font-semibold">
                Diet notes
              </Label>
              <Input
                id="diet-notes"
                type="text"
                placeholder="What did you eat today?"
                maxLength={300}
                value={dietNotes}
                onChange={(e) => onDietNotesChange(e.target.value)}
                className="min-h-[44px]"
              />
            </div>

            {/* Environment notes */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="env-notes" className="text-sm font-semibold">
                Environment notes
              </Label>
              <Input
                id="env-notes"
                type="text"
                placeholder="Weather, pollution, travel..."
                maxLength={300}
                value={envNotes}
                onChange={(e) => onEnvNotesChange(e.target.value)}
                className="min-h-[44px]"
              />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
