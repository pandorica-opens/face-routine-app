'use client';
import posthog from 'posthog-js';
import { PostHogProvider } from 'posthog-js/react';
import { useEffect } from 'react';
import { initPostHog, identifyUser } from '@/lib/posthog';
import { useSession } from '@/lib/auth-client';

export function Providers({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();

  useEffect(() => {
    initPostHog();
  }, []);

  useEffect(() => {
    if (session?.user?.id) {
      identifyUser(session.user.id);
    }
  }, [session?.user?.id]);

  return (
    <PostHogProvider client={posthog}>
      {children}
    </PostHogProvider>
  );
}
