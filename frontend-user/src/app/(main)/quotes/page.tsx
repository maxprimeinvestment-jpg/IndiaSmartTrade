'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Bitcoin, Building2, Coins, Globe2, IndianRupee, LineChart, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card, Skeleton } from '@/components/ui';
import { QuoteRow } from '@/components/QuoteRow';
import { TradeModal } from '@/components/TradeModal';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import { useLiveQuotes } from '@/hooks/useLiveQuotes';
import type { CurrencyCode, MarketCategory, MarketHours, MarketRegion } from '@shared/market';

type SymbolDef = {
  code: string;
  displayName: string;
  category: MarketCategory;
  digits: number;
  region?: MarketRegion;
  currency?: CurrencyCode;
  lotSize?: number;
  hours?: MarketHours | null;
};

type Filter = MarketCategory | undefined;

const CATEGORIES: { value: Filter; label: string; icon: typeof Globe2 }[] = [
  { value: undefined, label: 'All', icon: LineChart },
  { value: 'CURRENCY', label: 'Forex', icon: Globe2 },
  { value: 'INDICES', label: 'Indices', icon: LineChart },
  { value: 'COMMODITY', label: 'Commodity', icon: Coins },
  { value: 'CRYPTO', label: 'Crypto', icon: Bitcoin },
  { value: 'INDIAN_INDEX', label: 'India Index', icon: IndianRupee },
  { value: 'INDIAN_EQUITY', label: 'India Stocks', icon: Building2 },
];

export default function QuotesPage() {
  const [filter, setFilter] = useState<Filter>(undefined);
  const [search, setSearch] = useState('');
  const [tradeSymbol, setTradeSymbol] = useState<string | null>(null);
  const liveQuotes = useLiveQuotes();

  const symbolsQ = useQuery<SymbolDef[]>({
    queryKey: ['symbols'],
    queryFn: async () => {
      const { data } = await api.get<SymbolDef[]>('/market/symbols');
      return data;
    },
  });

  const symbols = useMemo(() => {
    let list = symbolsQ.data ?? [];
    if (filter) list = list.filter((s) => s.category === filter);
    if (search) {
      const q = search.toUpperCase();
      list = list.filter((s) => s.code.includes(q) || s.displayName.toUpperCase().includes(q));
    }
    return list;
  }, [symbolsQ.data, filter, search]);

  const tradeQuote = tradeSymbol ? liveQuotes.get(tradeSymbol) : undefined;
  const tradeSymDef = tradeSymbol ? symbolsQ.data?.find((s) => s.code === tradeSymbol) : undefined;

  const movers = useMemo(
    () =>
      Array.from(liveQuotes.values())
        .slice()
        .sort((a, b) => Math.abs(b.changePct24h) - Math.abs(a.changePct24h))
        .slice(0, 4),
    [liveQuotes],
  );

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Markets</h1>
        <p className="text-xs text-text-muted">Live prices — tap a symbol to trade.</p>
      </header>

      {movers.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="-mx-4 overflow-x-auto px-4"
        >
          <div className="flex gap-2 pb-1">
            {movers.map((m) => {
              const positive = m.changePct24h >= 0;
              const def = symbolsQ.data?.find((s) => s.code === m.symbol);
              const cur = def?.currency === 'INR' ? '₹' : '';
              const dig = def?.digits ?? 5;
              return (
                <button
                  key={m.symbol}
                  onClick={() => setTradeSymbol(m.symbol)}
                  className="min-w-[140px] shrink-0 rounded-2xl border border-border bg-bg-surface p-3 text-left transition-colors hover:border-brand/40"
                >
                  <p className="text-[10px] uppercase tracking-wide text-text-muted">{m.symbol}</p>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                    {cur}
                    {m.last.toFixed(dig)}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-[11px] font-medium tabular-nums',
                      positive ? 'text-bull' : 'text-bear',
                    )}
                  >
                    {positive ? '▲' : '▼'} {Math.abs(m.changePct24h).toFixed(2)}%
                  </p>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search EURUSD, RELIANCE, NIFTY…"
            className="h-11 w-full rounded-xl border border-border bg-bg-surface pl-10 pr-3 text-sm placeholder:text-text-muted/60 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
          />
        </div>
        <div className="-mx-4 overflow-x-auto px-4">
          <div className="flex gap-1.5 pb-1">
            {CATEGORIES.map((c) => {
              const active = filter === c.value;
              const Icon = c.icon;
              return (
                <button
                  key={c.label}
                  onClick={() => setFilter(c.value)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-brand bg-brand/15 text-brand'
                      : 'border-border bg-bg-surface text-text-muted hover:text-text',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="divide-y divide-border-subtle">
          {symbolsQ.isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-xl" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-2.5 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-3 w-14" />
                </div>
              ))
            : symbols.map((sym) => (
                <QuoteRow
                  key={sym.code}
                  symbol={sym}
                  quote={liveQuotes.get(sym.code)}
                  onTrade={() => setTradeSymbol(sym.code)}
                />
              ))}
          {!symbolsQ.isLoading && symbols.length === 0 && (
            <div className="px-4 py-8 text-center text-xs text-text-muted">
              No symbols match &quot;{search}&quot;.
            </div>
          )}
        </div>
      </Card>

      <TradeModal
        open={Boolean(tradeSymbol)}
        onClose={() => setTradeSymbol(null)}
        symbol={tradeSymbol ?? ''}
        quote={tradeQuote}
        symbolDef={tradeSymDef}
      />
    </section>
  );
}
