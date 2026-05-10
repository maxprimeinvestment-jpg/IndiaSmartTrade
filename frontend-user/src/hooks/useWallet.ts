'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { WalletUpdate } from '@shared/wallet';
import { api } from '@/lib/api';
import { getSocket } from '@/lib/socket';

type WalletSnapshot = {
  userId: string;
  balance: number;
  marginUsed: number;
  equity: number;
  freeMargin: number;
  unrealizedPnl: number;
  marginLevel: number | null;
  updatedAt: string;
};

export function useWallet() {
  const qc = useQueryClient();
  const query = useQuery<WalletSnapshot>({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data } = await api.get<WalletSnapshot>('/wallet');
      return data;
    },
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onUpdate = (u: WalletUpdate) => {
      qc.setQueryData<WalletSnapshot | undefined>(['wallet'], (prev) =>
        prev
          ? {
              ...prev,
              balance: u.balance,
              equity: u.equity,
              freeMargin: u.freeMargin,
              marginLevel: u.marginLevel,
              updatedAt: new Date().toISOString(),
            }
          : prev,
      );
    };
    socket.on('wallet:updated', onUpdate);
    return () => {
      socket.off('wallet:updated', onUpdate);
    };
  }, [qc]);

  return query;
}
