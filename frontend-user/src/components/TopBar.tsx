'use client';

import { Bell, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';
import { useAuthStore } from '@/store/auth';

export function TopBar() {
  const user = useAuthStore((s) => s.user);
  const wallet = useWallet();

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <Link href="/quotes" className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-gradient text-sm font-bold text-white">
            IS
          </span>
          <span className="font-semibold tracking-tight">IndiaSmartTrade</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/more/fund-wallet"
            className="flex items-center gap-2 rounded-full border border-border bg-bg-surface px-3 py-1.5 text-xs"
          >
            <Wallet className="h-3.5 w-3.5 text-brand" />
            <span className="font-mono tabular-nums">
              {wallet.data ? wallet.data.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}
            </span>
          </Link>
          <button
            className="grid h-9 w-9 place-items-center rounded-full border border-border bg-bg-surface text-text-muted hover:text-text"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
