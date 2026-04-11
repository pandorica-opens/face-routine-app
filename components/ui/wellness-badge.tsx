import { ShieldCheck } from 'lucide-react';

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(' ');
}

interface WellnessBadgeProps {
  className?: string;
  /** 'compact' = pill badge for inline use; 'full' = card with full disclaimer copy */
  variant?: 'compact' | 'full';
}

export function WellnessBadge({ className, variant = 'compact' }: WellnessBadgeProps) {
  if (variant === 'full') {
    return (
      <div
        className={cn('rounded-lg p-4 flex items-start gap-3', className)}
        style={{
          backgroundColor: 'var(--wellness-badge-bg)',
          color: 'var(--wellness-badge-text)',
        }}
        role="note"
        aria-label="Wellness disclaimer"
      >
        <ShieldCheck size={20} className="mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold">Wellness tool — not medical advice</p>
          <p className="text-sm mt-1">
            Glowify is a wellness tool, not a medical service. Nothing here is medical advice
            or a diagnosis.
          </p>
        </div>
      </div>
    );
  }

  // compact variant: pill badge
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium',
        className
      )}
      style={{
        backgroundColor: 'var(--wellness-badge-bg)',
        color: 'var(--wellness-badge-text)',
      }}
      role="note"
      aria-label="Wellness disclaimer"
    >
      <ShieldCheck size={12} />
      Wellness tool — not medical advice
    </span>
  );
}
