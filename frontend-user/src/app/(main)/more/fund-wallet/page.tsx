'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  Receipt,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { Badge, Button, Empty, Input, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';

type Bank = {
  id: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string | null;
};

type Deposit = {
  id: string;
  amount: number;
  utr: string;
  status: string;
  createdAt: string;
};

const STEPS = [
  { idx: 1, label: 'Bank' },
  { idx: 2, label: 'Pay' },
  { idx: 3, label: 'Submit' },
];

export default function FundWalletPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [bankId, setBankId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [utr, setUtr] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const banksQ = useQuery<Bank[]>({
    queryKey: ['deposits', 'banks'],
    queryFn: async () => (await api.get<Bank[]>('/deposits/bank-accounts')).data,
  });

  const myQ = useQuery<{ data: Deposit[] }>({
    queryKey: ['deposits', 'mine'],
    queryFn: async () => (await api.get('/deposits', { params: { limit: 6 } })).data,
  });

  const selectedBank = banksQ.data?.find((b) => b.id === bankId);

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const sigRes = await api.post('/upload/signature', { folder: 'indiasmarttrade/deposits' });
      if (sigRes.data.provider === 'stub') {
        const form = new FormData();
        form.append('file', file);
        const r = await api.post('/upload/dev', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setScreenshotUrl(r.data.url);
      } else {
        const form = new FormData();
        form.append('file', file);
        form.append('api_key', sigRes.data.apiKey);
        form.append('timestamp', String(sigRes.data.timestamp));
        form.append('signature', sigRes.data.signature);
        form.append('folder', sigRes.data.folder);
        form.append('upload_preset', sigRes.data.uploadPreset);
        const r = await fetch(sigRes.data.url, { method: 'POST', body: form });
        const json = await r.json();
        if (!json.secure_url) throw new Error('Cloudinary upload failed');
        setScreenshotUrl(json.secure_url);
      }
    } catch (e: any) {
      toast.error(e?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  const submit = useMutation({
    mutationFn: async () => {
      if (!bankId) throw new Error('Pick a bank account');
      if (!screenshotUrl) throw new Error('Upload a payment screenshot');
      const { data } = await api.post('/deposits', {
        bankAccountId: bankId,
        amount: Number(amount),
        utr,
        screenshotUrl,
      });
      return data;
    },
    onSuccess: () => {
      toast.success('Deposit submitted — awaiting verification.');
      setStep(1);
      setBankId(null);
      setAmount('');
      setUtr('');
      setScreenshotUrl(null);
      if (fileRef.current) fileRef.current.value = '';
      qc.invalidateQueries({ queryKey: ['deposits', 'mine'] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? e?.message ?? 'Failed'),
  });

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.info('Copied to clipboard');
  }

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link
          href="/more"
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Fund wallet</h1>
        <p className="text-xs text-text-muted">
          Bank-to-bank transfer with admin verification.
        </p>
      </header>

      {/* Stepper */}
      <ol className="flex items-center gap-2">
        {STEPS.map((s, i) => {
          const active = step === s.idx;
          const done = step > s.idx;
          return (
            <li key={s.idx} className="flex flex-1 items-center gap-2">
              <span
                className={cn(
                  'grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-bold transition-colors',
                  done
                    ? 'border-bull bg-bull text-white'
                    : active
                      ? 'border-brand bg-brand text-white'
                      : 'border-border text-text-muted',
                )}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.idx}
              </span>
              <span
                className={cn(
                  'text-xs font-medium',
                  active ? 'text-text' : done ? 'text-text-muted' : 'text-text-subtle',
                )}
              >
                {s.label}
              </span>
              {i < STEPS.length - 1 && (
                <span className={cn('h-px flex-1', done ? 'bg-bull' : 'bg-border')} />
              )}
            </li>
          );
        })}
      </ol>

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border bg-bg-surface p-5"
      >
        {step === 1 && (
          <div className="space-y-3">
            <h2 className="text-base font-semibold">Choose destination bank</h2>
            <p className="text-xs text-text-muted">
              Send your payment to one of these accounts, then move on.
            </p>
            {banksQ.isLoading ? (
              <p className="text-sm text-text-muted">Loading…</p>
            ) : !banksQ.data?.length ? (
              <Empty
                title="No bank accounts available"
                description="An admin needs to add a destination bank."
              />
            ) : (
              <div className="space-y-2">
                {banksQ.data.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setBankId(b.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors',
                      bankId === b.id
                        ? 'border-brand bg-brand/10'
                        : 'border-border hover:border-brand/40 hover:bg-bg-elevated',
                    )}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg-elevated text-brand">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{b.bankName}</p>
                      <p className="truncate text-[11px] text-text-muted">
                        A/c {b.accountNumber} · {b.ifsc}
                      </p>
                    </div>
                    {bankId === b.id && <CheckCircle2 className="h-4 w-4 text-brand" />}
                  </button>
                ))}
              </div>
            )}
            <Button fullWidth onClick={() => setStep(2)} disabled={!bankId}>
              Continue
            </Button>
          </div>
        )}

        {step === 2 && selectedBank && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold">Transfer to this account</h2>
            <p className="text-xs text-text-muted">
              Open your banking app and send the amount you want to deposit.
            </p>
            <div className="space-y-2 rounded-2xl bg-bg-elevated p-4 text-sm">
              <CopyRow label="Bank" value={selectedBank.bankName} onCopy={() => copy(selectedBank.bankName)} />
              <CopyRow
                label="Account name"
                value={selectedBank.accountName}
                onCopy={() => copy(selectedBank.accountName)}
              />
              <CopyRow
                label="Account number"
                value={selectedBank.accountNumber}
                mono
                onCopy={() => copy(selectedBank.accountNumber)}
              />
              <CopyRow label="IFSC" value={selectedBank.ifsc} mono onCopy={() => copy(selectedBank.ifsc)} />
              {selectedBank.upiId && (
                <CopyRow
                  label="UPI ID"
                  value={selectedBank.upiId}
                  mono
                  onCopy={() => copy(selectedBank.upiId!)}
                />
              )}
            </div>
            <div className="rounded-xl border border-warn/30 bg-warn/10 p-3 text-[11px] text-warn">
              Keep your UTR / payment reference handy — you&apos;ll enter it next.
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep(1)} fullWidth>
                Back
              </Button>
              <Button onClick={() => setStep(3)} fullWidth>
                I&apos;ve paid
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold">Submit for verification</h2>
            <Input
              label="Amount sent"
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <Input
              label="UTR / payment reference"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              placeholder="e.g. 123456789012"
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-muted">
                Payment screenshot
              </label>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={cn(
                  'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed py-6 text-xs transition-colors',
                  screenshotUrl
                    ? 'border-bull/50 bg-bull/10 text-bull'
                    : 'border-border bg-bg-elevated text-text-muted hover:border-brand/40 hover:text-text',
                )}
              >
                {uploading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : screenshotUrl ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <ImagePlus className="h-5 w-5" />
                )}
                <span>
                  {uploading
                    ? 'Uploading…'
                    : screenshotUrl
                      ? 'Uploaded — tap to replace'
                      : 'Tap to upload screenshot'}
                </span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,application/pdf"
                hidden
                onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0])}
              />
              {screenshotUrl && (
                <a
                  href={screenshotUrl}
                  target="_blank"
                  rel="noopener"
                  className="text-[11px] text-brand hover:underline"
                >
                  View uploaded file
                </a>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setStep(2)} fullWidth>
                Back
              </Button>
              <Button
                fullWidth
                loading={submit.isPending || uploading}
                onClick={() => submit.mutate()}
                disabled={!amount || !utr || !screenshotUrl}
              >
                Submit
              </Button>
            </div>
          </div>
        )}
      </motion.div>

      {myQ.data && myQ.data.data.length > 0 && (
        <div className="space-y-2">
          <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-text-muted">
            Recent deposits
          </h3>
          <ul className="space-y-2">
            {myQ.data.data.map((d) => (
              <li
                key={d.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-bg-surface p-3"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-bg-elevated text-text-muted">
                  <Receipt className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold tabular-nums">{d.amount.toFixed(2)}</p>
                  <p className="truncate text-[11px] text-text-muted">UTR {d.utr}</p>
                </div>
                <Badge
                  tone={
                    d.status === 'APPROVED' ? 'bull' : d.status === 'REJECTED' ? 'bear' : 'warn'
                  }
                >
                  {d.status}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function CopyRow({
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
      <span className="w-32 shrink-0 text-[11px] uppercase tracking-wide text-text-muted">{label}</span>
      <span className={cn('flex-1 truncate text-sm', mono && 'font-mono tabular-nums')}>{value}</span>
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
