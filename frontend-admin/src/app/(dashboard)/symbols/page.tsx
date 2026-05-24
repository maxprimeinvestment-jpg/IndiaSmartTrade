'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { CandlestickChart, Eye, EyeOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge, Card, CardBody, Empty, Skeleton, useToast } from '@/components/ui';
import { PageHeader } from '@/components/PageHeader';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';

type Symbol = {
  code: string;
  displayName: string;
  category:
    | 'CURRENCY'
    | 'INDICES'
    | 'COMMODITY'
    | 'CRYPTO'
    | 'INDIAN_EQUITY'
    | 'INDIAN_INDEX';
  digits: number;
  pipSize: number;
  contractSize: number;
  region?: 'GLOBAL' | 'IN';
  currency?: 'USD' | 'INR';
  lotSize?: number;
  visible: boolean;
};

const CATEGORY_LABELS: Record<Symbol['category'], string> = {
  CURRENCY: 'Forex',
  INDICES: 'Indices',
  COMMODITY: 'Commodity',
  CRYPTO: 'Crypto',
  INDIAN_INDEX: 'India Indices',
  INDIAN_EQUITY: 'India Stocks (NSE)',
};

const CATEGORY_ORDER: Symbol['category'][] = [
  'CURRENCY',
  'INDICES',
  'COMMODITY',
  'CRYPTO',
  'INDIAN_INDEX',
  'INDIAN_EQUITY',
];

export default function AdminSymbolsPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [pendingCode, setPendingCode] = useState<string | null>(null);

  const q = useQuery<Symbol[]>({
    queryKey: ['admin', 'symbols'],
    queryFn: async () => (await api.get<Symbol[]>('/admin/symbols')).data,
    refetchInterval: 30_000,
  });

  const toggle = useMutation({
    mutationFn: async ({ code, visible }: { code: string; visible: boolean }) => {
      setPendingCode(code);
      await api.patch(`/admin/market/${code}/visibility`, { visible });
    },
    onSuccess: (_data, { code, visible }) => {
      qc.setQueryData<Symbol[] | undefined>(['admin', 'symbols'], (prev) =>
        prev ? prev.map((s) => (s.code === code ? { ...s, visible } : s)) : prev,
      );
      toast.success(`${code} ${visible ? 'visible' : 'hidden'}`);
    },
    onError: (e: any) =>
      toast.error(e?.response?.data?.message ?? 'Failed to update visibility'),
    onSettled: () => setPendingCode(null),
  });

  const grouped = useMemo(() => {
    const data = q.data ?? [];
    const map = new Map<Symbol['category'], Symbol[]>();
    for (const s of data) {
      const arr = map.get(s.category) ?? [];
      arr.push(s);
      map.set(s.category, arr);
    }
    return map;
  }, [q.data]);

  const visibleCount = q.data?.filter((s) => s.visible).length ?? 0;
  const totalCount = q.data?.length ?? 0;

  return (
    <section className="space-y-5">
      <PageHeader
        title="Symbols"
        subtitle={
          q.isLoading
            ? 'Loading…'
            : `${visibleCount} of ${totalCount} symbols visible to users`
        }
      />

      {q.isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : !q.data?.length ? (
        <Card>
          <CardBody>
            <Empty title="No symbols configured" />
          </CardBody>
        </Card>
      ) : (
        CATEGORY_ORDER.map((cat) => {
          const items = grouped.get(cat);
          if (!items?.length) return null;
          const isIndian = cat === 'INDIAN_EQUITY' || cat === 'INDIAN_INDEX';
          return (
            <Card key={cat}>
              <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
                <div className="flex items-center gap-2">
                  <CandlestickChart className="h-4 w-4 text-text-muted" />
                  <h2 className="text-sm font-semibold">{CATEGORY_LABELS[cat]}</h2>
                  {isIndian && (
                    <Badge tone="warn">NSE · 09:15-15:30 IST</Badge>
                  )}
                </div>
                <Badge tone="neutral">
                  {items.filter((s) => s.visible).length} / {items.length}
                </Badge>
              </div>
              <ul className="divide-y divide-border-subtle">
                {items.map((s, i) => (
                  <motion.li
                    key={s.code}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {s.currency === 'INR' ? '₹ ' : ''}
                        {s.code}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {s.displayName} · {s.digits} digits · contract {s.contractSize}
                        {s.lotSize && s.lotSize > 1 ? ` · lot ${s.lotSize}` : ''}
                      </p>
                    </div>
                    <Toggle
                      checked={s.visible}
                      pending={pendingCode === s.code}
                      onChange={(visible) => toggle.mutate({ code: s.code, visible })}
                    />
                  </motion.li>
                ))}
              </ul>
            </Card>
          );
        })
      )}

      <p className="px-1 text-[11px] text-text-muted">
        Hiding a symbol stops it from appearing in user quote lists. Open positions in that symbol stay open and continue to receive ticks — only new trades are blocked.
      </p>
    </section>
  );
}

function Toggle({
  checked,
  pending,
  onChange,
}: {
  checked: boolean;
  pending: boolean;
  onChange: (visible: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={pending}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
        checked
          ? 'border-bull/30 bg-bull/10 text-bull'
          : 'border-border bg-bg-elevated text-text-muted hover:text-text',
        pending && 'opacity-60',
      )}
    >
      {checked ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {checked ? 'Visible' : 'Hidden'}
    </button>
  );
}
