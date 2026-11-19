import { cn } from '@/lib/utils';
import type { Tone } from './types';
import { toneBar } from './toneClasses';

interface ProgressBarProps {
  /** 0-100 */
  value: number;
  tone?: Tone;
  showLabel?: boolean;
  className?: string;
}

/** The thin coral progress track used in the "Progress" column of the
 * reference table (e.g. shipment/application completion). */
export function ProgressBar({
  value,
  tone = 'primary',
  showLabel = true,
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-neutral-soft">
        <div
          className={cn('h-full rounded-full', toneBar[tone])}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && <span className="text-xs font-semibold text-ink-subtle">{clamped}%</span>}
    </div>
  );
}
