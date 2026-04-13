'use client';

import * as React from 'react';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const BODY_REGIONS = ['Cheek', 'Forehead', 'Chin', 'Neck', 'Other'] as const;

interface ConditionSliderRowProps {
  condition: string;
  value: number | undefined;
  onChange: (value: number) => void;
  bodyRegion?: string;
  onBodyRegionChange?: (region: string | undefined) => void;
}

export function ConditionSliderRow({
  condition,
  value,
  onChange,
  bodyRegion,
  onBodyRegionChange,
}: ConditionSliderRowProps) {
  const displayLabel = condition.charAt(0).toUpperCase() + condition.slice(1);
  const numericDisplay = value !== undefined ? String(value) : '--';
  const sliderAriaLabel = `${displayLabel} severity, ${value !== undefined ? `${value} out of 10` : 'not set'}`;

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-[oklch(93%_0.015_60)] p-4">
      {/* Row: label + numeric readout */}
      <div className="flex items-center justify-between gap-2">
        <Label className="text-sm font-semibold">{displayLabel}</Label>
        <span
          className="min-w-[2rem] text-right text-sm font-semibold tabular-nums"
          aria-live="polite"
          aria-atomic="true"
        >
          {numericDisplay}
        </span>
      </div>

      {/* Slider row: range labels + slider */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground font-semibold select-none">1</span>
        <div className="flex-1 min-h-[44px] flex items-center">
          <Slider
            min={1}
            max={10}
            step={1}
            value={value !== undefined ? [value] : []}
            onValueChange={(vals) => {
              if (vals.length > 0) onChange(vals[0]);
            }}
            aria-label={sliderAriaLabel}
            className="[&_[data-slot=slider-thumb]]:bg-[oklch(57%_0.12_42)] [&_.bg-primary]:bg-[oklch(57%_0.12_42)]"
          />
        </div>
        <span className="text-xs text-muted-foreground font-semibold select-none">10</span>
      </div>

      {/* Optional body region selector */}
      {onBodyRegionChange && (
        <div className="flex items-center gap-2">
          <Select
            value={bodyRegion ?? ''}
            onValueChange={(val) =>
              onBodyRegionChange(val === '' ? undefined : val)
            }
          >
            <SelectTrigger
              className="min-h-[44px] w-full text-sm"
              aria-label={`Body region for ${displayLabel}`}
            >
              <SelectValue placeholder="Add region" />
            </SelectTrigger>
            <SelectContent>
              {BODY_REGIONS.map((region) => (
                <SelectItem key={region} value={region}>
                  {region}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
