'use client';
import { useState, useEffect } from 'react';

export interface OfflineStatus {
  isOffline: boolean;
  wasOffline: boolean; // true if went offline then came back (triggers sync in Phase 4)
}

export function useOfflineStatus(): OfflineStatus {
  const [isOffline, setIsOffline] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    // Initialize from browser state (SSR-safe: default to online)
    setIsOffline(!navigator.onLine);

    const handleOffline = () => {
      setIsOffline(true);
      setWasOffline(true);
    };

    const handleOnline = () => {
      setIsOffline(false);
      // Note: wasOffline remains true until manually reset
      // Phase 4 will use wasOffline to trigger sync queue flush
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return { isOffline, wasOffline };
}
