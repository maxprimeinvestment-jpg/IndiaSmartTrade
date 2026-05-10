'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingDown, TrendingUp, X } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Empty, Input, Modal, Pagination, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { StatusFilter } from '@/components/StatusFilter';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';

type Position = {
  id: string;
  userId: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  status: string;
  lots: number;
  leverage: number;
  entryPrice: number;
  exitPrice: number | null;
  realizedPnl: number | null;
  marginUsed: number;
  closeReason: string | null;
  openedAt: string;
  user?: { email: string; fullName: string };
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

const OPTIONS = [
  { value: 'OPEN' as const, label: 'Open' },
  { value: 'CLOSED' as const, label: 'Closed' },
];

export default function AdminTradesPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof OPTIONS)[number]['value']>('OPEN');
  const [page, setPage] = useState(1);
  const [forceId, setForceId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const q = useQuery<Paginated<Position>>({
    queryKey: ['admin', 'positions', status, page],
    queryFn: async () =>
      (await api.get('/admin/positions', { params: { status, page, limit: PAGE_SIZE } })).data,
    refetchInterval: 5000,
  });

  function changeStatus(next: (typeof OPTIONS)[number]['value']) {
    setStatus(next);
    setPage(1);
  }

  const force = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`/admin/positions/${id}/force-close`, { reason }),
    onSuccess: () => {
      toast.success('Position force-closed');
      setForceId(null);
      setReason('');
      qc.invalidateQueries({ queryKey: ['admin', 'positions'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Trades"
        subtitle="Live trading book across all users."
        actions={<StatusFilter value={status} options={OPTIONS} onChange={changeStatus} />}
      />

      {q.isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !q.data?.data.length ? (
        <Card>
          <CardBody>
            <Empty title={`No ${status.toLowerCase()} positions`} />
          </CardBody>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-elevated text-left text-[11px] uppercase tracking-wide text-text-muted">
                <tr>
                  <Th>User</Th>
                  <Th>Symbol</Th>
                  <Th>Side</Th>
                  <Th>Lots</Th>
                  <Th>Lev</Th>
                  <Th>Entry</Th>
                  <Th>Exit</Th>
                  <Th>P&amp;L</Th>
                  <Th>Opened</Th>
                  {status === 'OPEN' && <Th align="right">Actions</Th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {q.data.data.map((p, i) => (
                  <motion.tr
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.015 }}
                    className="hover:bg-bg-elevated/60"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.user?.fullName}</p>
                      <p className="truncate text-[11px] text-text-muted">{p.user?.email}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold">{p.symbol}</td>
                    <td className="px-4 py-3">
                      <Badge tone={p.side === 'BUY' ? 'bull' : 'bear'}>
                        <span className="inline-flex items-center gap-0.5">
                          {p.side === 'BUY' ? (
                            <TrendingUp className="h-2.5 w-2.5" />
                          ) : (
                            <TrendingDown className="h-2.5 w-2.5" />
                          )}
                          {p.side}
                        </span>
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">{p.lots}</td>
                    <td className="px-4 py-3 font-mono">{p.leverage}x</td>
                    <td className="px-4 py-3 font-mono tabular-nums">{p.entryPrice}</td>
                    <td className="px-4 py-3 font-mono tabular-nums">{p.exitPrice ?? '—'}</td>
                    <td
                      className={cn(
                        'px-4 py-3 font-mono font-semibold tabular-nums',
                        (p.realizedPnl ?? 0) >= 0 ? 'text-bull' : 'text-bear',
                      )}
                    >
                      {p.realizedPnl != null ? p.realizedPnl.toFixed(2) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(p.openedAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    {status === 'OPEN' && (
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="destructive"
                          leftIcon={<X className="h-3 w-3" />}
                          onClick={() => {
                            setForceId(p.id);
                            setReason('');
                          }}
                        >
                          Force close
                        </Button>
                      </td>
                    )}
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {q.data && q.data.total > 0 && (
        <Pagination
          page={q.data.page}
          limit={q.data.limit}
          total={q.data.total}
          onPageChange={setPage}
        />
      )}

      <Modal open={Boolean(forceId)} onClose={() => setForceId(null)} title="Force close" size="sm">
        <div className="space-y-3">
          <p className="text-xs text-text-muted">
            Closes the position at the current market price and credits/debits the user&apos;s wallet.
          </p>
          <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button
            fullWidth
            variant="destructive"
            disabled={reason.length < 3}
            loading={force.isPending}
            onClick={() => forceId && force.mutate({ id: forceId, reason })}
          >
            Confirm
          </Button>
        </div>
      </Modal>
    </section>
  );
}

function Th({ children, align }: { children: React.ReactNode; align?: 'right' }) {
  return (
    <th className={`px-4 py-3 ${align === 'right' ? 'text-right' : 'text-left'}`}>{children}</th>
  );
}
