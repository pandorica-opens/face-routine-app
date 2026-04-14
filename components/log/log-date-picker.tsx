'use client';

import * as React from 'react';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface LogDatePickerProps {
  date: Date;
  onDateChange: (date: Date) => void;
}

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function LogDatePicker({ date, onDateChange }: LogDatePickerProps) {
  const [open, setOpen] = React.useState(false);

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const handleSelect = (selected: Date | undefined) => {
    if (selected) {
      onDateChange(selected);
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id="log-date"
          type="button"
          variant="outline"
          className="min-h-[44px] w-full justify-start gap-2 text-left font-normal"
          aria-label={`Selected date: ${formatDisplayDate(date)}. Tap to change.`}
        >
          <CalendarIcon className="h-4 w-4 opacity-60" aria-hidden="true" />
          <span>{formatDisplayDate(date)}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleSelect}
          disabled={(d) => d > today || d < thirtyDaysAgo}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
