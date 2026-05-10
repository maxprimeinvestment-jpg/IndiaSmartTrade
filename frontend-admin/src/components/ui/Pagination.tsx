import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

type PaginationProps = {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
};

export function Pagination({ page, limit, total, onPageChange, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 px-1 text-xs text-text-muted',
        className,
      )}
    >
      <span>
        {total === 0 ? (
          'No results'
        ) : (
          <>
            Showing <span className="font-mono text-text">{start}</span>–
            <span className="font-mono text-text">{end}</span> of{' '}
            <span className="font-mono text-text">{total}</span>
          </>
        )}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-bg-surface text-text-muted transition-colors hover:border-brand/40 hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 font-mono text-[11px]">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-bg-surface text-text-muted transition-colors hover:border-brand/40 hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
