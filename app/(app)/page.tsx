'use client';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRoutineOffline } from '@/lib/hooks/use-routine-offline';

export default function HomePage() {
  // Phase 1: userId is empty — hook returns null routine (no quiz data yet).
  // Phase 2 wires the real userId from session once auth is complete.
  const { source } = useRoutineOffline('');

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6 text-center gap-4">
      {source === 'cache' && (
        <div
          className="text-xs px-3 py-1.5 rounded-[6px] mb-3"
          style={{ backgroundColor: 'var(--offline-bg)', color: 'var(--offline-text)' }}
        >
          Showing cached routine — reconnect to update
        </div>
      )}
      <Sparkles size={64} className="text-muted-foreground" />
      <h1 className="text-xl font-semibold">Your routine lives here</h1>
      <p className="text-base text-muted-foreground max-w-[280px]">
        Complete a quick skin quiz to get your personalized AM and PM routine.
      </p>
      {/* Quiz route created in Phase 2 — placeholder for now */}
      <Button variant="default" className="h-[44px] px-6" disabled>
        Start skin quiz
      </Button>
    </div>
  );
}
