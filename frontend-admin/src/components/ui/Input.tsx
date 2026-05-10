import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  helper?: string;
  error?: string;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helper, error, leftAddon, rightAddon, className, id, ...props },
  ref,
) {
  const inputId = id ?? props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-text-muted">
          {label}
        </label>
      )}
      <div
        className={cn(
          'flex items-center rounded-xl border bg-bg-surface px-3 transition-colors',
          error
            ? 'border-bear focus-within:border-bear focus-within:ring-1 focus-within:ring-bear'
            : 'border-border focus-within:border-brand focus-within:ring-1 focus-within:ring-brand',
        )}
      >
        {leftAddon && <span className="mr-2 text-text-muted">{leftAddon}</span>}
        <input
          id={inputId}
          ref={ref}
          className={cn(
            'h-11 flex-1 bg-transparent text-sm text-text placeholder:text-text-muted/60 focus:outline-none',
            className,
          )}
          {...props}
        />
        {rightAddon && <span className="ml-2 text-text-muted">{rightAddon}</span>}
      </div>
      {(error || helper) && (
        <p className={cn('text-xs', error ? 'text-bear' : 'text-text-muted')}>
          {error ?? helper}
        </p>
      )}
    </div>
  );
});
