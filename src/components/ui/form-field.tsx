import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Label + control + optional hint/error. The control is nested inside the
 * <label>, so it is associated with its label without needing ids.
 */
export function FormField({ label, hint, error, className, children }: FormFieldProps) {
  return (
    <label className={cn('block space-y-1.5 text-sm', className)}>
      <span className="block text-xs font-semibold text-ink-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-subtle">{hint}</span>}
      {error && (
        <span role="alert" className="block text-xs text-danger">
          {error}
        </span>
      )}
    </label>
  );
}
