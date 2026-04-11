'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { acknowledgeWellnessDisclaimer } from '@/lib/actions/consent';
import { analytics } from '@/lib/analytics';

export function WellnessDisclaimerForm() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleAcknowledge() {
    setIsPending(true);
    try {
      await acknowledgeWellnessDisclaimer();
      analytics.wellnessDisclaimerAcknowledged();
      router.push('/onboarding/ai-consent');
    } catch {
      toast.error('Something went wrong. Please try again.');
      setIsPending(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-8">
      <div className="w-full max-w-[390px] mx-auto space-y-6 text-center">
        <ShieldCheck size={48} className="mx-auto text-secondary" />

        <h1 className="text-2xl font-semibold mt-6">Before you continue</h1>

        <div className="space-y-3 text-left">
          <p className="text-base font-medium">
            Glowify is a wellness tool, not a medical service.
          </p>
          <p className="text-base text-muted-foreground">
            Nothing here is medical advice or a diagnosis. Glowify helps you track patterns in
            your skin — it does not diagnose or treat skin conditions.
          </p>
          <p className="text-base text-muted-foreground">
            Always consult a qualified healthcare professional for medical concerns.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={handleAcknowledge}
            disabled={isPending}
            className="w-full h-[44px] rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Saving…' : 'I understand — let\'s go'}
          </button>
          <p className="text-sm text-muted-foreground text-center">
            You can review our full wellness policy in Settings at any time.
          </p>
        </div>
      </div>
    </div>
  );
}
