'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConditionSliderRow } from '@/components/log/condition-slider-row';
import { LogDatePicker } from '@/components/log/log-date-picker';
import { LifestyleAccordion } from '@/components/log/lifestyle-accordion';
import { ProductTriggerSelector } from '@/components/log/product-trigger-selector';
import { submitLogSchema, type SubmitLogData } from '@/lib/schemas/log';
import type { BodyRegion } from '@/lib/schemas/log';

interface RoutineStepRow {
  id: string;
  productCategory: string;
  productName: string;
  status: string;
}

interface LogFormProps {
  conditions: string[];
  routineSteps?: RoutineStepRow[];
  onSubmit: (data: SubmitLogData) => Promise<void>;
  isSubmitting: boolean;
}

function isToday(date: Date): boolean {
  const today = new Date();
  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const BODY_REGION_VALUES = ['cheek', 'forehead', 'chin', 'neck', 'other'] as const;

function isBodyRegion(value: string | undefined): value is BodyRegion {
  return value !== undefined && (BODY_REGION_VALUES as readonly string[]).includes(value);
}

interface SymptomState {
  severity: number | undefined;
  bodyRegion: string | undefined;
}

export function LogForm({
  conditions,
  routineSteps = [],
  onSubmit,
  isSubmitting,
}: LogFormProps) {
  const today = new Date();
  const [logDate, setLogDate] = React.useState<Date>(today);
  const [symptoms, setSymptoms] = React.useState<Record<string, SymptomState>>(
    () =>
      Object.fromEntries(
        conditions.map((c) => [c, { severity: undefined, bodyRegion: undefined }])
      )
  );
  const [note, setNote] = React.useState('');

  // Lifestyle state
  const [sleepHours, setSleepHours] = React.useState<number | undefined>(undefined);
  const [stressLevel, setStressLevel] = React.useState<number | undefined>(undefined);
  const [dietNotes, setDietNotes] = React.useState('');
  const [envNotes, setEnvNotes] = React.useState('');

  // Product events state: Map from stepId -> event string
  const [productEvents, setProductEvents] = React.useState<Map<string, string>>(
    () => new Map()
  );

  const [formError, setFormError] = React.useState<string | undefined>(undefined);

  // Re-initialize symptom state when conditions change
  React.useEffect(() => {
    setSymptoms(
      Object.fromEntries(
        conditions.map((c) => [c, { severity: undefined, bodyRegion: undefined }])
      )
    );
  }, [conditions]);

  // At least one severity must be touched to enable submit
  const hasSeverity = conditions.some(
    (c) => symptoms[c]?.severity !== undefined
  );

  const handleProductEventChange = React.useCallback(
    (stepId: string, event: string | undefined) => {
      setProductEvents((prev) => {
        const next = new Map(prev);
        if (event === undefined) {
          next.delete(stepId);
        } else {
          next.set(stepId, event);
        }
        return next;
      });
    },
    []
  );

  const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(undefined);

    // Build symptoms array from touched conditions only
    const symptomEntries = conditions
      .filter((c) => symptoms[c]?.severity !== undefined)
      .map((c) => {
        const br = symptoms[c].bodyRegion;
        return {
          id: crypto.randomUUID(),
          condition: c,
          severity: symptoms[c].severity as number,
          bodyRegion: isBodyRegion(br) ? br : undefined,
        };
      });

    // Build trigger entries from lifestyle fields and product events
    const triggerEntries: SubmitLogData['triggers'] = [];

    if (sleepHours !== undefined) {
      triggerEntries.push({
        id: crypto.randomUUID(),
        triggerType: 'sleep',
        triggerValue: String(sleepHours),
      });
    }
    if (stressLevel !== undefined) {
      triggerEntries.push({
        id: crypto.randomUUID(),
        triggerType: 'stress',
        triggerValue: String(stressLevel),
      });
    }
    if (dietNotes.trim()) {
      triggerEntries.push({
        id: crypto.randomUUID(),
        triggerType: 'food',
        triggerValue: dietNotes.trim(),
      });
    }
    if (envNotes.trim()) {
      triggerEntries.push({
        id: crypto.randomUUID(),
        triggerType: 'environment',
        triggerValue: envNotes.trim(),
      });
    }
    for (const [stepId, event] of productEvents) {
      triggerEntries.push({
        id: crypto.randomUUID(),
        triggerType: 'product',
        triggerValue: `${stepId}:${event}`,
      });
    }

    const data = {
      loggedAt: logDate.toISOString(),
      symptoms: symptomEntries,
      triggers: triggerEntries,
      notes: note.trim() || undefined,
    };

    const result = submitLogSchema.safeParse(data);
    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? 'Validation error');
      return;
    }

    await onSubmit(result.data);

    // Reset on success: clear all fields; date stays today
    setSymptoms(
      Object.fromEntries(
        conditions.map((c) => [c, { severity: undefined, bodyRegion: undefined }])
      )
    );
    setNote('');
    setLogDate(new Date());
    setSleepHours(undefined);
    setStressLevel(undefined);
    setDietNotes('');
    setEnvNotes('');
    setProductEvents(new Map());
  };

  const dateIsToday = isToday(logDate);
  const headingText = dateIsToday
    ? "Today's Log"
    : `Log for ${formatShortDate(logDate)}`;
  const submitLabel = dateIsToday
    ? "Save today's log"
    : `Save log for ${formatShortDate(logDate)}`;

  // Empty conditions state: show quiz prompt
  if (conditions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-6 py-12 text-center">
        <p className="text-base text-muted-foreground max-w-[280px]">
          Complete your skin quiz to start logging symptoms.
        </p>
        <Button variant="default" className="min-h-[44px] px-6" asChild>
          <Link href="/quiz">Start skin quiz</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="flex flex-col gap-6 px-4 py-6"
      noValidate
    >
      {/* Date picker */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="log-date" className="text-sm font-semibold">
          Date
        </Label>
        <LogDatePicker date={logDate} onDateChange={setLogDate} />
      </div>

      {/* Page heading */}
      <h1 className="text-xl font-semibold">{headingText}</h1>

      {/* Severity sliders — one per tracked condition */}
      <section aria-label="Symptom severity" className="flex flex-col gap-4">
        {conditions.map((condition) => (
          <ConditionSliderRow
            key={condition}
            condition={condition}
            value={symptoms[condition]?.severity}
            onChange={(value) =>
              setSymptoms((prev) => ({
                ...prev,
                [condition]: { ...prev[condition], severity: value },
              }))
            }
            bodyRegion={symptoms[condition]?.bodyRegion}
            onBodyRegionChange={(region) =>
              setSymptoms((prev) => ({
                ...prev,
                [condition]: { ...prev[condition], bodyRegion: region },
              }))
            }
          />
        ))}
      </section>

      {/* Lifestyle accordion */}
      <LifestyleAccordion
        sleepHours={sleepHours}
        onSleepChange={setSleepHours}
        stressLevel={stressLevel}
        onStressChange={setStressLevel}
        dietNotes={dietNotes}
        onDietNotesChange={setDietNotes}
        envNotes={envNotes}
        onEnvNotesChange={setEnvNotes}
      />

      {/* Product trigger selector */}
      <ProductTriggerSelector
        routineSteps={routineSteps}
        productEvents={productEvents}
        onProductEventChange={handleProductEventChange}
      />

      {/* Optional free-text note */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="log-note" className="text-sm font-semibold">
          Notes (optional)
        </Label>
        <textarea
          id="log-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Any observations about your skin today..."
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
          aria-label="Notes (optional)"
        />
        <p className="text-xs text-muted-foreground text-right">
          {note.length}/500
        </p>
      </div>

      {/* Form-level error */}
      {formError && (
        <p className="text-sm text-destructive" role="alert">
          {formError}
        </p>
      )}

      {/* Submit button — disabled until at least one severity is touched */}
      <Button
        type="submit"
        disabled={!hasSeverity || isSubmitting}
        className="min-h-[44px] w-full"
        style={{ backgroundColor: hasSeverity ? 'var(--color-primary)' : undefined }}
      >
        {isSubmitting ? 'Saving...' : submitLabel}
      </Button>
    </form>
  );
}
