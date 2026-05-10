'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpFromLine, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, Empty, Input, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import { useWallet } from '@/hooks/useWallet';

type Withdrawal = {
  id: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  status: string;
  createdAt: string;
};

const QUICK_AMOUNTS = [25, 50, 75, 100];

export default function WithdrawFundPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const wallet = useWallet();

  const [amount, setAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');

  const list = useQuery<{ data: Withdrawal[] }>({
    queryKey: ['withdrawals', 'mine'],
    queryFn: async () => (await api.get('/withdrawals', { params: { limit: 6 } })).data,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/withdrawals', {
        amount: Number(amount),
        bankName,
        accountName,
        accountNumber,
        ifsc,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Withdrawal submitted');
      setAmount('');
      qc.invalidateQueries({ queryKey: ['withdrawals', 'mine'] });
      qc.invalidateQueries({ queryKey: ['wallet'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed'),
  });

  const free = wallet.data?.freeMargin ?? 0;
  const amountNum = Number(amount) || 0;
  const overLimit = amountNum > free;

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link
          href="/more"
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Withdraw funds</h1>
        <p className="text-xs text-text-muted">
          Funds are debited immediately and refunded if the request is rejected.
        </p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-bg-surface p-5"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-text-muted">Available to withdraw</p>
            <p className="mt-1 font-mono text-3xl font-bold tabular-nums">{free.toFixed(2)}</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand/15 text-brand">
            <Wallet className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {QUICK_AMOUNTS.map((pct) => {
            const value = ((free * pct) / 100).toFixed(2);
            return (
              <button
                key={pct}
                onClick={() => setAmount(value)}
                className="rounded-lg border border-border bg-bg-elevated px-2 py-2 text-[11px] font-medium text-text-muted hover:border-brand/40 hover:text-text"
              >
                {pct}%
              </button>
            );
          })}
        </div>
      </motion.div>

      <div className="space-y-4 rounded-3xl border border-border bg-bg-surface p-5">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-muted">Amount</label>
          <div
            className={cn(
              'flex items-center rounded-xl border bg-bg-elevated px-3 transition-colors',
              overLimit
                ? 'border-bear focus-within:border-bear'
                : 'border-border focus-within:border-brand',
            )}
          >
            <input
              type="number"
              min="1"
              max={free}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-12 flex-1 bg-transparent font-mono text-2xl font-semibold tabular-nums focus:outline-none"
              placeholder="0.00"
            />
          </div>
          {overLimit && (
            <p className="mt-1 text-[11px] text-bear">
              Amount exceeds available balance.
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Bank name" value={bankName} onChange={(e) => setBankName(e.target.value)} />
          <Input
            label="Account holder"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
          />
          <Input
            label="Account number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
          <Input label="IFSC" value={ifsc} onChange={(e) => setIfsc(e.target.value)} />
        </div>
        <Button
          fullWidth
          size="lg"
          loading={submit.isPending}
          onClick={() => submit.mutate()}
          disabled={!amount || overLimit || !bankName || !accountName || !accountNumber || !ifsc}
          leftIcon={<ArrowUpFromLine className="h-4 w-4" />}
        >
          Request withdrawal
        </Button>
      </div>

      <div className="space-y-2">
        <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
          Recent requests
        </h3>
        {list.isLoading ? (
          <div className="h-20 animate-pulse rounded-2xl bg-bg-elevated" />
        ) : !list.data?.data.length ? (
          <Empty title="No requests yet" />
        ) : (
          <ul className="space-y-2">
            {list.data.data.map((w) => (
              <li
                key={w.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-bg-surface p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold tabular-nums">{w.amount.toFixed(2)}</p>
                  <p className="truncate text-[11px] text-text-muted">
                    {w.bankName} · {w.accountNumber}
                  </p>
                </div>
                <Badge
                  tone={
                    w.status === 'APPROVED' || w.status === 'COMPLETED'
                      ? 'bull'
                      : w.status === 'REJECTED'
                        ? 'bear'
                        : 'warn'
                  }
                >
                  {w.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
