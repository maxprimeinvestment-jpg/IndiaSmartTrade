'use client';

import { motion } from 'framer-motion';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  ChevronRight,
  HeadphonesIcon,
  LineChart,
  PieChart,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import type { Route } from 'next';
import { Skeleton } from '@/components/ui';
import { useWallet } from '@/hooks/useWallet';

const sections = [
  { href: '/more/fund-wallet', label: 'Fund Wallet', desc: 'Deposit via bank or UPI', icon: ArrowDownToLine, tone: 'bull' as const },
  { href: '/more/withdraw-fund', label: 'Withdraw Fund', desc: 'Cash out to your bank', icon: ArrowUpFromLine, tone: 'bear' as const },
  { href: '/more/leverage-fund', label: 'Leverage Fund', desc: 'How leverage works · calculator', icon: Sparkles },
  { href: '/more/bank-account', label: 'Bank Accounts', desc: 'Receiving banks for deposits', icon: Banknote },
  { href: '/more/portfolio', label: 'Portfolio', desc: 'Stats & analytics', icon: PieChart },
  { href: '/more/market-analysis', label: 'Market Analysis', desc: 'Movers & insights', icon: LineChart },
  { href: '/more/tickets', label: 'Tickets', desc: 'Talk to support', icon: HeadphonesIcon },
  { href: '/more/settings', label: 'Settings', desc: 'Profile & security', icon: Settings },
];

export default function MorePage() {
  const wallet = useWallet();

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">More</h1>
        <p className="text-xs text-text-muted">Wallet, support & account.</p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-3xl border border-border bg-brand-gradient p-6 text-white shadow-card"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider opacity-80">Available balance</p>
            {wallet.isLoading ? (
              <Skeleton className="mt-2 h-9 w-40 bg-white/15" />
            ) : (
              <p className="mt-1 font-mono text-4xl font-bold tabular-nums">
                {wallet.data
                  ? wallet.data.balance.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '—'}
              </p>
            )}
          </div>
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 backdrop-blur">
            <Wallet className="h-6 w-6" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3 text-[11px]">
          <div>
            <p className="opacity-75">Equity</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums">
              {wallet.data ? wallet.data.equity.toFixed(2) : '—'}
            </p>
          </div>
          <div>
            <p className="opacity-75">Used</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums">
              {wallet.data ? wallet.data.marginUsed.toFixed(2) : '—'}
            </p>
          </div>
          <div>
            <p className="opacity-75">Free</p>
            <p className="mt-0.5 font-mono font-semibold tabular-nums">
              {wallet.data ? wallet.data.freeMargin.toFixed(2) : '—'}
            </p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link
            href="/more/fund-wallet"
            className="rounded-xl bg-white/15 py-2.5 text-center text-xs font-semibold backdrop-blur transition-colors hover:bg-white/20"
          >
            <span className="inline-flex items-center gap-1.5">
              <ArrowDownToLine className="h-3.5 w-3.5" />
              Deposit
            </span>
          </Link>
          <Link
            href="/more/withdraw-fund"
            className="rounded-xl bg-white/15 py-2.5 text-center text-xs font-semibold backdrop-blur transition-colors hover:bg-white/20"
          >
            <span className="inline-flex items-center gap-1.5">
              <ArrowUpFromLine className="h-3.5 w-3.5" />
              Withdraw
            </span>
          </Link>
        </div>
      </motion.div>

      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {sections.map((s, i) => {
          const Icon = s.icon;
          return (
            <motion.li
              key={s.href}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i }}
            >
              <Link
                href={s.href as Route}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-bg-surface px-4 py-3.5 transition-colors hover:border-brand/30 hover:bg-bg-elevated"
              >
                <span
                  className={
                    s.tone === 'bull'
                      ? 'grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bull/15 text-bull'
                      : s.tone === 'bear'
                        ? 'grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bear/15 text-bear'
                        : 'grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg-elevated text-text-muted'
                  }
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{s.label}</p>
                  <p className="truncate text-[11px] text-text-muted">{s.desc}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-text-muted" />
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
