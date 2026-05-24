'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpFromLine, Banknote, Building2, Copy, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Empty, Skeleton, useToast } from '@/components/ui';
import { api } from '@/lib/api';

type Bank = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string | null;
};

export default function BankAccountPage() {
  const toast = useToast();
  const banksQ = useQuery<Bank[]>({
    queryKey: ['deposits', 'banks'],
    queryFn: async () => (await api.get<Bank[]>('/deposits/bank-accounts')).data,
  });

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.info('Copied to clipboard');
  }

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link href="/more" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Bank accounts</h1>
        <p className="text-xs text-text-muted">
          Receiving banks for deposits, plus how withdrawals route back to you.
        </p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-bg-surface p-5"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bull/15 text-bull">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-semibold">For withdrawals</p>
            <p className="text-xs leading-relaxed text-text-muted">
              You enter your own bank or UPI details when you request a withdrawal — they&apos;re saved with that
              specific request. Funds are returned to that account once the admin approves the payout.
            </p>
            <Link
              href="/more/withdraw-fund"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              <ArrowUpFromLine className="h-3 w-3" /> Request a withdrawal
            </Link>
          </div>
        </div>
      </motion.div>

      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
          IndiaSmartTrade receiving accounts (for deposits)
        </h2>
        {banksQ.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-32 w-full rounded-3xl" />
            <Skeleton className="h-32 w-full rounded-3xl" />
          </div>
        ) : !banksQ.data?.length ? (
          <Empty
            title="No bank accounts available"
            description="An admin needs to add a destination bank before deposits can be made."
          />
        ) : (
          <ul className="space-y-2.5">
            {banksQ.data.map((b) => (
              <li
                key={b.id}
                className="space-y-3 rounded-3xl border border-border bg-bg-surface p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{b.bankName}</p>
                    <p className="truncate text-[11px] text-text-muted">{b.accountName}</p>
                  </div>
                  <Banknote className="h-4 w-4 text-text-subtle" />
                </div>
                <div className="space-y-2 rounded-2xl bg-bg-elevated p-3">
                  <Row label="Account" value={b.accountNumber} mono onCopy={() => copy(b.accountNumber)} />
                  <Row label="IFSC" value={b.ifsc} mono onCopy={() => copy(b.ifsc)} />
                  {b.upiId && <Row label="UPI" value={b.upiId} mono onCopy={() => copy(b.upiId!)} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Row({
  label,
  value,
  mono,
  onCopy,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-[11px] uppercase tracking-wide text-text-muted">{label}</span>
      <span className={`flex-1 truncate text-sm ${mono ? 'font-mono tabular-nums' : ''}`}>{value}</span>
      <button
        onClick={onCopy}
        className="rounded-md p-1 text-text-muted hover:bg-bg-surface hover:text-text"
        aria-label="Copy"
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
