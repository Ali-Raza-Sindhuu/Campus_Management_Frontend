import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';


/** StatCard (KPI) — docs/10 §5.3: label · value (tabular) · delta chip · icon tile. */
export function StatCard({ label, value, icon: Icon, delta, deltaLabel, hint, compact = false, className }) {
  const up = typeof delta === 'number' && delta >= 0;
  const formattedValue = typeof value === 'number' ? formatNumber(value) : value;

  if (compact) {
    return (
      <div
        className={cn(
          'flex min-h-[88px] items-center gap-4 rounded-2xl border border-ink-200 bg-white px-5 py-4',
          className,
        )}
      >
        {Icon && (
          <span className={"flex size-11 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-600"}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-ink-500">{label}</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums leading-tight text-ink-900">
            {formattedValue}
          </p>
        </div>
        {hint ? (
          <span className="shrink-0 rounded-md bg-ink-50 px-2.5 py-1 text-xs font-medium text-ink-600">
            {hint}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn('stat-card group p-5 short:p-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-500">{label}</p>
        {Icon && <span className={"stat-icon shrink-0"}><Icon className="size-5" aria-hidden="true" /></span>}
      </div>
      <p className="mt-1.5 font-display text-[28px] font-semibold tabular-nums leading-tight text-ink-900">{formattedValue}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-ink-500">
        {typeof delta === 'number' && (
          <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold', up ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700')}>
            {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}
            {Math.abs(delta)}
          </span>
        )}
        {deltaLabel && <span>{deltaLabel}</span>}
        {hint && <span>{hint}</span>}
      </div>
    </div>
  );
}
