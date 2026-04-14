'use client';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error('Route error:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100svh-128px)] px-6 text-center gap-4">
      <p className="text-xl font-semibold">Something went wrong</p>
      <p className="text-base text-muted-foreground">We ran into an error. Please try again.</p>
      <Button variant="outline" className="h-[44px]" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
