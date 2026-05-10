'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Buffers the last `length` values of a number, so we can render
 * a sparkline of recent prices without hitting the OHLC endpoint.
 */
export function usePriceHistory(value: number | undefined, length = 24): number[] {
  const [history, setHistory] = useState<number[]>([]);
  const lastValue = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (value == null) return;
    if (value === lastValue.current) return;
    lastValue.current = value;
    setHistory((prev) => {
      const next = [...prev, value];
      if (next.length > length) next.splice(0, next.length - length);
      return next;
    });
  }, [value, length]);

  return history;
}
