'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Empty, Input, Modal, Pagination, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { StatusFilter } from '@/components/StatusFilter';
import { api } from '@/lib/api';

type Withdrawal = {
  id: string;
  amount: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifsc: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  rejectionReason: string | null;
  createdAt: string;
  user?: { email: string; fullName: string };
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

const OPTIONS = [
  { value: 'PENDING' as const, label: 'Pending' },
  { value: 'APPROVED' as const, label: 'Approved' },
  { value: 'COMPLETED' as const, label: 'Completed' },
  { value: 'REJECTED' as const, label: 'Rejected' },
];

export default function AdminWithdrawalsPage() {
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

  const q = useQuery<Paginated<Withdrawal>>({
    queryKey: ['admin', 'withdrawals', status, page],
    queryFn: async () =>
      (await api.get('/admin/withdrawals', { params: { status, page, limit: PAGE_SIZE } })).data,
    refetchInterval: 5_000,
  });

  const approve = useMutation({
    mutationFn: (id: string) => api.post(`/admin/withdrawals/${id}/approve`),
    onSuccess: () => {
      toast.success('Approved');
      qc.invalidateQueries({ queryKey: ['admin', 'withdrawals'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const complete = useMutation({
    mutationFn: (id: string) => api.post(`/admin/withdrawals/${id}/complete`),
    onSuccess: () => {
      toast.success('Marked complete');
      qc.invalidateQueries({ queryKey: ['admin', 'withdrawals'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const rejectMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post(`/admin/withdrawals/${id}/reject`, { reason }),
    onSuccess: () => {
      toast.success('Rejected and refunded');
      setRejectId(null);
      setReason('');
      qc.invalidateQueries({ queryKey: ['admin', 'withdrawals'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Withdrawals"
        subtitle="Review payout requests. Funds are debited at request — refunded on rejection."
        actions={<StatusFilter value={status} options={OPTIONS} onChange={changeStatus} />}
      />

      {q.isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !q.data?.data.length ? (
        <Card>
          <CardBody>
            <Empty title={`No ${status.toLowerCase()} withdrawals`} />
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
                  <Th>Bank</Th>
                  <Th>Submitted</Th>
                  <Th>Status</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {q.data.data.map((w, i) => (
                  <motion.tr
                    key={w.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="hover:bg-bg-elevated/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/15 text-[10px] font-bold uppercase text-brand">
                          {(w.user?.fullName ?? '?').slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{w.user?.fullName ?? '—'}</p>
                          <p className="truncate text-[11px] text-text-muted">{w.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-base font-semibold tabular-nums">
                      {w.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium">{w.bankName}</p>
                      <p className="font-mono text-text-muted">{w.accountNumber}</p>
                      <p className="font-mono text-text-muted">{w.ifsc}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(w.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          w.status === 'COMPLETED' || w.status === 'APPROVED'
                            ? 'bull'
                            : w.status === 'REJECTED'
                              ? 'bear'
                              : 'warn'
                        }
                      >
                        {w.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        {w.status === 'PENDING' && (
                          <Button size="sm" variant="success" onClick={() => approve.mutate(w.id)}>
                            Approve
                          </Button>
                        )}
                        {w.status === 'APPROVED' && (
                          <Button size="sm" onClick={() => complete.mutate(w.id)}>
                            Complete
                          </Button>
                        )}
                        {(w.status === 'PENDING' || w.status === 'APPROVED') && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setRejectId(w.id);
                              setReason('');
                            }}
                          >
                            Reject
                          </Button>
                        )}
                      </div>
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

      <Modal open={Boolean(rejectId)} onClose={() => setRejectId(null)} title="Reject withdrawal" size="sm">
        <div className="space-y-3">
          <p className="text-xs text-text-muted">Funds will be returned to the user's wallet.</p>
          <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button
            fullWidth
            variant="destructive"
            disabled={reason.length < 3}
            loading={rejectMut.isPending}
            onClick={() => rejectId && rejectMut.mutate({ id: rejectId, reason })}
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
