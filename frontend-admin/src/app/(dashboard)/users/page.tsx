'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Search, ShieldCheck, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Empty, Input, Modal, Pagination, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api';

type Row = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: string;
  status: 'ACTIVE' | 'FROZEN' | 'DELETED';
  balance: number;
  marginUsed: number;
  createdAt: string;
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [adjustUserId, setAdjustUserId] = useState<string | null>(null);
  const [adjustUser, setAdjustUser] = useState<Row | null>(null);
  const [adjType, setAdjType] = useState<'ADMIN_CREDIT' | 'ADMIN_DEBIT'>('ADMIN_CREDIT');
  const [adjAmount, setAdjAmount] = useState('');
  const [adjReason, setAdjReason] = useState('');

  function changeSearch(next: string) {
    setSearch(next);
    setPage(1);
  }

  const q = useQuery<Paginated<Row>>({
    queryKey: ['admin', 'users', search, page],
    queryFn: async () =>
      (await api.get('/admin/users', { params: { search, page, limit: PAGE_SIZE } })).data,
  });

  const freeze = useMutation({
    mutationFn: ({ id, frozen }: { id: string; frozen: boolean }) =>
      api.patch(`/admin/users/${id}/freeze`, { frozen }),
    onSuccess: () => {
      toast.success('Updated');
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });

  const adjust = useMutation({
    mutationFn: () =>
      api.patch(`/admin/users/${adjustUserId}/wallet`, {
        type: adjType,
        amount: Number(adjAmount),
        reason: adjReason,
      }),
    onSuccess: () => {
      toast.success('Wallet adjusted');
      setAdjustUserId(null);
      setAdjAmount('');
      setAdjReason('');
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Users"
        subtitle="Search, freeze, and adjust user wallets."
        badge={
          <Badge tone="brand">
            {q.data?.total ?? 0} total
          </Badge>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
        <input
          placeholder="Search by name, email, phone…"
          value={search}
          onChange={(e) => changeSearch(e.target.value)}
          className="h-10 w-full rounded-xl border border-border bg-bg-surface pl-10 pr-3 text-sm placeholder:text-text-muted/60 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
        />
      </div>

      {q.isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !q.data?.data.length ? (
        <Card>
          <CardBody>
            <Empty title="No users found" description="Try a broader search." />
          </CardBody>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-elevated text-left text-[11px] uppercase tracking-wide text-text-muted">
                <tr>
                  <Th>User</Th>
                  <Th>Role</Th>
                  <Th>Status</Th>
                  <Th>Balance</Th>
                  <Th>Margin used</Th>
                  <Th>Joined</Th>
                  <Th align="right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {q.data.data.map((u, i) => (
                  <motion.tr
                    key={u.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.015 }}
                    className="hover:bg-bg-elevated/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand/15 text-[10px] font-bold uppercase text-brand">
                          {u.fullName.slice(0, 2)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{u.fullName}</p>
                          <p className="truncate text-[11px] text-text-muted">{u.email}</p>
                          {u.phone && <p className="truncate text-[10px] text-text-subtle">{u.phone}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={u.role === 'USER' ? 'neutral' : 'brand'}>{u.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={u.status === 'ACTIVE' ? 'bull' : 'bear'}>{u.status}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">{u.balance.toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-text-muted">
                      {u.marginUsed.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Wallet className="h-3 w-3" />}
                          onClick={() => {
                            setAdjustUserId(u.id);
                            setAdjustUser(u);
                            setAdjType('ADMIN_CREDIT');
                            setAdjAmount('');
                            setAdjReason('');
                          }}
                        >
                          Adjust
                        </Button>
                        <Button
                          size="sm"
                          variant={u.status === 'ACTIVE' ? 'destructive' : 'success'}
                          leftIcon={<ShieldCheck className="h-3 w-3" />}
                          onClick={() => freeze.mutate({ id: u.id, frozen: u.status === 'ACTIVE' })}
                        >
                          {u.status === 'ACTIVE' ? 'Freeze' : 'Unfreeze'}
                        </Button>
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

      <Modal
        open={Boolean(adjustUserId)}
        onClose={() => setAdjustUserId(null)}
        title={`Adjust ${adjustUser?.fullName ?? 'wallet'}`}
        size="sm"
      >
        <div className="space-y-3">
          <p className="text-xs text-text-muted">
            Current balance:{' '}
            <span className="font-mono font-semibold tabular-nums text-text">
              {adjustUser?.balance.toFixed(2)}
            </span>
          </p>
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-bg-elevated p-1">
            <button
              onClick={() => setAdjType('ADMIN_CREDIT')}
              className={
                adjType === 'ADMIN_CREDIT'
                  ? 'rounded-xl bg-bull-gradient py-2 text-sm font-semibold text-white'
                  : 'rounded-xl py-2 text-sm font-medium text-text-muted'
              }
            >
              Credit
            </button>
            <button
              onClick={() => setAdjType('ADMIN_DEBIT')}
              className={
                adjType === 'ADMIN_DEBIT'
                  ? 'rounded-xl bg-bear-gradient py-2 text-sm font-semibold text-white'
                  : 'rounded-xl py-2 text-sm font-medium text-text-muted'
              }
            >
              Debit
            </button>
          </div>
          <Input
            label="Amount"
            type="number"
            min="0.01"
            value={adjAmount}
            onChange={(e) => setAdjAmount(e.target.value)}
          />
          <Input label="Reason" value={adjReason} onChange={(e) => setAdjReason(e.target.value)} />
          <Button
            fullWidth
            loading={adjust.isPending}
            disabled={!adjAmount || adjReason.length < 3}
            onClick={() => adjust.mutate()}
          >
            Apply adjustment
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
