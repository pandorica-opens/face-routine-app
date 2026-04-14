import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { auth } from '@/lib/auth';
import { SignOutButton } from '@/components/account/sign-out-button';

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect('/auth/sign-in');
  }

  const { user } = session;
  const memberSince = new Date(user.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <main className="px-4 py-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Account</h1>
        <p className="text-sm text-muted-foreground">{user.email}</p>
        <p className="text-sm text-muted-foreground">Member since {memberSince}</p>
      </div>

      <nav className="space-y-1" aria-label="Account settings">
        <Link
          href="/account/privacy"
          className="flex items-center justify-between h-12 px-4 rounded-lg border border-border hover:bg-accent transition-colors text-sm"
        >
          Privacy
          <span className="text-muted-foreground" aria-hidden="true">›</span>
        </Link>

        <div className="flex items-center justify-between h-12 px-4 rounded-lg border border-border text-sm text-muted-foreground">
          Notifications
          <span className="text-xs">Coming soon</span>
        </div>

        <Link
          href="/account/help"
          className="flex items-center justify-between h-12 px-4 rounded-lg border border-border hover:bg-accent transition-colors text-sm"
        >
          Help
          <span className="text-muted-foreground" aria-hidden="true">›</span>
        </Link>

        <Link
          href="/onboarding/ai-consent"
          className="flex items-center justify-between h-12 px-4 rounded-lg border border-border hover:bg-accent transition-colors text-sm"
        >
          AI Personalization
          <span className="text-xs text-muted-foreground">Manage</span>
        </Link>
      </nav>

      <SignOutButton />
    </main>
  );
}
