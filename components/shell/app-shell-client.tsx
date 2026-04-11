'use client';

import { useEffect } from 'react';

export function AppShellClient() {
  useEffect(() => {
    // Request persistent storage once after login (D-15)
    if ('storage' in navigator && 'persist' in navigator.storage) {
      navigator.storage.persist();
    }
  }, []);

  return null;
}
