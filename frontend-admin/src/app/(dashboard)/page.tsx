'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardList,
  LineChart,
  ShieldCheck,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import type { Route } from 'next';
import { Card, CardBody, Skeleton } from '@/components/ui';
import { cn } from '@/lib/cn';
import { api } from '@/lib/api';
import { useDashboardStats } from '@/hooks/useDashboardStats';

type AuditRow = {
  id: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  createdAt: string;
  admin?: { fullName: string; email: string };
};

type ExposureRow = {
  symbol: string;
  netLots: number;
  openPositions: number;
};

export default function DashboardPage() {
  const stats = useDashboardStats();
  const audit = useQuery<{ data: AuditRow[] }>({
    queryKey: ['admin', 'audit', 'recent'],
    queryFn: async () => (await api.get('/admin/audit-logs', { params: { limit: 8 } })).data,
    refetchInterval: 15_000,
  });
  const exposure = useQuery<ExposureRow[]>({
    queryKey: ['admin', 'exposure'],
    queryFn: async () => (await api.get<ExposureRow[]>('/admin/exposure')).data,
    refetchInterval: 10_000,
  });

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          label="Pending deposits"
          value={stats.data?.pendingDeposits}
          loading={stats.isLoading}
          icon={ArrowDownToLine}
          tone="warn"
          href="/deposits"
        />
        <Tile
          label="Pending withdrawals"
          value={stats.data?.pendingWithdrawals}
          loading={stats.isLoading}
          icon={ArrowUpFromLine}
          tone="warn"
          href="/withdrawals"
        />
        <Tile
          label="Open positions"
          value={stats.data?.openPositions}
          loading={stats.isLoading}
          icon={LineChart}
          tone="brand"
          href="/trades"
        />
        <Tile
          label="Total users"
          value={stats.data?.totalUsers}
          loading={stats.isLoading}
          icon={Users}
          href="/users"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold">Open exposure</h3>
              <p className="text-[11px] text-text-muted">Net long/short across all users.</p>
            </div>
            <Link href="/trades" className="text-xs text-brand hover:underline">
              View all
            </Link>
          </div>
          <CardBody>
            {exposure.isLoading ? (
              <Skeleton className="h-32" />
            ) : !exposure.data?.length ? (
              <div className="grid h-32 place-items-center text-xs text-text-muted">
                No open positions yet.
              </div>
            ) : (
              <ul className="space-y-2">
                {exposure.data.map((e) => {
                  const positive = e.netLots >= 0;
                  const max = Math.max(...exposure.data!.map((x) => Math.abs(x.netLots)), 0.01);
                  const pct = (Math.abs(e.netLots) / max) * 100;
                  return (
                    <li key={e.symbol} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{e.symbol}</span>
                          <span className="text-text-subtle">·</span>
                          <span className="text-text-muted">
                            {e.openPositions} open
                          </span>
                        </div>
                        <span
                          className={cn(
                            'font-mono tabular-nums',
                            positive ? 'text-bull' : 'text-bear',
                          )}
                        >
                          {positive ? '+' : ''}
                          {e.netLots.toFixed(2)} lots
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-bg-elevated">
                        <div
                          className={cn(
                            'h-full rounded-full',
                            positive ? 'bg-bull' : 'bg-bear',
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold">Recent admin activity</h3>
              <p className="text-[11px] text-text-muted">Last 8 actions.</p>
            </div>
            <Link href="/audit-logs" className="text-xs text-brand hover:underline">
              All
            </Link>
          </div>
          <CardBody>
            {audit.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10" />
                ))}
              </div>
            ) : !audit.data?.data.length ? (
              <div className="grid h-32 place-items-center text-xs text-text-muted">
                No admin actions yet.
              </div>
            ) : (
              <ul className="space-y-3">
                {audit.data.data.map((a, i) => (
                  <motion.li
                    key={a.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-start gap-3 text-xs"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-bg-elevated text-text-muted">
                      <ClipboardList className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate">
                        <span className="font-semibold text-brand">{a.action}</span>
                        {a.targetType && (
                          <span className="text-text-muted"> · {a.targetType}</span>
                        )}
                      </p>
                      <p className="text-[10px] text-text-muted">
                        {a.admin?.fullName ?? '—'} ·{' '}
                        {new Date(a.createdAt).toLocaleString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </motion.li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </section>
  );
}

function Tile({
  label,
  value,
  loading,
  icon: Icon,
  tone,
  href,
}: {
  label: string;
  value?: number;
  loading: boolean;
  icon: typeof Users;
  tone?: 'brand' | 'warn';
  href: Route;
}) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-2xl border border-border bg-bg-surface p-5 transition-all hover:border-brand/30 hover:shadow-card"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-text-muted">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-9 w-20" />
          ) : (
            <p
              className={cn(
                'mt-1 font-mono text-3xl font-bold tabular-nums',
                tone === 'warn' && (value ?? 0) > 0 ? 'text-warn' : 'text-text',
                tone === 'brand' && 'text-brand',
              )}
            >
              {value ?? 0}
            </p>
          )}
        </div>
        <span
          className={cn(
            'grid h-10 w-10 place-items-center rounded-xl',
            tone === 'warn'
              ? 'bg-warn/15 text-warn'
              : tone === 'brand'
                ? 'bg-brand/15 text-brand'
                : 'bg-bg-elevated text-text-muted',
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </Link>
  );
}
