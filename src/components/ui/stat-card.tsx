import type { LucideIcon } from 'lucide-react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from './card';

type StatTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatCardProps {
  id?: string;
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: StatTone;
  trend?: { direction: 'up' | 'down'; value: string; caption?: string };
  className?: string;
}

const toneClasses: Record<StatTone, { background: string; foreground: string }> = {
  primary: { background: 'bg-primary-soft', foreground: 'text-primary' },
  success: { background: 'bg-success-soft', foreground: 'text-success' },
  warning: { background: 'bg-warning-soft', foreground: 'text-warning' },
  danger: { background: 'bg-danger-soft', foreground: 'text-danger' },
  info: { background: 'bg-info-soft', foreground: 'text-info' },
  neutral: { background: 'bg-neutral-soft', foreground: 'text-neutral' },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  trend,
  className,
}: StatCardProps) {
  const colors = toneClasses[tone];
  return (
    <Card className={cn('min-w-[180px] flex-1 shadow-none', className)}>
      <CardContent className="p-4 pt-4">
        <div className="flex items-start justify-between">
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-lg',
              colors.background,
              colors.foreground
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
          </span>
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 text-xs font-semibold',
                trend.direction === 'up' ? 'text-success' : 'text-danger'
              )}
            >
              {trend.direction === 'up' ? (
                <ArrowUp className="size-3" />
              ) : (
                <ArrowDown className="size-3" />
              )}
              {trend.value}
            </span>
          )}
        </div>
        <p className="mt-3 text-xs font-medium text-ink-muted">{label}</p>
        <p className="mt-1 text-xl font-bold text-ink">{value}</p>
        {trend?.caption && <p className="mt-0.5 text-xs text-ink-muted">{trend.caption}</p>}
      </CardContent>
    </Card>
  );
}
