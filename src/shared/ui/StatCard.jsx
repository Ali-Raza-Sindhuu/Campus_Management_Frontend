import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';

const tones = {
  brand: 'bg-brand-50 text-brand-600',
  teal: 'bg-[color-mix(in_srgb,var(--color-teal-600)_10%,white)] text-teal-600',
  indigo: 'bg-[color-mix(in_srgb,var(--color-indigo-600)_10%,white)] text-indigo-600',
  gold: 'bg-gold-100 text-gold-700',
  sky: 'bg-[color-mix(in_srgb,var(--color-sky-600)_10%,white)] text-sky-600',
};

/** StatCard (KPI) — docs/10 §5.3: label · value (tabular) · delta chip · icon tile. */
export function StatCard({ label, value, icon: Icon, tone = 'brand', delta, deltaLabel, hint, className }) {
  const up = typeof delta === 'number' && delta >= 0;
  return (
    <div className={cn('rounded-xl border border-ink-200 bg-white p-5 shadow-xs', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-500">{label}</p>
        {Icon && <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', tones[tone])}><Icon className="size-5" aria-hidden="true" /></span>}
      </div>
      <p className="-mt-2 font-display text-[28px] font-bold tabular-nums leading-tight text-ink-900">{typeof value === 'number' ? formatNumber(value) : value}</p>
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
