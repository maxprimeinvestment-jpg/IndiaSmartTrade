'use client';

import { cn } from '@/lib/cn';

type Option<V extends string> = { value: V; label: string; count?: number };

export function StatusFilter<V extends string>({
  value,
  options,
  onChange,
}: {
  value: V;
  options: readonly Option<V>[];
  onChange: (next: V) => void;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-border bg-bg-surface p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
              active
                ? 'bg-bg-elevated text-text shadow-card'
                : 'text-text-muted hover:text-text',
            )}
          >
            {opt.label}
            {typeof opt.count === 'number' && (
              <span
                className={cn(
                  'min-w-[18px] rounded-full px-1.5 text-center text-[10px] font-bold',
                  active ? 'bg-brand text-white' : 'bg-bg-elevated text-text-muted',
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
