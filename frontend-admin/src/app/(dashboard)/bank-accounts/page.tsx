'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Building2, Plus, Power, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Empty, Input, Modal, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api';

type Bank = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string | null;
  active: boolean;
  createdAt: string;
};

export default function AdminBankAccountsPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    bankName: '',
    accountName: '',
    accountNumber: '',
    ifsc: '',
    upiId: '',
  });

  const q = useQuery<Bank[]>({
    queryKey: ['admin', 'banks'],
    queryFn: async () => (await api.get<Bank[]>('/admin/bank-accounts')).data,
  });

  const create = useMutation({
    mutationFn: async () =>
      (await api.post('/admin/bank-accounts', { ...form, upiId: form.upiId || undefined })).data,
    onSuccess: () => {
      toast.success('Bank account added');
      setCreating(false);
      setForm({ bankName: '', accountName: '', accountNumber: '', ifsc: '', upiId: '' });
      qc.invalidateQueries({ queryKey: ['admin', 'banks'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      api.patch(`/admin/bank-accounts/${id}`, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'banks'] }),
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/bank-accounts/${id}`),
    onSuccess: () => {
      toast.success('Bank account deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'banks'] });
    },
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Bank accounts"
        subtitle="Destinations users send money to. Add at least one to enable deposits."
        actions={
          <Button onClick={() => setCreating(true)} leftIcon={<Plus className="h-4 w-4" />}>
            Add account
          </Button>
        }
      />

      {q.isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : !q.data?.length ? (
        <Card>
          <CardBody>
            <Empty
              title="No bank accounts yet"
              description="Add the first one so users can submit deposits."
              action={
                <Button onClick={() => setCreating(true)} leftIcon={<Plus className="h-4 w-4" />}>
                  Add account
                </Button>
              }
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {q.data.map((b, i) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card>
                <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-4 py-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/15 text-brand">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{b.bankName}</p>
                      <p className="text-[11px] text-text-muted">{b.accountName}</p>
                    </div>
                  </div>
                  <Badge tone={b.active ? 'bull' : 'neutral'}>{b.active ? 'ACTIVE' : 'OFF'}</Badge>
                </div>
                <CardBody className="space-y-1.5 text-xs">
                  <Detail label="Account #" value={b.accountNumber} mono />
                  <Detail label="IFSC" value={b.ifsc} mono />
                  {b.upiId && <Detail label="UPI" value={b.upiId} mono />}
                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Power className="h-3 w-3" />}
                      onClick={() => toggle.mutate({ id: b.id, active: !b.active })}
                    >
                      {b.active ? 'Disable' : 'Enable'}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      leftIcon={<Trash2 className="h-3 w-3" />}
                      onClick={() => del.mutate(b.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="Add bank account">
        <div className="space-y-3">
          <Input
            label="Bank name"
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
          />
          <Input
            label="Account holder"
            value={form.accountName}
            onChange={(e) => setForm({ ...form, accountName: e.target.value })}
          />
          <Input
            label="Account number"
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
          />
          <Input
            label="IFSC"
            value={form.ifsc}
            onChange={(e) => setForm({ ...form, ifsc: e.target.value })}
          />
          <Input
            label="UPI ID (optional)"
            value={form.upiId}
            onChange={(e) => setForm({ ...form, upiId: e.target.value })}
          />
          <Button
            fullWidth
            loading={create.isPending}
            onClick={() => create.mutate()}
            disabled={!form.bankName || !form.accountName || !form.accountNumber || !form.ifsc}
          >
            Save
          </Button>
        </div>
      </Modal>
    </section>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-muted">{label}</span>
      <span className={mono ? 'font-mono tabular-nums' : ''}>{value}</span>
    </div>
  );
}
