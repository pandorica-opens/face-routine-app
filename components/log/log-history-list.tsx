'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LogEntryCard } from '@/components/log/log-entry-card';
import { LogEditDialog } from '@/components/log/log-edit-dialog';
import { LogDeleteDialog } from '@/components/log/log-delete-dialog';
import { useLogHistory, type LogEntry } from '@/lib/hooks/use-log-history';

interface LogHistoryListProps {
  userId: string;
  conditions?: string[];
}

export function LogHistoryList({ userId, conditions = [] }: LogHistoryListProps) {
  const { entries, isLoading, hasMore, loadMore, isFetchingNextPage } =
    useLogHistory(userId);

  const [editEntry, setEditEntry] = React.useState<LogEntry | null>(null);
  const [deleteEntry, setDeleteEntry] = React.useState<LogEntry | null>(null);

  const handleEdit = (entry: LogEntry) => {
    setEditEntry(entry);
  };

  const handleDelete = (entry: LogEntry) => {
    setDeleteEntry(entry);
  };

  return (
    <section className="flex flex-col gap-4">
      {/* Section heading */}
      <h2 className="text-xl font-semibold">Past Entries</h2>

      {/* Loading state */}
      {isLoading && (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && entries.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <p className="text-base font-semibold text-foreground">No entries yet</p>
          <p className="text-sm text-muted-foreground max-w-xs">
            Log your first symptom score above to start tracking your skin over time.
          </p>
        </div>
      )}

      {/* Entry list */}
      {!isLoading && entries.length > 0 && (
        <div className="flex flex-col gap-3">
          {entries.map((entry) => (
            <LogEntryCard
              key={entry.loggedAt}
              entry={entry}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Load more button */}
      {hasMore && (
        <Button
          variant="outline"
          className="w-full min-h-[44px]"
          onClick={loadMore}
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? 'Loading...' : 'Load more entries'}
        </Button>
      )}

      {/* Footer count */}
      {entries.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Showing {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
        </p>
      )}

      {/* Edit dialog */}
      <LogEditDialog
        entry={editEntry}
        open={editEntry !== null}
        onOpenChange={(open) => {
          if (!open) setEditEntry(null);
        }}
        conditions={
          editEntry
            ? editEntry.symptoms.map((s) => s.condition)
            : conditions
        }
        userId={userId}
      />

      {/* Delete dialog */}
      <LogDeleteDialog
        entry={deleteEntry}
        open={deleteEntry !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteEntry(null);
        }}
        userId={userId}
      />
    </section>
  );
}
