'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Spinner } from '@/components/ui';
import { useAdminAuthStore } from '@/store/auth';

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const isHydrated = useAdminAuthStore((s) => s.isHydrated);
  const user = useAdminAuthStore((s) => s.user);

  useEffect(() => {
    if (!isHydrated) return;
    if (!user) {
      router.replace('/login');
    }
  }, [isHydrated, user, router]);

  if (!isHydrated) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size={28} className="text-brand" />
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-2 text-center">
        <p className="text-lg font-semibold">Forbidden</p>
        <p className="text-sm text-text-muted">This account does not have admin access.</p>
      </div>
    );
  }

  return <>{children}</>;
}
