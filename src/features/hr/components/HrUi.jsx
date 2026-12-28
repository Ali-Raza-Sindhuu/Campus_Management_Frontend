import { PageLink } from '@/shared/ui/PageLink';
import { Check } from 'lucide-react';
import { Card, Dialog } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { humanize, formatMoney } from '@/shared/lib/format';

/** Shared HR building blocks (docs/13 §11.0). Tokens only; no page-specific colours. */

export const initials = (name = '') => name.replace(/^(Prof\.|Dr\.|Engr\.)\s*/g, '').replace(/^(Prof\.|Dr\.|Engr\.)\s*/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function Avatar({ name, size = 'md', className }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700 ring-1 ring-inset ring-brand-100',
      size === 'lg' ? 'size-16 text-xl' : size === 'sm' ? 'size-7 text-[11px]' : 'size-9 text-[13px]', className)}>
      {initials(name)}
    </span>
  );
}

/** Avatar + name + employee number; links to the profile (A-704) when `id` is given. */
export function EmployeeCell({ id, name, no, hint }) {
  const body = (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={name} />
      <span className="min-w-0">
        <span className="block truncate font-medium text-ink-900">{name}</span>
        <span className="block truncate font-mono text-[11.5px] text-ink-500">{no}{hint ? <span className="font-sans"> · {hint}</span> : null}</span>
      </span>
    </span>
  );
  return id ? <PageLink can="hr.employees.view" plainClassName="block" to={`/admin/hr/employees/${id}`} className="block rounded-md hover:[&_span.font-medium]:text-brand-700 focus-visible:shadow-focus focus-visible:outline-none">{body}</PageLink> : body;
}

export const rupees = (value) => (value === null || value === undefined || value === '' ? '—' : formatMoney(Math.round(Number(value))));
export const typeLabel = (value) => ({ tenure_track: 'Tenure track', daily_wage: 'Daily wage', fixed_term: 'Fixed term', non_teaching: 'Non-teaching' }[value] ?? humanize(value));

/** Summary tile: label, big value, small foot line. */
export function Tile({ label, value, foot, icon: Icon, tone = 'default' }) {
  return (
    <div className="stat-card p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] text-ink-500">{label}</p>
        {Icon && <Icon className={cn('size-4 shrink-0', tone === 'warn' ? 'text-warning-700' : 'text-brand-600')} aria-hidden="true" />}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-ink-900">{value}</p>
      {foot && <p className="mt-1 text-[12.5px] text-ink-500">{foot}</p>}
    </div>
  );
}

/** Horizontal lifecycle stepper (payroll run, separation). `current` is the index of the reached step. */
export function Stepper({ steps, current, label = 'Progress' }) {
  return (
    <ol aria-label={label} className="flex flex-wrap items-center gap-x-2 gap-y-3">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step} className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span className={cn('flex size-6 items-center justify-center rounded-full border text-[11.5px] font-semibold tabular-nums',
              done ? 'border-brand-600 bg-brand-600 text-night-0' : active ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-ink-300 bg-white text-ink-400')}>
              {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn('text-[13px]', active ? 'font-semibold text-ink-900' : done ? 'text-ink-700' : 'text-ink-400')}>{step}</span>
            {index < steps.length - 1 && <span className={cn('mx-1 h-px w-8', done ? 'bg-brand-600' : 'bg-ink-200')} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

/** Thin progress bar with a percentage label. */
export function Progress({ value, label }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="flex items-center justify-between text-[12px] text-ink-500"><span>{label}</span><span className="font-semibold tabular-nums text-ink-700">{pct}%</span></div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={cn('h-full rounded-full', pct === 100 ? 'bg-success-700' : 'bg-brand-600')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Titled white section used on HR detail pages. */
export function Section({ title, description, action, children, className, bodyClassName }) {
  return (
    <Card className={cn('overflow-hidden', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
          <div className="min-w-0"><h3 className="text-[14.5px] font-semibold text-ink-900">{title}</h3>{description && <p className="mt-0.5 text-[12.5px] text-ink-500">{description}</p>}</div>
          {action}
        </header>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </Card>
  );
}

/** Local calendar date (not UTC), so the HR office in Pakistan sees the right day around midnight. */
const localIso = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString(); };
export const today = () => localIso().slice(0, 10);
export const thisMonth = () => localIso().slice(0, 7);

/** Dialog with an action row under its body (the shared Dialog has none). */
export function ActionDialog({ footer, children, ...props }) {
  return (
    <Dialog {...props}>
      {children}
      {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
    </Dialog>
  );
}
