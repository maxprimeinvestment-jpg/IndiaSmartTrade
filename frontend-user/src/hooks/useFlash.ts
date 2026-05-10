'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Returns 'up' / 'down' / null based on whether `value` increased or decreased
 * since the last render. Resets to null after `duration` ms — perfect for
 * driving a 1-shot flash animation on price ticks.
 */
export function useFlash(value: number, duration = 600): 'up' | 'down' | null {
  const prev = useRef(value);
  const [state, setState] = useState<'up' | 'down' | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (value === prev.current) return;
    setState(value > prev.current ? 'up' : 'down');
    prev.current = value;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setState(null), duration);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [value, duration]);

  return state;
}
