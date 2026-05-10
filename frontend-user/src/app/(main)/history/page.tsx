'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Empty, Pagination, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';

type TradeRow = {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  lots: number;
  leverage: number;
  entryPrice: number;
  exitPrice: number;
  realizedPnl: number;
  closeReason: string;
  openedAt: string;
  closedAt: string;
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'win', label: 'Wins' },
  { value: 'loss', label: 'Losses' },
] as const;

export default function HistoryPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [page, setPage] = useState(1);

  const q = useQuery<Paginated<TradeRow>>({
    queryKey: ['history', page],
    queryFn: async () => {
      const { data } = await api.get<Paginated<TradeRow>>('/history/trades', {
        params: { page, limit: PAGE_SIZE },
      });
      return data;
    },
  });

  const trades = q.data?.data ?? [];
  const filtered = useMemo(() => {
    if (filter === 'win') return trades.filter((t) => t.realizedPnl >= 0);
    if (filter === 'loss') return trades.filter((t) => t.realizedPnl < 0);
    return trades;
  }, [trades, filter]);

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Trade history</h1>
        <p className="text-xs text-text-muted">
          Every closed position, all the receipts. See <span className="text-text">More → Portfolio</span> for lifetime stats.
        </p>
      </header>

      {trades.length > 0 && (
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                filter === f.value
                  ? 'border-brand bg-brand/15 text-brand'
                  : 'border-border bg-bg-surface text-text-muted hover:text-text',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {q.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Empty
          title={filter === 'all' ? 'No trades yet' : `No ${filter}s yet`}
          description="Closed positions will appear here."
        />
      ) : (
        <ul className="space-y-2">
          {filtered.map((t, i) => {
            const win = t.realizedPnl >= 0;
            const Icon = t.side === 'BUY' ? TrendingUp : TrendingDown;
            return (
              <motion.li
                key={t.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="rounded-2xl border border-border bg-bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                        t.side === 'BUY' ? 'bg-bull/15 text-bull' : 'bg-bear/15 text-bear',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{t.symbol}</p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-text-muted">
                        <span>{t.lots} lots</span>
                        <span>·</span>
                        <span>{t.leverage}x</span>
                        {t.closeReason !== 'USER' && (
                          <Badge tone="warn" className="ml-1">
                            {t.closeReason}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        'font-mono text-base font-bold tabular-nums',
                        win ? 'text-bull' : 'text-bear',
                      )}
                    >
                      {win ? '+' : ''}
                      {t.realizedPnl.toFixed(2)}
                    </p>
                    <p className="text-[10px] text-text-muted">
                      {new Date(t.closedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      {new Date(t.closedAt).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-bg-elevated px-3 py-2 text-[11px]">
                  <Cell label="Entry" value={t.entryPrice.toFixed(5)} />
                  <span className="text-text-subtle">→</span>
                  <Cell label="Exit" value={t.exitPrice.toFixed(5)} align="right" />
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}

      {q.data && q.data.total > 0 && (
        <Pagination
          page={q.data.page}
          limit={q.data.limit}
          total={q.data.total}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}

function Cell({ label, value, align }: { label: string; value: string; align?: 'right' }) {
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <p className="text-text-muted">{label}</p>
      <p className="font-mono font-semibold tabular-nums">{value}</p>
    </div>
  );
}
