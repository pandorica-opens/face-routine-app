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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface RoutineConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: 'remove' | 'pause';
  stepName: string;
  onConfirm: () => void;
  isPending?: boolean;
}

export function RoutineConfirmDialog({
  open,
  onOpenChange,
  action,
  stepName: _stepName,
  onConfirm,
  isPending,
}: RoutineConfirmDialogProps) {
  if (action === 'remove') {
    return (
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold">
              Remove this step?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              This step will be removed and today&apos;s date will be logged. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="ghost" size="sm" disabled={isPending}>
                Don&apos;t remove
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                size="sm"
                onClick={onConfirm}
                disabled={isPending}
              >
                {isPending ? 'Removing...' : 'Remove step'}
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  // action === 'pause'
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base font-semibold">Pause this step?</DialogTitle>
          <DialogDescription className="text-sm">
            This step will be paused and today&apos;s date will be logged.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Keep step
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? 'Pausing...' : 'Pause step'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
