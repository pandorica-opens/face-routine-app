'use client';

import { useEffect } from 'react';
import { InstallPrompt } from '@/components/pwa/install-prompt';

export function AppShellClient({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Request persistent storage once after login (D-15)
    if ('storage' in navigator && 'persist' in navigator.storage) {
      navigator.storage.persist();
    }
  }, []);

  return (
    <>
      {children}
      <InstallPrompt />
    </>
  );
}
