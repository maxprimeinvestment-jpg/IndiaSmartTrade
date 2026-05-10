'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CheckCircle2, CircleDot, Clock, LifeBuoy, Send, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Empty, Modal, Pagination, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { StatusFilter } from '@/components/StatusFilter';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

type TicketStatus = 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';

type Message = {
  id: string;
  fromAdmin: boolean;
  authorId: string;
  message: string;
  createdAt: string;
};

type TicketRow = {
  id: string;
  subject: string;
  category: string;
  status: TicketStatus;
  messages: Message[] | unknown;
  createdAt: string;
  updatedAt: string;
  user?: { email: string; fullName: string };
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

const OPTIONS = [
  { value: 'OPEN' as const, label: 'Open' },
  { value: 'PENDING' as const, label: 'Pending' },
  { value: 'RESOLVED' as const, label: 'Resolved' },
  { value: 'CLOSED' as const, label: 'Closed' },
];

const STATUS_VALUES: TicketStatus[] = ['OPEN', 'PENDING', 'RESOLVED', 'CLOSED'];

export default function AdminTicketsPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState<(typeof OPTIONS)[number]['value']>('OPEN');
  const [page, setPage] = useState(1);
  const [activeId, setActiveId] = useState<string | null>(null);

  function changeStatus(next: (typeof OPTIONS)[number]['value']) {
    setStatus(next);
    setPage(1);
  }

  const listQ = useQuery<Paginated<TicketRow>>({
    queryKey: ['admin', 'tickets', status, page],
    queryFn: async () =>
      (await api.get('/admin/tickets', { params: { status, page, limit: PAGE_SIZE } })).data,
    refetchInterval: 15_000,
  });

  const detailQ = useQuery<TicketRow>({
    queryKey: ['admin', 'ticket', activeId],
    queryFn: async () => (await api.get<TicketRow>(`/admin/tickets/${activeId}`)).data,
    enabled: !!activeId,
    refetchInterval: 10_000,
  });

  const active = detailQ.data ?? null;
  const detailLoading = detailQ.isLoading;

  return (
    <section className="space-y-5">
      <PageHeader
        title="Support tickets"
        subtitle="User conversations, ordered by latest activity. Click to reply."
        actions={<StatusFilter value={status} options={OPTIONS} onChange={changeStatus} />}
      />

      {listQ.isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : !listQ.data?.data.length ? (
        <Card>
          <CardBody>
            <Empty
              title={`No ${status.toLowerCase()} tickets`}
              description="Tickets opened by users will appear here."
            />
          </CardBody>
        </Card>
      ) : (
        <ul className="space-y-2">
          {listQ.data.data.map((t, i) => {
            const messages = Array.isArray(t.messages) ? (t.messages as Message[]) : [];
            const lastMessage = messages[messages.length - 1];
            const awaitingReply = lastMessage && !lastMessage.fromAdmin;
            return (
              <motion.li
                key={t.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
              >
                <button
                  onClick={() => setActiveId(t.id)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-2xl border bg-bg-surface p-4 text-left transition-colors hover:border-brand/30',
                    awaitingReply ? 'border-warn/40' : 'border-border',
                  )}
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-bg-elevated text-text-muted">
                    <LifeBuoy className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <p className="truncate text-sm font-semibold">{t.subject}</p>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="text-[11px] text-text-muted">
                      {t.user?.fullName ?? '—'} · {t.user?.email} · {t.category} ·{' '}
                      {messages.length} message{messages.length === 1 ? '' : 's'}
                    </p>
                    {lastMessage && (
                      <p className="mt-1 line-clamp-1 text-[11px] text-text-subtle">
                        <span className="font-semibold">
                          {lastMessage.fromAdmin ? 'You' : 'User'}:
                        </span>{' '}
                        {lastMessage.message}
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-text-subtle">
                      Updated {timeAgo(t.updatedAt)}
                    </p>
                  </div>
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}

      {listQ.data && listQ.data.total > 0 && (
        <Pagination
          page={listQ.data.page}
          limit={listQ.data.limit}
          total={listQ.data.total}
          onPageChange={setPage}
        />
      )}

      <TicketDetailModal
        open={!!activeId}
        ticket={active}
        loading={detailLoading}
        onClose={() => setActiveId(null)}
        onUpdated={() => {
          qc.invalidateQueries({ queryKey: ['admin', 'tickets'] });
          qc.invalidateQueries({ queryKey: ['admin', 'ticket', activeId] });
        }}
        toast={toast}
      />
    </section>
  );
}

function StatusBadge({ status }: { status: TicketStatus }) {
  const map = {
    OPEN: { tone: 'warn' as const, icon: CircleDot, label: 'Open' },
    PENDING: { tone: 'brand' as const, icon: Clock, label: 'Awaiting user' },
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

function TicketDetailModal({
  open,
  ticket,
  loading,
  onClose,
  onUpdated,
  toast,
}: {
  open: boolean;
  ticket: TicketRow | null;
  loading: boolean;
  onClose: () => void;
  onUpdated: () => void;
  toast: ReturnType<typeof useToast>;
}) {
  const [reply, setReply] = useState('');

  const reset = () => {
    setReply('');
  };

  const sendReply = useMutation({
    mutationFn: async () => {
      if (!ticket) throw new Error('No ticket');
      await api.post(`/admin/tickets/${ticket.id}/messages`, { message: reply.trim() });
    },
    onSuccess: () => {
      toast.success('Reply sent');
      reset();
      onUpdated();
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to send'),
  });

  const setStatus = useMutation({
    mutationFn: async (newStatus: TicketStatus) => {
      if (!ticket) throw new Error('No ticket');
      await api.patch(`/admin/tickets/${ticket.id}/status`, { status: newStatus });
    },
    onSuccess: (_d, newStatus) => {
      toast.success(`Status → ${newStatus}`);
      onUpdated();
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to update status'),
  });

  if (loading || !ticket) {
    return (
      <Modal open={open} onClose={onClose} title="Ticket" size="lg">
        <Skeleton className="h-40" />
      </Modal>
    );
  }

  const messages = Array.isArray(ticket.messages) ? (ticket.messages as Message[]) : [];

  return (
    <Modal open={open} onClose={() => { reset(); onClose(); }} title={ticket.subject} size="lg">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-muted">
          <StatusBadge status={ticket.status} />
          <span>·</span>
          <span>{ticket.category}</span>
          <span>·</span>
          <span>{ticket.user?.fullName ?? '—'} ({ticket.user?.email})</span>
          <span>·</span>
          <span>opened {timeAgo(ticket.createdAt)}</span>
        </div>

        <ul className="max-h-[40vh] space-y-2 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <li className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-text-muted">
              No messages yet.
            </li>
          ) : (
            messages.map((m) => (
              <li
                key={m.id}
                className={cn(
                  'rounded-2xl border p-3 text-sm',
                  m.fromAdmin
                    ? 'border-brand/30 bg-brand/5'
                    : 'ml-6 border-border bg-bg-elevated',
                )}
              >
                <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wide text-text-muted">
                  <span>{m.fromAdmin ? 'Admin' : 'User'}</span>
                  <span>{timeAgo(m.createdAt)}</span>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>
              </li>
            ))
          )}
        </ul>

        <div className="space-y-2">
          <label className="text-xs font-medium text-text-muted">Reply</label>
          <textarea
            rows={3}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Type a reply…"
            className="w-full resize-none rounded-xl border border-border bg-bg-elevated px-3 py-2 text-sm text-text placeholder:text-text-subtle focus:border-brand focus:outline-none"
            maxLength={2000}
          />
          <Button
            fullWidth
            loading={sendReply.isPending}
            disabled={reply.trim().length < 1}
            onClick={() => sendReply.mutate()}
            leftIcon={<Send className="h-4 w-4" />}
          >
            Send reply
          </Button>
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <label className="text-xs font-medium text-text-muted">Status</label>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_VALUES.map((s) => (
              <button
                key={s}
                type="button"
                disabled={setStatus.isPending || ticket.status === s}
                onClick={() => setStatus.mutate(s)}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
                  ticket.status === s
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-bg-elevated text-text-muted hover:border-brand/40 hover:text-text',
                  setStatus.isPending && 'opacity-60',
                )}
              >
                {s}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-text-subtle">
            <span className="font-semibold">OPEN</span>: needs admin attention ·{' '}
            <span className="font-semibold">PENDING</span>: awaiting user ·{' '}
            <span className="font-semibold">RESOLVED</span>: fixed but reply still possible ·{' '}
            <span className="font-semibold">CLOSED</span>: locks the ticket.
          </p>
        </div>
      </div>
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
