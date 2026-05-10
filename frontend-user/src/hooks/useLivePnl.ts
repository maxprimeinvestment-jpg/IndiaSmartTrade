'use client';

import { useEffect, useState } from 'react';
import type { PnlUpdate, Position } from '@shared/trade';
import { getSocket } from '@/lib/socket';

export function useLivePnl(initial: Position[]) {
  const [pnl, setPnl] = useState<Map<string, { unrealizedPnl: number; currentPrice: number }>>(new Map());

  useEffect(() => {
    setPnl(
      new Map(
        initial.map((p) => [
          p.id,
          { unrealizedPnl: p.unrealizedPnl, currentPrice: p.entryPrice },
        ]),
      ),
    );
  }, [initial]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onPnl = (u: PnlUpdate) => {
      setPnl((prev) => {
        const next = new Map(prev);
        next.set(u.positionId, { unrealizedPnl: u.unrealizedPnl, currentPrice: u.currentPrice });
        return next;
      });
    };
    socket.on('position:pnl_update', onPnl);
    return () => {
      socket.off('position:pnl_update', onPnl);
    };
  }, []);

  return pnl;
}
