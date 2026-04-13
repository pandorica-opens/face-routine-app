'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConditionSliderRow } from '@/components/log/condition-slider-row';
import { LogDatePicker } from '@/components/log/log-date-picker';
import { submitLogSchema, type SubmitLogData } from '@/lib/schemas/log';

interface LogFormProps {
  conditions: string[];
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

interface SymptomState {
  severity: number | undefined;
  bodyRegion: string | undefined;
}

export function LogForm({ conditions, onSubmit, isSubmitting }: LogFormProps) {
  const today = new Date();
  const [logDate, setLogDate] = React.useState<Date>(today);
  const [symptoms, setSymptoms] = React.useState<Record<string, SymptomState>>(
    () =>
      Object.fromEntries(
        conditions.map((c) => [c, { severity: undefined, bodyRegion: undefined }])
      )
  );
  const [note, setNote] = React.useState('');

  // Re-initialize symptom state when conditions change
  React.useEffect(() => {
    setSymptoms(
      Object.fromEntries(
        conditions.map((c) => [c, { severity: undefined, bodyRegion: undefined }])
      )
    );
  }, [conditions]);

  const { handleSubmit, setError, formState: { errors } } = useForm<SubmitLogData>({
    resolver: zodResolver(submitLogSchema),
  });

  // At least one severity must be touched to enable submit
  const hasSeverity = conditions.some(
    (c) => symptoms[c]?.severity !== undefined
  );

  const handleFormSubmit = async () => {
    // Build symptoms array from touched conditions only
    const symptomEntries = conditions
      .filter((c) => symptoms[c]?.severity !== undefined)
      .map((c) => ({
        id: crypto.randomUUID(),
        condition: c,
        severity: symptoms[c].severity as number,
        bodyRegion: symptoms[c].bodyRegion,
      }));

    const data: SubmitLogData = {
      logDate,
      symptoms: symptomEntries,
      note: note.trim() || undefined,
    };

    const result = submitLogSchema.safeParse(data);
    if (!result.success) {
      setError('root', { message: result.error.issues[0]?.message ?? 'Validation error' });
      return;
    }

    await onSubmit(result.data);

    // Reset on success: clear sliders and notes; date stays today
    setSymptoms(
      Object.fromEntries(
        conditions.map((c) => [c, { severity: undefined, bodyRegion: undefined }])
      )
    );
    setNote('');
    setLogDate(new Date());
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
      onSubmit={handleSubmit(handleFormSubmit)}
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

      {/* TODO: Plan 03 — Lifestyle accordion goes here */}
      {/* TODO: Plan 03 — Product trigger selector goes here */}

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
      {errors.root && (
        <p className="text-sm text-destructive" role="alert">
          {errors.root.message}
        </p>
      )}

      {/* Submit button — disabled until at least one severity is touched */}
      <Button
        type="submit"
        disabled={!hasSeverity || isSubmitting}
        className="min-h-[44px] w-full"
        style={{ backgroundColor: hasSeverity ? 'oklch(57% 0.12 42)' : undefined }}
      >
        {isSubmitting ? 'Saving...' : submitLabel}
      </Button>
    </form>
  );
}
