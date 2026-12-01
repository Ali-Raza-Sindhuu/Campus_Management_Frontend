import type { ReactNode } from 'react';
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastVariant = 'success' | 'info' | 'warning' | 'danger' | 'error';

interface ToastProps {
  title: string;
  description?: string;
  variant?: ToastVariant;
  onClose?: () => void;
  action?: ReactNode;
  className?: string;
}

const toastVariants: Record<ToastVariant, { icon: typeof CheckCircle2; classes: string }> = {
  success: { icon: CheckCircle2, classes: 'border-success/30 bg-success-soft text-success' },
  info: { icon: Info, classes: 'border-info/30 bg-info-soft text-info' },
  warning: { icon: TriangleAlert, classes: 'border-warning/30 bg-warning-soft text-warning' },
  danger: { icon: XCircle, classes: 'border-danger/30 bg-danger-soft text-danger' },
  error: { icon: XCircle, classes: 'border-danger/30 bg-danger-soft text-danger' },
};

export function Toast({
  title,
  description,
  variant = 'info',
  onClose,
  action,
  className,
}: ToastProps) {
  const { icon: Icon, classes } = toastVariants[variant];
  return (
    <div
      role="status"
      className={cn('flex items-start gap-3 rounded-xl border p-4 shadow-lg', classes, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {description && <p className="mt-1 text-sm opacity-90">{description}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
