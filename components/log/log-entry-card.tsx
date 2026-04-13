'use client';

import * as React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { LogEntry } from '@/lib/hooks/use-log-history';

interface LogEntryCardProps {
  entry: LogEntry;
  onEdit: (entry: LogEntry) => void;
  onDelete: (entry: LogEntry) => void;
}

function formatDisplayDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function LogEntryCard({ entry, onEdit, onDelete }: LogEntryCardProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  const conditionSummary = entry.symptoms
    .map((s) => `${capitalize(s.condition)}: ${s.severity}`)
    .join(', ');

  const triggerCount = entry.triggers.length;

  return (
    <Card
      className="w-full cursor-pointer transition-colors hover:bg-[oklch(93%_0.015_60)]"
      onClick={() => setIsExpanded((prev) => !prev)}
    >
      <CardContent className="p-4">
        {/* Collapsed header — always visible */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1 flex-1 min-w-0">
            {/* Date */}
            <span className="text-sm font-semibold text-foreground">
              {formatDisplayDate(entry.loggedAt)}
            </span>
            {/* Condition scores summary */}
            <span className="text-sm text-muted-foreground truncate">
              {conditionSummary || 'No symptoms logged'}
            </span>
            {/* Trigger count badge */}
            {triggerCount > 0 && (
              <div className="mt-1">
                <Badge variant="secondary" className="text-xs">
                  +{triggerCount} {triggerCount === 1 ? 'trigger' : 'triggers'}
                </Badge>
              </div>
            )}
          </div>
          {/* Expand/collapse indicator */}
          <div className="shrink-0 text-muted-foreground mt-0.5">
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </div>

        {/* Expanded details */}
        {isExpanded && (
          <div
            className="mt-4 space-y-4 border-t pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Symptoms */}
            {entry.symptoms.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Symptoms</p>
                <ul className="space-y-1">
                  {entry.symptoms.map((s) => (
                    <li key={s.id} className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {capitalize(s.condition)}
                      </span>
                      {': '}
                      <span>{s.severity}/10</span>
                      {s.bodyRegion && (
                        <span className="ml-1 text-xs">
                          ({capitalize(s.bodyRegion)})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Triggers */}
            {entry.triggers.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">Triggers</p>
                <ul className="space-y-1">
                  {entry.triggers.map((t) => (
                    <li key={t.id} className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {capitalize(t.triggerType)}
                      </span>
                      {': '}
                      <span>{t.triggerValue}</span>
                      {t.quantity && (
                        <span className="ml-1 text-xs">({t.quantity})</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Notes */}
            {entry.notes && (
              <div className="space-y-1">
                <p className="text-sm font-semibold">Notes</p>
                <p className="text-sm text-muted-foreground">{entry.notes}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                className="min-h-[44px] flex-1"
                onClick={() => onEdit(entry)}
              >
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-[44px] flex-1 border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => onDelete(entry)}
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
