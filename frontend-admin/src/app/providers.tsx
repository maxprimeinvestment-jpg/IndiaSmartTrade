'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import { useEffect, useState, type ReactNode } from 'react';
import { ToastProvider } from '@/components/ui';
import { createQueryClient } from '@/lib/queryClient';
import { readStoredRefresh, useAdminAuthStore } from '@/store/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function AuthHydrator({ children }: { children: ReactNode }) {
  const markHydrated = useAdminAuthStore((s) => s.markHydrated);
  const setAuth = useAdminAuthStore((s) => s.setAuth);

  useEffect(() => {
    const stored = readStoredRefresh();
    if (!stored) {
      markHydrated();
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken: stored });
        if (cancelled) return;
        setAuth({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      } catch {
        if (!cancelled) useAdminAuthStore.getState().clearAuth();
      } finally {
        if (!cancelled) markHydrated();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [markHydrated, setAuth]);

  return <>{children}</>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthHydrator>{children}</AuthHydrator>
      </ToastProvider>
    </QueryClientProvider>
  );
}
