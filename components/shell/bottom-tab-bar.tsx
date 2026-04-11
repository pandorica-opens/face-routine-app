'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, PenLine, TrendingUp, CircleUser } from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/log', label: 'Log', icon: PenLine },
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/account', label: 'Account', icon: CircleUser },
] as const;

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[--border] shadow-md"
      style={{
        backgroundColor: 'var(--card)',
        height: 'calc(64px + env(safe-area-inset-bottom))',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <div className="flex h-16 items-stretch">
        {tabs.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === '/' ? pathname === '/' : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-1 flex-col items-center justify-center gap-[4px] active:scale-95 transition-transform duration-100',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
            >
              {/* Active indicator dot */}
              <span
                className={cn(
                  'w-1 h-1 rounded-full mb-[2px]',
                  isActive ? 'bg-primary' : 'bg-transparent'
                )}
                aria-hidden="true"
              />
              <Icon size={24} strokeWidth={isActive ? 2 : 1.5} />
              <span className="text-[12px] leading-tight font-normal">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
