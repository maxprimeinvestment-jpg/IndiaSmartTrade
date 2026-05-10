'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

type Stats = {
  pendingDeposits: number;
  pendingWithdrawals: number;
  totalUsers: number;
  openPositions: number;
};

export function useDashboardStats() {
  return useQuery<Stats>({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => {
      const { data } = await api.get<Stats>('/admin/dashboard');
      return data;
    },
    refetchInterval: 10_000,
  });
}
