'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Card, CardBody, Empty, Pagination, Skeleton, Badge } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api';

type LogRow = {
  id: string;
  adminId: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: any;
  ip: string | null;
  createdAt: string;
  admin?: { email: string; fullName: string };
};

type Paginated<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };

const PAGE_SIZE = 10;

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const q = useQuery<Paginated<LogRow>>({
    queryKey: ['admin', 'audit', page],
    queryFn: async () =>
      (await api.get('/admin/audit-logs', { params: { page, limit: PAGE_SIZE } })).data,
    refetchInterval: 10_000,
  });

  return (
    <section className="space-y-5">
      <PageHeader
        title="Audit logs"
        subtitle="Every admin write action is recorded immutably."
      />

      {q.isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !q.data?.data.length ? (
        <Card>
          <CardBody>
            <Empty title="No audit log entries yet" />
          </CardBody>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-elevated text-left text-[11px] uppercase tracking-wide text-text-muted">
                <tr>
                  <Th>When</Th>
                  <Th>Admin</Th>
                  <Th>Action</Th>
                  <Th>Target</Th>
                  <Th>IP</Th>
                  <Th>Metadata</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {q.data.data.map((l, i) => (
                  <motion.tr
                    key={l.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.01 }}
                    className="hover:bg-bg-elevated/60"
                  >
                    <td className="px-4 py-3 text-xs text-text-muted">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium">{l.admin?.fullName ?? '—'}</p>
                      <p className="text-text-muted">{l.admin?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="brand">{l.action}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {l.targetType ?? '—'}
                      {l.targetId && (
                        <p className="font-mono text-[10px] text-text-subtle">
                          {l.targetId.slice(0, 8)}…
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{l.ip ?? '—'}</td>
                    <td className="px-4 py-3">
                      <code className="block max-w-xs truncate rounded-md bg-bg-elevated px-2 py-1 font-mono text-[11px] text-text-muted">
                        {l.metadata ? JSON.stringify(l.metadata) : '—'}
                      </code>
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
    </section>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 text-left">{children}</th>;
}
