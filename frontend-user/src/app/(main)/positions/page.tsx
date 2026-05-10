'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingDown, TrendingUp, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Button, Empty, Pagination, Skeleton, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import { useLivePnl } from '@/hooks/useLivePnl';
import type { Position } from '@shared/trade';

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

export default function PositionsPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const positionsQ = useQuery<Paginated<Position>>({
    queryKey: ['positions', 'OPEN', page],
    queryFn: async () => {
      const { data } = await api.get<Paginated<Position>>('/positions', {
        params: { status: 'OPEN', page, limit: PAGE_SIZE },
      });
      return data;
    },
    refetchInterval: 10_000,
  });

  const positions = positionsQ.data?.data ?? [];
  const pnlMap = useLivePnl(positions);

  const totalPnl = useMemo(() => {
    let total = 0;
    for (const p of positions) {
      total += pnlMap.get(p.id)?.unrealizedPnl ?? p.unrealizedPnl;
    }
    return total;
  }, [positions, pnlMap]);

  const totalMargin = positions.reduce((s, p) => s + p.marginUsed, 0);

  const closeMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post<Position>(`/trade/${id}/close`);
      return data;
    },
    onSuccess: (data) => {
      const sign = (data.realizedPnl ?? 0) >= 0 ? '+' : '';
      toast.success(`${data.symbol} closed (${sign}${data.realizedPnl?.toFixed(2)})`);
      qc.invalidateQueries({ queryKey: ['positions'] });
      qc.invalidateQueries({ queryKey: ['wallet'] });
      qc.invalidateQueries({ queryKey: ['history'] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Close failed'),
  });

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Positions</h1>
        <p className="text-xs text-text-muted">Open positions update in real time.</p>
      </header>

      {!positionsQ.isLoading && positions.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card-glass bg-bg-surface p-4"
        >
          <p className="text-[10px] uppercase tracking-wide text-text-muted">Total unrealized P&amp;L</p>
          <p
            className={cn(
              'mt-1 font-mono text-3xl font-bold tabular-nums',
              totalPnl >= 0 ? 'text-bull' : 'text-bear',
            )}
          >
            {totalPnl >= 0 ? '+' : ''}
            {totalPnl.toFixed(2)}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <p className="text-text-muted">Open positions</p>
              <p className="text-sm font-semibold">{positions.length}</p>
            </div>
            <div>
              <p className="text-text-muted">Margin used</p>
              <p className="font-mono text-sm font-semibold tabular-nums">{totalMargin.toFixed(2)}</p>
            </div>
          </div>
        </motion.div>
      )}

      {positionsQ.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : positions.length === 0 ? (
        <Empty
          title="No open positions"
          description="Place a trade from the Quotes tab to start tracking live P&L."
        />
      ) : (
        <ul className="space-y-3">
          {positions.map((p, i) => {
            const live = pnlMap.get(p.id);
            const pnl = live?.unrealizedPnl ?? p.unrealizedPnl;
            const price = live?.currentPrice ?? p.entryPrice;
            const change = ((price - p.entryPrice) / p.entryPrice) * 100 * (p.side === 'BUY' ? 1 : -1);
            return (
              <motion.li
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="overflow-hidden rounded-2xl border border-border bg-bg-surface"
              >
                <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold">{p.symbol}</span>
                    <Badge tone={p.side === 'BUY' ? 'bull' : 'bear'}>
                      <span className="inline-flex items-center gap-0.5">
                        {p.side === 'BUY' ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                        {p.side}
                      </span>
                    </Badge>
                    <Badge tone="neutral">{p.leverage}x</Badge>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        'font-mono text-lg font-bold tabular-nums leading-none',
                        pnl >= 0 ? 'text-bull' : 'text-bear',
                      )}
                    >
                      {pnl >= 0 ? '+' : ''}
                      {pnl.toFixed(2)}
                    </p>
                    <p
                      className={cn(
                        'text-[11px] tabular-nums',
                        change >= 0 ? 'text-bull' : 'text-bear',
                      )}
                    >
                      {change >= 0 ? '+' : ''}
                      {change.toFixed(3)}%
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 px-4 py-3 text-[11px]">
                  <Field label="Lots" value={p.lots} />
                  <Field label="Entry" value={p.entryPrice} mono />
                  <Field label="Mark" value={price.toFixed(5)} mono />
                  <Field label="Margin" value={p.marginUsed.toFixed(2)} mono />
                  <Field label="SL" value={p.stopLoss?.toFixed(5) ?? '—'} mono />
                  <Field label="TP" value={p.takeProfit?.toFixed(5) ?? '—'} mono />
                </div>
                <Button
                  fullWidth
                  size="sm"
                  variant="secondary"
                  className="rounded-none border-0 border-t border-border-subtle"
                  loading={closeMutation.isPending && closeMutation.variables === p.id}
                  onClick={() => closeMutation.mutate(p.id)}
                  leftIcon={<X className="h-3.5 w-3.5" />}
                >
                  Close position
                </Button>
              </motion.li>
            );
          })}
        </ul>
      )}

      {positionsQ.data && positionsQ.data.total > 0 && (
        <Pagination
          page={positionsQ.data.page}
          limit={positionsQ.data.limit}
          total={positionsQ.data.total}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}

function Field({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <p className="text-text-muted">{label}</p>
      <p className={cn('text-sm font-medium', mono && 'font-mono tabular-nums')}>{value}</p>
    </div>
  );
}
