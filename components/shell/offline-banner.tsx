'use client';
import { WifiOff } from 'lucide-react';
import { useOfflineStatus } from '@/lib/hooks/use-offline-status';

export function OfflineBanner() {
  const { isOffline } = useOfflineStatus();

  if (!isOffline) return null;

  return (
    <div
      className="w-full flex items-center gap-2 px-4 py-2 text-sm font-medium"
      style={{
        backgroundColor: 'var(--offline-bg)',
        color: 'var(--offline-text)',
      }}
      role="status"
      aria-live="polite"
      aria-label="You are currently offline"
    >
      <WifiOff size={16} className="shrink-0" />
      <span>You&apos;re offline — showing cached content</span>
    </div>
  );
}
