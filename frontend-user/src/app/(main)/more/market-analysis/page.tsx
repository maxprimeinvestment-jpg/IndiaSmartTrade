'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Flame } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { Empty, Skeleton } from '@/components/ui';
import { useLiveQuotes } from '@/hooks/useLiveQuotes';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { MarketCategory } from '@shared/market';

type Symbol = {
  code: string;
  displayName: string;
  category: MarketCategory;
  digits: number;
};

type Quote = {
  symbol: string;
  bid: number;
  ask: number;
  last: number;
  changePct24h: number;
  timestamp: number;
};

const CATEGORY_LABELS: Record<MarketCategory, string> = {
  CURRENCY: 'Forex',
  INDICES: 'Indices',
  COMMODITY: 'Commodity',
  CRYPTO: 'Crypto',
  INDIAN_INDEX: 'India Indices',
  INDIAN_EQUITY: 'India Stocks',
};

export default function MarketAnalysisPage() {
  const symbolsQ = useQuery<Symbol[]>({
    queryKey: ['market', 'symbols'],
    queryFn: async () => (await api.get<Symbol[]>('/market/symbols')).data,
    staleTime: 60_000,
  });

  const quotesQ = useQuery<Quote[]>({
    queryKey: ['market', 'quotes'],
    queryFn: async () => (await api.get<Quote[]>('/market/quotes')).data,
    refetchInterval: 5_000,
  });

  const liveMap = useLiveQuotes();

  const merged = useMemo(() => {
    const symbols = symbolsQ.data ?? [];
    const fallback = quotesQ.data ?? [];
    return symbols
      .map((s) => {
        const live = liveMap.get(s.code);
        const rest = fallback.find((q) => q.symbol === s.code);
        const q = live ?? rest;
        if (!q) return null;
        return {
          symbol: s.code,
          name: s.displayName,
          category: s.category,
          digits: s.digits,
          bid: q.bid,
          ask: q.ask,
          last: q.last,
          changePct24h: q.changePct24h,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [symbolsQ.data, quotesQ.data, liveMap]);

  const gainers = useMemo(
    () => [...merged].sort((a, b) => b.changePct24h - a.changePct24h).slice(0, 3),
    [merged],
  );
  const losers = useMemo(
    () => [...merged].sort((a, b) => a.changePct24h - b.changePct24h).slice(0, 3),
    [merged],
  );

  const byCategory = useMemo(() => {
    const groups = new Map<MarketCategory, typeof merged>();
    for (const m of merged) {
      const arr = groups.get(m.category) ?? [];
      arr.push(m);
      groups.set(m.category, arr);
    }
    return groups;
  }, [merged]);

  const isLoading = symbolsQ.isLoading || quotesQ.isLoading;

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link href="/more" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Market analysis</h1>
        <p className="text-xs text-text-muted">
          Live snapshot across {merged.length || '…'} instruments. Updates in real time.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MoverCard title="Top gainers" tone="up" items={gainers} loading={isLoading} />
        <MoverCard title="Top losers" tone="down" items={losers} loading={isLoading} />
      </div>

      <div className="rounded-3xl border border-border bg-bg-surface p-5">
        <div className="mb-3 flex items-center gap-2">
          <Flame className="h-4 w-4 text-warn" />
          <h2 className="text-sm font-semibold">Most volatile (24h range)</h2>
        </div>
        {isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : merged.length === 0 ? (
          <Empty title="No quotes available" description="Try again in a moment." />
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[...merged]
              .sort((a, b) => Math.abs(b.changePct24h) - Math.abs(a.changePct24h))
              .slice(0, 6)
              .map((m) => (
                <li
                  key={m.symbol}
                  className="rounded-2xl border border-border bg-bg-elevated px-3 py-2.5 text-xs"
                >
                  <p className="truncate font-semibold">{m.symbol}</p>
                  <p className="mt-1 font-mono tabular-nums">{m.last.toFixed(m.digits)}</p>
                  <p
                    className={cn(
                      'mt-0.5 font-mono tabular-nums text-[10px]',
                      m.changePct24h >= 0 ? 'text-bull' : 'text-bear',
                    )}
                  >
                    {m.changePct24h >= 0 ? '+' : ''}
                    {m.changePct24h.toFixed(2)}%
                  </p>
                </li>
              ))}
          </ul>
        )}
      </div>

      {(['CURRENCY', 'INDICES', 'COMMODITY', 'CRYPTO', 'INDIAN_INDEX', 'INDIAN_EQUITY'] as MarketCategory[]).map((cat) => {
        const items = byCategory.get(cat);
        if (!items?.length) return null;
        return (
          <div key={cat} className="rounded-3xl border border-border bg-bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold">{CATEGORY_LABELS[cat]}</h2>
            <ul className="divide-y divide-border">
              {items.map((m, i) => (
                <motion.li
                  key={m.symbol}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.02 * i }}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="text-sm font-semibold">{m.symbol}</p>
                    <p className="text-[11px] text-text-muted">{m.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold tabular-nums">
                      {m.last.toFixed(m.digits)}
                    </p>
                    <p
                      className={cn(
                        'font-mono text-[11px] tabular-nums',
                        m.changePct24h >= 0 ? 'text-bull' : 'text-bear',
                      )}
                    >
                      {m.changePct24h >= 0 ? '+' : ''}
                      {m.changePct24h.toFixed(2)}%
                    </p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

function MoverCard({
  title,
  tone,
  items,
  loading,
}: {
  title: string;
  tone: 'up' | 'down';
  items: { symbol: string; last: number; digits: number; changePct24h: number }[];
  loading: boolean;
}) {
  const Icon = tone === 'up' ? ArrowUpRight : ArrowDownRight;
  const color = tone === 'up' ? 'text-bull' : 'text-bear';
  return (
    <div className="rounded-3xl border border-border bg-bg-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        <Icon className={cn('h-4 w-4', color)} />
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-text-muted">No data.</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((m) => (
            <li key={m.symbol} className="flex items-center justify-between text-xs">
              <span className="font-semibold">{m.symbol}</span>
              <span className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-text-muted">
                  {m.last.toFixed(m.digits)}
                </span>
                <span className={cn('font-mono tabular-nums font-semibold', color)}>
                  {m.changePct24h >= 0 ? '+' : ''}
                  {m.changePct24h.toFixed(2)}%
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
