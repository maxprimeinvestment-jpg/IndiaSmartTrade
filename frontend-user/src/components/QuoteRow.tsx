'use client';

import { useEffect, useState } from 'react';
import { ChevronRight, Clock, TrendingDown, TrendingUp } from 'lucide-react';
import type { CurrencyCode, MarketHours, Quote } from '@shared/market';
import { isMarketOpen } from '@shared/market';
import { Sparkline } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useFlash } from '@/hooks/useFlash';
import { usePriceHistory } from '@/hooks/usePriceHistory';

type Symbol = {
  code: string;
  displayName: string;
  category: string;
  digits: number;
  currency?: CurrencyCode;
  hours?: MarketHours | null;
};

export function QuoteRow({
  symbol,
  quote,
  onTrade,
}: {
  symbol: Symbol;
  quote: Quote | undefined;
  onTrade: () => void;
}) {
  const flash = useFlash(quote?.last ?? 0);
  const history = usePriceHistory(quote?.last);
  const change = quote?.changePct24h ?? 0;
  const positive = change >= 0;
  const [tickPing, setTickPing] = useState(false);
  const open = isMarketOpen(symbol.hours);
  const currencyPrefix = symbol.currency === 'INR' ? '₹' : '';

  useEffect(() => {
    if (!flash) return;
    setTickPing(true);
    const t = setTimeout(() => setTickPing(false), 600);
    return () => clearTimeout(t);
  }, [flash, quote?.last]);

  return (
    <button
      onClick={onTrade}
      className={cn(
        'group flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-bg-elevated',
        tickPing && (flash === 'up' ? 'animate-flash-green' : flash === 'down' ? 'animate-flash-red' : ''),
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[10px] font-bold uppercase tracking-tight',
            positive ? 'bg-bull/15 text-bull' : 'bg-bear/15 text-bear',
          )}
        >
          {symbol.code.slice(0, 3)}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold">{symbol.code}</p>
            {!open && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                <Clock className="h-2.5 w-2.5" /> Closed
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-text-muted">{symbol.displayName}</p>
        </div>
      </div>
      <div className="hidden sm:block">
        <Sparkline data={history} positive={positive} width={70} height={24} />
      </div>
      <div className="text-right">
        <p className="font-mono text-sm font-semibold tabular-nums">
          {quote ? `${currencyPrefix}${quote.last.toFixed(symbol.digits)}` : '—'}
        </p>
        <p
          className={cn(
            'flex items-center justify-end gap-0.5 text-[11px] tabular-nums',
            positive ? 'text-bull' : 'text-bear',
          )}
        >
          {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {positive ? '+' : ''}
          {change.toFixed(2)}%
        </p>
      </div>
      <ChevronRight className="h-4 w-4 text-text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-text-muted" />
    </button>
  );
}
