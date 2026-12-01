import type { ReactNode } from 'react';
import { PackageOpen, Sparkles, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon: Icon, action, className }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center',
        className
      )}
    >
      {Icon && (
        <span className="empty-state-icon mb-4 flex size-11 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon aria-hidden="true" className="size-5" />
        </span>
      )}
      <div className="nb-empty-illustration hidden" aria-hidden="true">
        <span className="nb-empty-sparkle nb-empty-sparkle-one"><Sparkles className="size-4" /></span>
        <PackageOpen className="size-10" strokeWidth={1.5} />
        <span className="nb-empty-sparkle nb-empty-sparkle-two"><Sparkles className="size-3" /></span>
      </div>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
