import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'brand' | 'bull' | 'bear' | 'warn';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-bg-elevated text-text-muted',
  brand: 'bg-brand/15 text-brand',
  bull: 'bg-bull/15 text-bull',
  bear: 'bg-bear/15 text-bear',
  warn: 'bg-yellow-500/15 text-yellow-400',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
