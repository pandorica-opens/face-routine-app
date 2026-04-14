import { TrendingUp } from 'lucide-react';

export default function ProgressPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6 text-center gap-4">
      <TrendingUp size={64} className="text-muted-foreground" />
      <h1 className="text-xl font-semibold">Your progress chart will appear here</h1>
      <p className="text-base text-muted-foreground max-w-[280px]">
        Log your skin for 2 weeks to see your first trend.
      </p>
      <p className="text-sm text-muted-foreground">
        Start in the Log tab once your routine is ready.
      </p>
    </div>
  );
}
