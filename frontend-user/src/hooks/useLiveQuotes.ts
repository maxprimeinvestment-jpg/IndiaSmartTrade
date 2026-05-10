'use client';

import { useEffect, useRef, useState } from 'react';
import type { Quote } from '@shared/market';
import { getSocket } from '@/lib/socket';

/**
 * Subscribes to the realtime quote stream and keeps a Map<symbol, Quote> in state.
 * Throttles state updates to avoid React re-render storms.
 */
export function useLiveQuotes() {
  const [quotes, setQuotes] = useState<Map<string, Quote>>(new Map());
  const buffer = useRef<Map<string, Quote>>(new Map());

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const flush = () => {
      if (buffer.current.size === 0) return;
      const next = new Map(buffer.current);
      buffer.current.clear();
      setQuotes((prev) => {
        const merged = new Map(prev);
        for (const [k, v] of next) merged.set(k, v);
        return merged;
      });
    };

    const onTick = (q: Quote) => {
      buffer.current.set(q.symbol, q);
    };
    const onBatch = (payload: { ticks: Quote[] }) => {
      for (const t of payload.ticks) buffer.current.set(t.symbol, t);
      flush();
    };

    socket.on('quote:tick', onTick);
    socket.on('quote:batch', onBatch);
    const interval = setInterval(flush, 250);

    return () => {
      socket.off('quote:tick', onTick);
      socket.off('quote:batch', onBatch);
      clearInterval(interval);
    };
  }, []);

  return quotes;
}
