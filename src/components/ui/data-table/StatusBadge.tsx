import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { Tone } from './types';
import { toneDot, toneText } from './toneClasses';

interface StatusBadgeProps {
  label: string;
  tone?: Tone;
  /** 'dot' is a plain dot and label; 'pill' adds a dot to a soft chip;
   * 'soft' renders a label-only soft chip for admission status tables.
   * 'tag' is a small outlined uppercase chip (OPEN, HOT, QUALIFIED...). */
  variant?: 'dot' | 'pill' | 'soft' | 'tag';
  className?: string;
}

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-neutral-soft text-neutral',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
  primary: 'bg-primary-soft text-primary',
};

export function StatusBadge({
  label,
  tone = 'neutral',
  variant = 'dot',
  className,
}: StatusBadgeProps) {
  if (variant === 'pill') {
    return (
      <Badge variant={tone} className={cn('gap-1.5', className)}>
        <span className={cn('size-1.5 rounded-full', toneDot[tone])} />
        {label}
      </Badge>
    );
  }
  if (variant === 'tag') {
    return (
      <span
        className={cn(
          'inline-flex items-center whitespace-nowrap rounded-md border border-current/25 bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
          toneText[tone],
          className
        )}
      >
        {label}
      </span>
    );
  }
  if (variant === 'soft') {
    return <span className={cn('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold', toneClasses[tone], className)}>{label}</span>;
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium text-ink',
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', toneDot[tone])} />
      {label}
    </span>
  );
}
