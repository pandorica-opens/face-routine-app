'use client';

import { useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RoutineEditForm } from './routine-edit-form';
import { RoutineConfirmDialog } from './routine-confirm-dialog';
import type { EditStepInput } from '@/lib/schemas/routine';
import { resolveAffiliateUrl } from '@/lib/affiliate-utils';

interface RoutineStep {
  id: string;
  order: number;
  timeOfDay: string;
  productName: string;
  productCategory: string;
  instructions: string | null;
  status: string; // 'active' | 'paused' | 'removed'
  pausedAt: string | null;
  affiliateUrl: string | null;
  affiliateExpiry: string | null;
  affiliateFallbackUrl: string | null;
}

interface RoutineStepCardProps {
  step: RoutineStep;
  stepNumber: number;
  onEdit?: (values: EditStepInput) => void;
  onPause?: (stepId: string) => void;
  onRemove?: (stepId: string) => void;
  onResume?: (stepId: string) => void;
  isEditPending?: boolean;
  isPausePending?: boolean;
  isRemovePending?: boolean;
}

const SWIPE_REVEAL_THRESHOLD = 80;
const SWIPE_REVEAL_FULL = 160;

export function RoutineStepCard({
  step,
  stepNumber,
  onEdit,
  onPause,
  onRemove,
  onResume,
  isEditPending,
  isPausePending,
  isRemovePending,
}: RoutineStepCardProps) {
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'pause' | 'remove' | null>(null);

  const startXRef = useRef<number>(0);
  const isDraggingRef = useRef(false);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    // Only handle primary pointer (touch or mouse left button)
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    startXRef.current = e.clientX;
    isDraggingRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDraggingRef.current) return;
    const deltaX = e.clientX - startXRef.current;
    if (deltaX < 0) {
      // Swiping left — reveal actions
      setSwipeOffset(Math.max(deltaX, -SWIPE_REVEAL_FULL));
    } else if (isRevealed) {
      // Swiping right while revealed — allow dismiss
      setSwipeOffset(Math.min(0, -SWIPE_REVEAL_FULL + deltaX));
    }
  }

  function handlePointerUp() {
    isDraggingRef.current = false;
    if (swipeOffset < -SWIPE_REVEAL_THRESHOLD) {
      setSwipeOffset(-SWIPE_REVEAL_FULL);
      setIsRevealed(true);
    } else {
      setSwipeOffset(0);
      setIsRevealed(false);
    }
  }

  function handleContextMenu(e: React.MouseEvent) {
    e.preventDefault();
    // Long-press / context-menu as accessibility alternative to swipe
    setSwipeOffset(-SWIPE_REVEAL_FULL);
    setIsRevealed(true);
  }

  function handleCardBodyClick() {
    if (isRevealed) {
      // Dismiss swipe reveal on tap
      setSwipeOffset(0);
      setIsRevealed(false);
      return;
    }
    setIsEditing((prev) => !prev);
  }

  function handleSave(values: EditStepInput) {
    onEdit?.(values);
    setIsEditing(false);
  }

  function handleDiscard() {
    setIsEditing(false);
  }

  function handleConfirm() {
    if (confirmAction === 'pause') {
      onPause?.(step.id);
    } else if (confirmAction === 'remove') {
      onRemove?.(step.id);
    }
    setConfirmAction(null);
    setSwipeOffset(0);
    setIsRevealed(false);
  }

  const isPaused = step.status === 'paused';

  const affiliate = resolveAffiliateUrl(
    step.affiliateUrl,
    step.affiliateExpiry,
    step.affiliateFallbackUrl
  );

  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Swipe-reveal action buttons — absolutely positioned behind the card */}
      <div
        className="absolute inset-y-0 right-0 flex items-stretch"
        style={{ width: SWIPE_REVEAL_FULL }}
        aria-hidden="true"
      >
        {isPaused ? (
          <Button
            variant="secondary"
            className="flex-1 rounded-none min-h-[44px] text-sm"
            onClick={() => {
              onResume?.(step.id);
              setSwipeOffset(0);
              setIsRevealed(false);
            }}
            disabled={isPausePending}
          >
            Resume
          </Button>
        ) : (
          <Button
            variant="secondary"
            className="flex-1 rounded-none min-h-[44px] text-sm"
            onClick={() => setConfirmAction('pause')}
            disabled={isPausePending}
          >
            Pause
          </Button>
        )}
        <Button
          variant="destructive"
          className="flex-1 rounded-none min-h-[44px] text-sm"
          onClick={() => setConfirmAction('remove')}
          disabled={isRemovePending}
        >
          Remove
        </Button>
      </div>

      {/* Card surface — slides left to reveal action buttons */}
      <div
        className={`relative bg-card border rounded-lg transition-transform duration-150 ${isPaused ? 'opacity-50' : ''}`}
        style={{ transform: `translateX(${swipeOffset}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onContextMenu={handleContextMenu}
      >
        {/* Card header — tappable to toggle edit */}
        <div
          className="flex items-start gap-3 p-4 cursor-pointer select-none"
          onClick={handleCardBodyClick}
          role="button"
          tabIndex={0}
          aria-expanded={isEditing}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCardBodyClick();
            }
          }}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
            {stepNumber}
          </span>
          <div className="space-y-1 min-w-0 flex-1">
            <p className="text-base font-semibold leading-tight">{step.productName}</p>
            {isPaused ? (
              <span className="text-xs text-muted-foreground">Paused</span>
            ) : (
              <p className="text-xs text-muted-foreground capitalize">{step.productCategory}</p>
            )}
            {affiliate.isAffiliate && (
              <a
                href={affiliate.url!}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-block"
              >
                <Badge variant="outline" className="text-xs text-muted-foreground border-border font-normal">
                  Affiliate link — we may earn a commission
                </Badge>
              </a>
            )}
            {step.instructions && !isEditing && (
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                {step.instructions}
              </p>
            )}
          </div>
        </div>

        {/* Inline edit expansion */}
        {isEditing && (
          <div className="px-4 pb-4 transition-all duration-200">
            <RoutineEditForm
              stepId={step.id}
              defaultValues={{
                productName: step.productName,
                productCategory: step.productCategory,
                instructions: step.instructions ?? '',
              }}
              onSave={handleSave}
              onDiscard={handleDiscard}
              isPending={isEditPending}
            />
          </div>
        )}
      </div>

      {/* Confirmation dialogs */}
      {confirmAction && (
        <RoutineConfirmDialog
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              setConfirmAction(null);
              setSwipeOffset(0);
              setIsRevealed(false);
            }
          }}
          action={confirmAction}
          stepName={step.productName}
          onConfirm={handleConfirm}
          isPending={confirmAction === 'pause' ? isPausePending : isRemovePending}
        />
      )}
    </div>
  );
}
