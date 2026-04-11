import { WellnessBadge } from '@/components/ui/wellness-badge';

export default function WellnessBadgeTestPage() {
  return (
    <div className="p-8 space-y-8 max-w-md">
      <h1 className="text-xl font-semibold">WellnessBadge — visual smoke test</h1>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
          Compact (default)
        </h2>
        <WellnessBadge />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
          Full
        </h2>
        <WellnessBadge variant="full" />
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
          Compact with custom className
        </h2>
        <WellnessBadge className="opacity-75" />
      </section>
    </div>
  );
}
