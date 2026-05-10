'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  PieChart as PieIcon,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Empty, Skeleton } from '@/components/ui';
import { useWallet } from '@/hooks/useWallet';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

type Position = {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  status: 'OPEN' | 'CLOSED' | 'CANCELLED';
  lots: number;
  marginUsed: number;
  unrealizedPnl: number;
  realizedPnl: number | null;
};

type Trade = {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  realizedPnl: number;
  closedAt: string;
};

export default function PortfolioPage() {
  const wallet = useWallet();

  const openQ = useQuery<Position[]>({
    queryKey: ['portfolio', 'open-positions'],
    queryFn: async () => {
      const { data } = await api.get<{ data: Position[] }>('/positions', {
        params: { status: 'OPEN', limit: 200 },
      });
      return data.data;
    },
    refetchInterval: 5_000,
  });

  const tradesQ = useQuery<{ data: Trade[]; total: number }>({
    queryKey: ['portfolio', 'trades'],
    queryFn: async () => (await api.get('/history/trades', { params: { limit: 200 } })).data,
  });

  const stats = useMemo(() => {
    const trades = tradesQ.data?.data ?? [];
    if (trades.length === 0) {
      return {
        totalTrades: 0,
        wins: 0,
        losses: 0,
        winRate: 0,
        netRealized: 0,
        bestTrade: 0,
        worstTrade: 0,
      };
    }
    let wins = 0;
    let losses = 0;
    let net = 0;
    let best = -Infinity;
    let worst = Infinity;
    for (const t of trades) {
      net += t.realizedPnl;
      if (t.realizedPnl > 0) wins++;
      else if (t.realizedPnl < 0) losses++;
      if (t.realizedPnl > best) best = t.realizedPnl;
      if (t.realizedPnl < worst) worst = t.realizedPnl;
    }
    return {
      totalTrades: trades.length,
      wins,
      losses,
      winRate: trades.length > 0 ? (wins / trades.length) * 100 : 0,
      netRealized: net,
      bestTrade: best === -Infinity ? 0 : best,
      worstTrade: worst === Infinity ? 0 : worst,
    };
  }, [tradesQ.data]);

  const exposure = useMemo(() => {
    const open = openQ.data ?? [];
    if (open.length === 0) return [] as { symbol: string; margin: number; pnl: number; pct: number }[];
    const bySymbol = new Map<string, { margin: number; pnl: number }>();
    let totalMargin = 0;
    for (const p of open) {
      totalMargin += p.marginUsed;
      const cur = bySymbol.get(p.symbol) ?? { margin: 0, pnl: 0 };
      cur.margin += p.marginUsed;
      cur.pnl += p.unrealizedPnl;
      bySymbol.set(p.symbol, cur);
    }
    return Array.from(bySymbol.entries())
      .map(([symbol, v]) => ({
        symbol,
        margin: v.margin,
        pnl: v.pnl,
        pct: totalMargin > 0 ? (v.margin / totalMargin) * 100 : 0,
      }))
      .sort((a, b) => b.margin - a.margin);
  }, [openQ.data]);

  const realizedBySymbol = useMemo(() => {
    const trades = tradesQ.data?.data ?? [];
    const m = new Map<string, { pnl: number; n: number }>();
    for (const t of trades) {
      const cur = m.get(t.symbol) ?? { pnl: 0, n: 0 };
      cur.pnl += t.realizedPnl;
      cur.n += 1;
      m.set(t.symbol, cur);
    }
    return Array.from(m.entries())
      .map(([symbol, v]) => ({ symbol, ...v }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [tradesQ.data]);

  const equityCurve = useMemo(() => {
    const trades = tradesQ.data?.data ?? [];
    if (trades.length === 0) return [] as number[];
    const sorted = [...trades].sort(
      (a, b) => new Date(a.closedAt).getTime() - new Date(b.closedAt).getTime(),
    );
    let running = 0;
    return sorted.map((t) => (running += t.realizedPnl));
  }, [tradesQ.data]);

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link href="/more" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Portfolio</h1>
        <p className="text-xs text-text-muted">Your trading performance at a glance.</p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-brand-gradient p-6 text-white shadow-card"
      >
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-wider opacity-80">Equity (incl. floating)</p>
          <Wallet className="h-5 w-5 opacity-80" />
        </div>
        {wallet.isLoading ? (
          <Skeleton className="mt-2 h-9 w-44 bg-white/15" />
        ) : (
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums">
            {wallet.data ? wallet.data.equity.toFixed(2) : '—'}
          </p>
        )}
        <div className="mt-5 grid grid-cols-3 gap-3 text-[11px]">
          <Stat label="Realized P&L" value={stats.netRealized.toFixed(2)} tone={stats.netRealized >= 0 ? 'up' : 'down'} />
          <Stat label="Floating" value={(wallet.data?.unrealizedPnl ?? 0).toFixed(2)} tone={(wallet.data?.unrealizedPnl ?? 0) >= 0 ? 'up' : 'down'} />
          <Stat label="Margin used" value={(wallet.data?.marginUsed ?? 0).toFixed(2)} />
        </div>
      </motion.div>

      <div className="grid grid-cols-2 gap-3">
        <KpiCard icon={Target} label="Win rate" value={`${stats.winRate.toFixed(1)}%`} sub={`${stats.wins}W · ${stats.losses}L`} />
        <KpiCard icon={TrendingUp} label="Total trades" value={stats.totalTrades.toString()} sub={`${(openQ.data ?? []).length} open`} />
        <KpiCard icon={ArrowUpRight} label="Best trade" value={stats.bestTrade.toFixed(2)} tone="up" />
        <KpiCard icon={ArrowDownRight} label="Worst trade" value={stats.worstTrade.toFixed(2)} tone="down" />
      </div>

      {equityCurve.length > 1 && (
        <div className="rounded-3xl border border-border bg-bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold">Cumulative realized P&L</h2>
          <EquityChart values={equityCurve} />
          <p className="mt-2 text-[11px] text-text-muted">
            Running total of every closed trade in chronological order.
          </p>
        </div>
      )}

      <div className="rounded-3xl border border-border bg-bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Open exposure</h2>
          <PieIcon className="h-4 w-4 text-text-muted" />
        </div>
        {openQ.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : exposure.length === 0 ? (
          <Empty title="No open positions" description="Open a trade to see your exposure here." />
        ) : (
          <ul className="space-y-2">
            {exposure.map((e) => (
              <li key={e.symbol} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{e.symbol}</span>
                  <span className="font-mono tabular-nums text-text-muted">
                    {e.margin.toFixed(2)} ·{' '}
                    <span className={e.pnl >= 0 ? 'text-bull' : 'text-bear'}>
                      {e.pnl >= 0 ? '+' : ''}{e.pnl.toFixed(2)}
                    </span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-bg-elevated">
                  <div
                    className={cn('h-full rounded-full', e.pnl >= 0 ? 'bg-bull' : 'bg-bear')}
                    style={{ width: `${e.pct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-bg-surface p-5">
        <h2 className="mb-3 text-sm font-semibold">Realized P&L by symbol</h2>
        {tradesQ.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : realizedBySymbol.length === 0 ? (
          <Empty title="No closed trades yet" description="Close a position to start building history." />
        ) : (
          <ul className="divide-y divide-border">
            {realizedBySymbol.slice(0, 10).map((r) => (
              <li key={r.symbol} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{r.symbol}</span>
                  <span className="text-[11px] text-text-muted">{r.n} trades</span>
                </div>
                <span className={cn('font-mono tabular-nums', r.pnl >= 0 ? 'text-bull' : 'text-bear')}>
                  {r.pnl >= 0 ? '+' : ''}{r.pnl.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) {
  return (
    <div>
      <p className="opacity-75">{label}</p>
      <p
        className={cn(
          'mt-0.5 font-mono font-semibold tabular-nums',
          tone === 'up' ? 'text-emerald-200' : tone === 'down' ? 'text-rose-200' : '',
        )}
      >
        {value}
      </p>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: typeof Target;
  label: string;
  value: string;
  sub?: string;
  tone?: 'up' | 'down';
}) {
  return (
    <div className="rounded-2xl border border-border bg-bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wide text-text-muted">{label}</span>
        <Icon className={cn('h-4 w-4', tone === 'up' ? 'text-bull' : tone === 'down' ? 'text-bear' : 'text-text-muted')} />
      </div>
      <p
        className={cn(
          'mt-2 font-mono text-xl font-bold tabular-nums',
          tone === 'up' ? 'text-bull' : tone === 'down' ? 'text-bear' : '',
        )}
      >
        {value}
      </p>
      {sub && <p className="mt-0.5 text-[11px] text-text-muted">{sub}</p>}
    </div>
  );
}

function EquityChart({ values }: { values: number[] }) {
  if (values.length === 0) return null;
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const w = 320;
  const h = 80;
  const step = w / (values.length - 1 || 1);
  const points = values
    .map((v, i) => `${(i * step).toFixed(2)},${(h - ((v - min) / range) * h).toFixed(2)}`)
    .join(' ');
  const last = values[values.length - 1];
  const positive = last >= 0;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-20 w-full">
      <defs>
        <linearGradient id="equityFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={positive ? '#10b981' : '#ef4444'} stopOpacity="0.35" />
          <stop offset="100%" stopColor={positive ? '#10b981' : '#ef4444'} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline
        fill="url(#equityFill)"
        stroke="none"
        points={`0,${h} ${points} ${w},${h}`}
      />
      <polyline
        fill="none"
        stroke={positive ? '#10b981' : '#ef4444'}
        strokeWidth="2"
        points={points}
      />
    </svg>
  );
}
