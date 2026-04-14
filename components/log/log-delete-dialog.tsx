'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useLogMutations } from '@/lib/hooks/use-log-mutations';
import type { LogEntry } from '@/lib/hooks/use-log-history';

interface LogDeleteDialogProps {
  entry: LogEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
}

export function LogDeleteDialog({
  entry,
  open,
  onOpenChange,
  userId,
}: LogDeleteDialogProps) {
  const { deleteLogMutation } = useLogMutations(userId);

  const handleConfirm = async () => {
    if (!entry) return;
    const result = await deleteLogMutation.mutateAsync({ logGroupDate: entry.loggedAt });
    if (result.success) {
      onOpenChange(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-semibold">
            Delete this log entry?
          </AlertDialogTitle>
          <AlertDialogDescription
            className="text-sm"
            id="delete-log-description"
          >
            Delete this log entry? This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              disabled={deleteLogMutation.isPending}
            >
              Cancel
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              variant="destructive"
              size="sm"
              className="min-h-[44px]"
              onClick={handleConfirm}
              disabled={deleteLogMutation.isPending}
            >
              {deleteLogMutation.isPending ? 'Deleting...' : 'Delete entry'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
