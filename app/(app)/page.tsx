import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6 text-center gap-4">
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
