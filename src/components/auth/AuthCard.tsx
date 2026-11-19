import type { FormEventHandler, ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';

interface AuthCardProps {
  eyebrow: string;
  title: string;
  description?: string;
  error?: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  footer?: ReactNode;
  children: ReactNode;
}

/** Card shell shared by every sign-in and registration form. */
export function AuthCard({ eyebrow, title, description, error, onSubmit, footer, children }: AuthCardProps) {
  return (
    <form onSubmit={onSubmit} className="w-full max-w-md space-y-5 rounded-xl bg-white p-8 shadow-sm">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-brand">{eyebrow}</p>
        <h1 className="mt-3 text-2xl font-semibold text-ink">{title}</h1>
        {description && <p className="mt-2 text-sm text-ink-subtle">{description}</p>}
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {children}
      {footer && <p className="text-sm text-ink-subtle">{footer}</p>}
    </form>
  );
}
