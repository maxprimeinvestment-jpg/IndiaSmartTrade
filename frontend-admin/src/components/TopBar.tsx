'use client';

import { Bell, Search } from 'lucide-react';
import { usePathname } from 'next/navigation';

const titles: Record<string, string> = {
  '/': 'Dashboard',
  '/users': 'Users',
  '/deposits': 'Deposits',
  '/withdrawals': 'Withdrawals',
  '/trades': 'Trades',
  '/bank-accounts': 'Bank Accounts',
  '/tickets': 'Tickets',
  '/audit-logs': 'Audit Logs',
};

export function TopBar() {
  const pathname = usePathname();
  const title = titles[pathname] ?? 'Admin';
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-border bg-bg/80 px-6 backdrop-blur-md">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-text-muted">Operations</p>
        <h2 className="text-base font-semibold leading-none">{title}</h2>
      </div>
      <div className="hidden flex-1 max-w-md md:block">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
          <input
            placeholder="Search users, deposits, trades…"
            className="h-10 w-full rounded-xl border border-border bg-bg-surface pl-10 pr-3 text-sm placeholder:text-text-muted/60 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>
      </div>
      <div className="flex flex-1 items-center justify-end gap-2 md:flex-none">
        <button
          className="grid h-9 w-9 place-items-center rounded-full border border-border bg-bg-surface text-text-muted hover:text-text"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
