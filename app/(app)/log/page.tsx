import { PenLine } from 'lucide-react';

export default function LogPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6 text-center gap-4">
      <PenLine size={64} className="text-muted-foreground" />
      <h1 className="text-xl font-semibold">Track your skin daily</h1>
      <p className="text-base text-muted-foreground max-w-[280px]">
        Once your routine is set up, you can log how your skin feels each day.
      </p>
      <p className="text-sm text-muted-foreground">
        Set up your routine first →{' '}
        <a href="/" className="text-primary underline-offset-4 hover:underline">Home</a>
      </p>
    </div>
  );
}
