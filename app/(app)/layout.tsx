import { AppShellClient } from '@/components/shell/app-shell-client';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShellClient>
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 pb-[80px]">{children}</main>
        {/* Bottom tab bar inserted by Plan 01-06 */}
      </div>
    </AppShellClient>
  );
}
