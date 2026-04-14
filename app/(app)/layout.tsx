import { BottomTabBar } from '@/components/shell/bottom-tab-bar';
import { OfflineBanner } from '@/components/shell/offline-banner';
import { InstallPrompt } from '@/components/pwa/install-prompt';
import { AppShellClient } from '@/components/shell/app-shell-client';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-svh">
      <OfflineBanner />
      <main
        className="flex-1 overflow-y-auto"
        style={{ paddingBottom: 'calc(64px + env(safe-area-inset-bottom))' }}
      >
        {children}
      </main>
      <BottomTabBar />
      <InstallPrompt />
      <AppShellClient />
    </div>
  );
}
