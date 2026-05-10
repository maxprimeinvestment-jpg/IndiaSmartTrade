'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  CircleDot,
  Clock,
  HeadphonesIcon,
  MessageCircle,
  Plus,
  Send,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, Empty, Input, Modal, Skeleton, useToast } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

type TicketCategory = 'DEPOSIT' | 'WITHDRAW' | 'TRADE' | 'ACCOUNT' | 'OTHER';
type TicketStatus = 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';

type Message = {
  id: string;
  fromAdmin: boolean;
  authorId: string;
  message: string;
  createdAt: string;
};

type Ticket = {
  id: string;
  subject: string;
  category: TicketCategory;
  status: TicketStatus;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
};

const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: 'DEPOSIT', label: 'Deposit' },
  { value: 'WITHDRAW', label: 'Withdrawal' },
  { value: 'TRADE', label: 'Trade' },
  { value: 'ACCOUNT', label: 'Account' },
  { value: 'OTHER', label: 'Other' },
];

export default function TicketsPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [openCreate, setOpenCreate] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const listQ = useQuery<{ data: Ticket[] }>({
    queryKey: ['tickets'],
    queryFn: async () => (await api.get('/tickets', { params: { limit: 50 } })).data,
    refetchInterval: 15_000,
  });

  const detailQ = useQuery<Ticket>({
    queryKey: ['tickets', activeId],
    queryFn: async () => (await api.get<Ticket>(`/tickets/${activeId}`)).data,
    enabled: !!activeId,
    refetchInterval: 10_000,
  });

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link href="/more" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Support tickets</h1>
            <p className="text-xs text-text-muted">Talk to our team — reply usually within 24h.</p>
          </div>
          <Button size="sm" onClick={() => setOpenCreate(true)} leftIcon={<Plus className="h-4 w-4" />}>
            New
          </Button>
        </div>
      </header>

      {listQ.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      ) : !listQ.data?.data.length ? (
        <Empty
          title="No tickets yet"
          description="Need a hand with deposits, trades, or your account? Open a ticket and we'll help."
          action={
            <Button onClick={() => setOpenCreate(true)} leftIcon={<Plus className="h-4 w-4" />}>
              Open a ticket
            </Button>
          }
        />
      ) : (
        <ul className="space-y-2.5">
          {listQ.data.data.map((t, i) => (
            <motion.li
              key={t.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 * i }}
            >
              <button
                onClick={() => setActiveId(t.id)}
                className="flex w-full items-start gap-3 rounded-2xl border border-border bg-bg-surface p-4 text-left transition-colors hover:border-brand/30 hover:bg-bg-elevated"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand">
                  <HeadphonesIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">{t.subject}</p>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    {t.category} · {t.messages.length} message{t.messages.length === 1 ? '' : 's'}{' '}
                    · updated {timeAgo(t.updatedAt)}
                  </p>
                </div>
                <MessageCircle className="h-4 w-4 text-text-subtle" />
              </button>
            </motion.li>
          ))}
        </ul>
      )}

      <CreateTicketModal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        onCreated={(id) => {
          qc.invalidateQueries({ queryKey: ['tickets'] });
          setActiveId(id);
        }}
        toast={toast}
      />

      <TicketDetailModal
        open={!!activeId}
        ticket={detailQ.data ?? null}
        loading={detailQ.isLoading}
        onClose={() => setActiveId(null)}
        onReplied={() => {
          qc.invalidateQueries({ queryKey: ['tickets', activeId] });
          qc.invalidateQueries({ queryKey: ['tickets'] });
        }}
        toast={toast}
      />
    </section>
  );
}

function StatusBadge({ status }: { status: TicketStatus }) {
  const map = {
    OPEN: { tone: 'warn' as const, icon: CircleDot, label: 'Open' },
    PENDING: { tone: 'brand' as const, icon: Clock, label: 'Awaiting you' },
    RESOLVED: { tone: 'bull' as const, icon: CheckCircle2, label: 'Resolved' },
    CLOSED: { tone: 'neutral' as const, icon: XCircle, label: 'Closed' },
  };
  const { tone, icon: Icon, label } = map[status];
  return (
    <Badge tone={tone}>
      <span className="inline-flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {label}
      </span>
    </Badge>
  );
}

function CreateTicketModal({
  open,
  onClose,
  onCreated,
  toast,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
  toast: ReturnType<typeof useToast>;
}) {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<TicketCategory>('OTHER');
  const [message, setMessage] = useState('');

  const m = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<Ticket>('/tickets', {
        subject: subject.trim(),
        category,
        message: message.trim(),
      });
      return data;
    },
    onSuccess: (t) => {
      toast.success('Ticket opened — we\'ll be in touch.');
      setSubject('');
      setCategory('OTHER');
      setMessage('');
      onClose();
      onCreated(t.id);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to open ticket'),
  });

  return (
    <Modal open={open} onClose={onClose} title="Open a ticket" size="md">
      <div className="space-y-3">
        <Input
          label="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Deposit didn't credit"
          maxLength={140}
        />
        <div>
          <label className="mb-1 block text-xs font-medium text-text-muted">Category</label>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCategory(c.value)}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                  category === c.value
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-bg-elevated text-text-muted hover:border-brand/40',
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-text-muted">Message</label>
          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe what happened, including amounts, times, or trade IDs."
            className="w-full resize-none rounded-xl border border-border bg-bg-elevated px-3 py-2 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
            maxLength={2000}
          />
          <p className="mt-1 text-right text-[10px] text-text-subtle">{message.length}/2000</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Cancel
          </Button>
          <Button
            fullWidth
            loading={m.isPending}
            disabled={subject.trim().length < 3 || message.trim().length < 5}
            onClick={() => m.mutate()}
          >
            Open ticket
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function TicketDetailModal({
  open,
  ticket,
  loading,
  onClose,
  onReplied,
  toast,
}: {
  open: boolean;
  ticket: Ticket | null;
  loading: boolean;
  onClose: () => void;
  onReplied: () => void;
  toast: ReturnType<typeof useToast>;
}) {
  const [reply, setReply] = useState('');

  const m = useMutation({
    mutationFn: async () => {
      if (!ticket) throw new Error('No ticket');
      const { data } = await api.post(`/tickets/${ticket.id}/messages`, {
        message: reply.trim(),
      });
      return data;
    },
    onSuccess: () => {
      setReply('');
      onReplied();
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to send'),
  });

  return (
    <Modal open={open} onClose={onClose} title={ticket?.subject ?? 'Ticket'} size="lg">
      {loading || !ticket ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-[11px] text-text-muted">
            <StatusBadge status={ticket.status} />
            <span>·</span>
            <span>{ticket.category}</span>
            <span>·</span>
            <span>opened {timeAgo(ticket.createdAt)}</span>
          </div>

          <ul className="max-h-[50vh] space-y-2 overflow-y-auto pr-1">
            {ticket.messages.map((m) => (
              <li
                key={m.id}
                className={cn(
                  'rounded-2xl border p-3 text-sm',
                  m.fromAdmin
                    ? 'border-brand/30 bg-brand/5'
                    : 'border-border bg-bg-elevated ml-6',
                )}
              >
                <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wide text-text-muted">
                  <span>{m.fromAdmin ? 'Support' : 'You'}</span>
                  <span>{timeAgo(m.createdAt)}</span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>
              </li>
            ))}
          </ul>

          {ticket.status === 'CLOSED' ? (
            <p className="rounded-xl border border-border bg-bg-elevated p-3 text-center text-xs text-text-muted">
              This ticket is closed. Open a new one if you need more help.
            </p>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type your reply…"
                className="w-full resize-none rounded-xl border border-border bg-bg-elevated px-3 py-2 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
                maxLength={2000}
              />
              <Button
                fullWidth
                loading={m.isPending}
                disabled={reply.trim().length < 1}
                onClick={() => m.mutate()}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Send reply
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}
