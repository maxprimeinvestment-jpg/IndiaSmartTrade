'use client';

import { motion } from 'framer-motion';
import { LogOut, Mail, Phone, ShieldCheck, User2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Card, CardBody, Skeleton } from '@/components/ui';
import { useWallet } from '@/hooks/useWallet';
import { useAuthStore } from '@/store/auth';
import { disconnectSocket } from '@/lib/socket';
import { api } from '@/lib/api';

export default function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const wallet = useWallet();
  const [signingOut, setSigningOut] = useState(false);

  async function logout() {
    setSigningOut(true);
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch {
      /* ignore */
    } finally {
      disconnectSocket();
      clearAuth();
      router.replace('/login');
    }
  }

  const initials =
    user?.fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase())
      .join('') ?? '·';

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <p className="text-xs text-text-muted">Account, balance & preferences.</p>
      </header>

      {/* Hero card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-3xl border border-border bg-bg-surface"
      >
        <div className="relative bg-brand-gradient p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/20 text-2xl font-bold backdrop-blur">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{user?.fullName ?? '—'}</p>
              <p className="truncate text-xs opacity-80">{user?.email}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase backdrop-blur">
              <ShieldCheck className="h-3 w-3" />
              {user?.role}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase backdrop-blur">
              {user?.status}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-border-subtle border-t border-border-subtle">
          <Stat label="Balance" value={wallet.data?.balance} loading={wallet.isLoading} />
          <Stat label="Used" value={wallet.data?.marginUsed} loading={wallet.isLoading} />
          <Stat label="Free" value={wallet.data?.freeMargin} loading={wallet.isLoading} />
        </div>
      </motion.div>

      <Card>
        <CardBody className="space-y-3">
          <Row icon={User2} label="Full name" value={user?.fullName} />
          <Row icon={Mail} label="Email" value={user?.email} />
          <Row icon={Phone} label="Phone" value={user?.phone ?? '—'} />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-2 text-sm">
          <Detail label="Equity" value={fmt(wallet.data?.equity)} />
          <Detail
            label="Margin level"
            value={
              wallet.data?.marginLevel != null ? `${wallet.data.marginLevel.toFixed(1)}%` : '∞'
            }
          />
        </CardBody>
      </Card>

      <Button
        variant="secondary"
        onClick={logout}
        loading={signingOut}
        fullWidth
        leftIcon={<LogOut className="h-4 w-4" />}
        className="text-bear hover:text-bear"
      >
        Sign out
      </Button>
    </section>
  );
}

function Stat({
  label,
  value,
  loading,
}: {
  label: string;
  value: number | undefined;
  loading: boolean;
}) {
  return (
    <div className="px-3 py-3 text-center">
      <p className="text-[10px] uppercase tracking-wide text-text-muted">{label}</p>
      {loading ? (
        <Skeleton className="mx-auto mt-1 h-4 w-12" />
      ) : (
        <p className="mt-1 font-mono text-sm font-bold tabular-nums">
          {value != null
            ? value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : '—'}
        </p>
      )}
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User2;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-bg-elevated text-text-muted">
        <Icon className="h-4 w-4" />
      </span>
      <div className="flex-1">
        <p className="text-[10px] uppercase tracking-wide text-text-muted">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-muted">{label}</span>
      <span className="font-mono tabular-nums">{value}</span>
    </div>
  );
}

function fmt(n: number | undefined): string {
  return n == null
    ? '—'
    : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
