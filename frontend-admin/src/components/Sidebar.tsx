'use client';

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  ClipboardList,
  CandlestickChart,
  LayoutDashboard,
  LifeBuoy,
  LineChart,
  LogOut,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Spinner } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import { useAdminAuthStore } from '@/store/auth';
import { useDashboardStats } from '@/hooks/useDashboardStats';
import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import type { Route } from 'next';

type StatsKey = 'pendingDeposits' | 'pendingWithdrawals' | 'openPositions';

type Section = {
  href: Route;
  label: string;
  icon: ComponentType<LucideProps>;
  badgeKey?: StatsKey;
};

const sections: Section[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/users', label: 'Users', icon: Users },
  { href: '/deposits', label: 'Deposits', icon: ArrowDownToLine, badgeKey: 'pendingDeposits' },
  { href: '/withdrawals', label: 'Withdrawals', icon: ArrowUpFromLine, badgeKey: 'pendingWithdrawals' },
  { href: '/trades', label: 'Trades', icon: LineChart, badgeKey: 'openPositions' },
  { href: '/bank-accounts', label: 'Bank Accounts', icon: Banknote },
  { href: '/symbols' as Route, label: 'Symbols', icon: CandlestickChart },
  { href: '/tickets', label: 'Tickets', icon: LifeBuoy },
  { href: '/audit-logs', label: 'Audit Logs', icon: ClipboardList },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAdminAuthStore((s) => s.user);
  const refreshToken = useAdminAuthStore((s) => s.refreshToken);
  const clearAuth = useAdminAuthStore((s) => s.clearAuth);
  const stats = useDashboardStats();

  async function logout() {
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
      /* ignore */
    } finally {
      clearAuth();
      router.replace('/login');
    }
  }

  const initials =
    user?.fullName
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') ?? '·';

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-bg-surface md:flex">
      <div className="flex h-16 items-center gap-3 border-b border-border px-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient text-base font-bold text-white">
          IS
        </span>
        <div>
          <p className="text-sm font-semibold leading-none">IndiaSmartTrade</p>
          <p className="mt-1 text-[10px] uppercase tracking-wider text-text-muted">Admin</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {sections.map((section) => {
            const Icon = section.icon;
            const active =
              section.href === '/'
                ? pathname === '/'
                : pathname === section.href || pathname.startsWith(`${section.href}/`);
            const badge = section.badgeKey ? stats.data?.[section.badgeKey] : undefined;
            return (
              <li key={section.href}>
                <Link
                  href={section.href}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    active
                      ? 'bg-brand/15 text-brand'
                      : 'text-text-muted hover:bg-bg-elevated hover:text-text',
                  )}
                >
                  <Icon
                    className={cn('h-4 w-4 shrink-0', active ? 'text-brand' : 'text-text-subtle group-hover:text-text-muted')}
                  />
                  <span className="flex-1">{section.label}</span>
                  {badge != null && badge > 0 && (
                    <span
                      className={cn(
                        'min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold',
                        active ? 'bg-brand text-white' : 'bg-bg-elevated text-warn',
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-xl bg-bg-elevated px-3 py-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient text-xs font-bold text-white">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">{user?.fullName ?? '—'}</p>
            <p className="truncate text-[10px] text-text-muted">{user?.email}</p>
          </div>
          <button
            onClick={logout}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-bg-surface hover:text-bear"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        {stats.isFetching && (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[10px] text-text-subtle">
            <Spinner size={8} />
            syncing
          </p>
        )}
      </div>
    </aside>
  );
}
