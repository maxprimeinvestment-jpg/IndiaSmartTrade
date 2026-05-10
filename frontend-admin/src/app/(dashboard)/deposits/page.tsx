'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ExternalLink, Inbox, Receipt } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Empty, Input, Modal, Pagination, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { StatusFilter } from '@/components/StatusFilter';
import { api } from '@/lib/api';

type Deposit = {
  id: string;
  amount: number;
  utr: string;
  screenshotUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  user?: { email: string; fullName: string };
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

const OPTIONS = [
  { value: 'PENDING' as const, label: 'Pending' },
  { value: 'APPROVED' as const, label: 'Approved' },
  { value: 'REJECTED' as const, label: 'Rejected' },
];

export default function AdminDepositsPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof OPTIONS)[number]['value']>('PENDING');
  const [page, setPage] = useState(1);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  function changeStatus(next: (typeof OPTIONS)[number]['value']) {
    setStatus(next);
    setPage(1);
  }

  const q = useQuery<Paginated<Deposit>>({
    queryKey: ['admin', 'deposits', status, page],
    queryFn: async () =>
      (await api.get('/admin/deposits', { params: { status, page, limit: PAGE_SIZE } })).data,
    refetchInterval: 5_000,
  });

  const approve = useMutation({
    mutationFn: (id: string) => api.post(`/admin/deposits/${id}/approve`),
    onSuccess: () => {
      toast.success('Deposit approved');
      qc.invalidateQueries({ queryKey: ['admin', 'deposits'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const reject = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`/admin/deposits/${id}/reject`, { reason }),
    onSuccess: () => {
      toast.success('Deposit rejected');
      setRejectId(null);
      setReason('');
      qc.invalidateQueries({ queryKey: ['admin', 'deposits'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Deposits"
        subtitle="Verify user deposits — credits the wallet on approval."
        actions={<StatusFilter value={status} options={OPTIONS} onChange={changeStatus} />}
      />

      {q.isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !q.data?.data.length ? (
        <Card>
          <CardBody>
            <Empty
              title={`No ${status.toLowerCase()} deposits`}
              description="When a user submits a deposit, it lands here."
            />
          </CardBody>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-elevated text-left text-[11px] uppercase tracking-wide text-text-muted">
                <tr>
                  <Th>User</Th>
                  <Th>Amount</Th>
                  <Th>UTR</Th>
                  <Th>Submitted</Th>
                  <Th>Proof</Th>
                  <Th>Status</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {q.data.data.map((d, i) => (
                  <motion.tr
                    key={d.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="hover:bg-bg-elevated/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/15 text-[10px] font-bold uppercase text-brand">
                          {(d.user?.fullName ?? '?').slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{d.user?.fullName ?? '—'}</p>
                          <p className="truncate text-[11px] text-text-muted">{d.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-base font-semibold tabular-nums">
                      {d.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{d.utr}</td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(d.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={d.screenshotUrl}
                        target="_blank"
                        rel="noopener"
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-surface px-2 py-1 text-[11px] text-text-muted hover:border-brand/30 hover:text-text"
                      >
                        <Receipt className="h-3 w-3" /> View
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          d.status === 'APPROVED' ? 'bull' : d.status === 'REJECTED' ? 'bear' : 'warn'
                        }
                      >
                        {d.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {d.status === 'PENDING' && (
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            loading={approve.isPending && approve.variables === d.id}
                            onClick={() => approve.mutate(d.id)}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setRejectId(d.id);
                              setReason('');
                            }}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </td>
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

      <Modal open={Boolean(rejectId)} onClose={() => setRejectId(null)} title="Reject deposit" size="sm">
        <div className="space-y-3">
          <p className="text-xs text-text-muted">The user will see this reason in their notifications.</p>
          <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button
            fullWidth
            variant="destructive"
            disabled={reason.length < 3}
            loading={reject.isPending}
            onClick={() => rejectId && reject.mutate({ id: rejectId, reason })}
          >
            Confirm rejection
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
