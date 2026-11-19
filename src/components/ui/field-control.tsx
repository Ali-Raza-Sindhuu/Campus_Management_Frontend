import type { ReactNode } from 'react';

export interface FormControlFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  fieldClassName?: string;
}

interface FieldControlProps extends FormControlFieldProps {
  id: string;
  children: ReactNode;
}

export function FieldControl({
  id,
  label,
  hint,
  error,
  fieldClassName,
  children,
}: FieldControlProps) {
  if (!label && !hint && !error) return children;

  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={fieldClassName}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      {children}
      {hint && (
        <p id={hintId} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function fieldDescriptionIds(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
}
