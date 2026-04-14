'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConditionSliderRow } from '@/components/log/condition-slider-row';
import { useLogMutations } from '@/lib/hooks/use-log-mutations';
import type { LogEntry } from '@/lib/hooks/use-log-history';
import type { BodyRegion } from '@/lib/schemas/log';

interface SymptomState {
  severity: number | undefined;
  bodyRegion: string | undefined;
}

interface LogEditDialogProps {
  entry: LogEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conditions: string[];
  userId: string;
}

const BODY_REGION_VALUES = ['cheek', 'forehead', 'chin', 'neck', 'other'] as const;

function isBodyRegion(value: string | undefined): value is BodyRegion {
  return value !== undefined && (BODY_REGION_VALUES as readonly string[]).includes(value);
}

function formatDisplayDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function LogEditDialog({
  entry,
  open,
  onOpenChange,
  conditions,
  userId,
}: LogEditDialogProps) {
  const { editLogMutation } = useLogMutations(userId);

  // Initialize symptom state from entry
  const initialSymptoms = React.useMemo<Record<string, SymptomState>>(() => {
    if (!entry) return {};
    const map: Record<string, SymptomState> = {};
    for (const s of entry.symptoms) {
      map[s.condition] = {
        severity: s.severity,
        bodyRegion: s.bodyRegion ?? undefined,
      };
    }
    return map;
  }, [entry]);

  const [symptoms, setSymptoms] = React.useState<Record<string, SymptomState>>(initialSymptoms);
  const [notes, setNotes] = React.useState<string>(entry?.notes ?? '');

  // Reset form when entry changes
  React.useEffect(() => {
    setSymptoms(initialSymptoms);
    setNotes(entry?.notes ?? '');
  }, [entry, initialSymptoms]);

  const handleSeverityChange = (condition: string, value: number) => {
    setSymptoms((prev) => ({
      ...prev,
      [condition]: { ...prev[condition], severity: value },
    }));
  };

  const handleBodyRegionChange = (condition: string, region: string | undefined) => {
    setSymptoms((prev) => ({
      ...prev,
      [condition]: { ...prev[condition], bodyRegion: region },
    }));
  };

  const hasAtLeastOneSeverity = Object.values(symptoms).some(
    (s) => s.severity !== undefined
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entry || !hasAtLeastOneSeverity) return;

    const symptomEntries = conditions
      .filter((c) => symptoms[c]?.severity !== undefined)
      .map((c) => ({
        id: entry.symptoms.find((s) => s.condition === c)?.id ?? crypto.randomUUID(),
        condition: c,
        severity: symptoms[c].severity!,
        bodyRegion: isBodyRegion(symptoms[c].bodyRegion)
          ? symptoms[c].bodyRegion
          : undefined,
      }));

    const result = await editLogMutation.mutateAsync({
      logGroupDate: entry.loggedAt,
      loggedAt: entry.loggedAt,
      symptoms: symptomEntries,
      triggers: entry.triggers.map((t) => ({
        id: t.id,
        triggerType: t.triggerType as 'product' | 'food' | 'sleep' | 'stress' | 'environment',
        triggerValue: t.triggerValue,
        quantity: t.quantity ?? undefined,
      })),
      notes: notes.trim() || undefined,
    });

    if (result.success) {
      onOpenChange(false);
    }
  };

  if (!entry) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">
            Edit log for {formatDisplayDate(entry.loggedAt)}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Condition sliders */}
          {conditions.map((condition) => (
            <ConditionSliderRow
              key={condition}
              condition={condition}
              value={symptoms[condition]?.severity}
              onChange={(value) => handleSeverityChange(condition, value)}
              bodyRegion={symptoms[condition]?.bodyRegion}
              onBodyRegionChange={(region) => handleBodyRegionChange(condition, region)}
            />
          ))}

          {/* Notes */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-notes" className="text-sm font-semibold">
              Notes (optional)
            </Label>
            <textarea
              id="edit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Any observations about your skin today..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
          </div>

          {/* Submit */}
          <Button
            type="submit"
            className="w-full min-h-[44px]"
            disabled={!hasAtLeastOneSeverity || editLogMutation.isPending}
          >
            {editLogMutation.isPending ? 'Updating...' : 'Update log'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
