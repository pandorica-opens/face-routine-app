'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { updateNotificationCadence } from '@/lib/actions/push';
import { analytics } from '@/lib/analytics';

interface NotificationCadencePickerProps {
  currentCadence: string;
}

const CADENCE_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'every_2_days', label: 'Every 2 days' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'off', label: 'Off' },
];

/**
 * RadioGroup for selecting notification reminder frequency.
 * Only visible when notification permission is granted.
 * Calls updateNotificationCadence server action on change (LOG-10).
 */
export function NotificationCadencePicker({ currentCadence }: NotificationCadencePickerProps) {
  const [permission, setPermission] = React.useState<NotificationPermission | null>(null);
  const [cadence, setCadence] = React.useState(currentCadence ?? 'daily');

  React.useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // Only show when push permission is granted
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return null;
  }
  if (permission !== 'granted') {
    return null;
  }

  async function handleCadenceChange(value: string) {
    setCadence(value);
    const result = await updateNotificationCadence({ cadence: value });
    if (result.success) {
      toast.success('Reminder preference updated');
      // ANA-08: If push_notification_opted_out rate exceeds 20% in month 1,
      // review notification cadence strategy. Monitor via PostHog dashboard.
      if (value === 'off') {
        analytics.pushNotificationOptedOut();
      }
    } else {
      toast.error('Could not update preference. Please try again.');
    }
  }

  return (
    <div className="mt-4 mb-4">
      <p className="text-sm font-semibold mb-3">Reminder frequency</p>
      <RadioGroup value={cadence} onValueChange={handleCadenceChange} className="gap-1">
        {CADENCE_OPTIONS.map((option) => (
          <div
            key={option.value}
            className="flex items-center space-x-3 min-h-[44px] px-2 rounded-md hover:bg-muted/50 transition-colors"
          >
            <RadioGroupItem value={option.value} id={`cadence-${option.value}`} />
            <Label
              htmlFor={`cadence-${option.value}`}
              className="text-sm cursor-pointer flex-1 py-3"
            >
              {option.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
}
