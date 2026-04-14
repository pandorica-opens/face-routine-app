'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { grantAIConsent } from '@/lib/actions/consent';
import { analytics } from '@/lib/analytics';

export function AIConsentForm() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleGrant() {
    setIsPending(true);
    try {
      await grantAIConsent();
      analytics.aiConsentGranted();
      router.push('/');
    } catch {
      toast.error('Something went wrong. Please try again.');
      setIsPending(false);
    }
  }

  function handleSkip() {
    analytics.aiConsentSkipped();
    router.push('/');
  }

  return (
    <div className="min-h-screen flex items-start justify-center px-8 overflow-y-auto">
      <div className="w-full max-w-[390px] mx-auto pt-16 pb-8 space-y-6">
        <Sparkles size={48} className="mx-auto text-muted-foreground" />

        <h1 className="text-2xl font-semibold text-center">
          AI personalization — optional
        </h1>

        <div className="space-y-4 text-base text-muted-foreground">
          <div className="space-y-1">
            <p className="font-medium text-foreground">What it does:</p>
            <p>
              After 4+ weeks of logged data, Glowify can analyze your symptom patterns and
              suggest routine updates — based on your own data, not population averages.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-medium text-foreground">What it does not do:</p>
            <p>
              It does not diagnose skin conditions. It does not share your data with other
              users. It does not run until you have enough logged data.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-medium text-foreground">You stay in control:</p>
            <p>You can turn this on or off at any time from your account settings.</p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={handleGrant}
            disabled={isPending}
            className="w-full h-[44px] rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            Turn on AI personalization
          </button>
          <button
            type="button"
            onClick={handleSkip}
            disabled={isPending}
            className="w-full h-[44px] rounded-md text-muted-foreground text-sm font-medium hover:bg-accent transition-colors"
          >
            Skip for now
          </button>
          <p className="text-sm text-muted-foreground text-center">
            You can change this later in Settings → Privacy.
          </p>
        </div>
      </div>
    </div>
  );
}
