'use client';

import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!installEvent || dismissed) return null;

  const handleInstall = async () => {
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === 'accepted') {
      // Analytics stub — PostHog wired in Plan 01-07
      if (typeof window !== 'undefined' && (window as unknown as Record<string, unknown>).__posthog_capture) {
        ((window as unknown as Record<string, unknown>).__posthog_capture as (e: string) => void)('pwa_installed');
      }
    }
    setInstallEvent(null);
  };

  return (
    <div
      className="fixed bottom-[80px] left-4 right-4 z-50 rounded-lg p-4 shadow-md border border-border flex items-center gap-3 bg-card"
      role="banner"
      aria-label="Install Glowify"
    >
      <Download size={20} className="text-primary shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">Install Glowify</p>
        <p className="text-xs text-muted-foreground">
          Add to your home screen for the best experience
        </p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="shrink-0 h-[36px] px-3 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
      >
        Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 p-1 rounded-md text-muted-foreground hover:text-foreground"
        aria-label="Dismiss install prompt"
      >
        <X size={16} />
      </button>
    </div>
  );
}
