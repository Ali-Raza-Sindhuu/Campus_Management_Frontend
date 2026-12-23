import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BarChart3, Check, CircleDashed } from 'lucide-react';
import { ResponsiveContainer } from 'recharts';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { SegmentedControl, Skeleton } from '@/shared/ui';
import { CountUp, Reveal } from './Vivid';

/*
 * Module overview kit — docs/13 §2. EVERY module overview page (Academics, Admissions, HR, …) is built
 * from these parts and in this order, so the pages differ only in their data:
 *
 *   <OverviewPage>
 *     <Masthead …/>            module identity, lede, headline facts, one focus card  (no breadcrumb)
 *     <MetricRow items …/>     exactly four comparable numbers
 *     <OverviewGrid>           primary panel (2/3) + support panel (1/3)
 *     <OverviewGrid split>     two equal panels
 *
 * Radius is fixed here: sections 16 px, tiles inside them 12 px. Charts share one theme (`chartAxis`,
 * `chartGrid`, <OverviewTooltip/>, SERIES) drawn from tokens, so every chart in the portal reads the
 * same and follows the dark theme. No page may restyle these.
 */

export const OverviewPage = ({ children }) => <div className="space-y-5">{children}</div>;

/** Section radius (16 px) and the tile radius inside a section (12 px). */
const card = 'rounded-2xl border border-ink-200 bg-white shadow-xs';

/**
 * Masthead — the page's one identity block. `facts` are the module's headline counts; `aside` is the
 * single thing the person most needs to see on arriving (current term, open cycle, posture ring).
 * There is deliberately no breadcrumb: the sidebar and the module header card already say where you are.
 */
export function Masthead({ icon: Icon, title, lede, facts = [], aside, actions }) {
  return (
    <Reveal>
      <section className={cn(card, 'p-5 sm:p-6')}>
        {/* Title and the module's own controls share the full width, so a long control group never
            squeezes into the left column or pushes the lede down. */}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <h1 className="flex items-center gap-3 font-display text-[26px] font-semibold leading-tight tracking-tight text-ink-900">
            {Icon && (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="size-5" aria-hidden="true" />
              </span>
            )}
            {title}
          </h1>
          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
        <div className={cn('mt-4 grid gap-6', aside && 'lg:grid-cols-[1.4fr_1fr] lg:items-start')}>
          <div className="min-w-0">
            {lede && <p className="max-w-xl text-sm leading-relaxed text-ink-600">{lede}</p>}
            {facts.length > 0 && (
              <dl className={cn('grid max-w-lg gap-3', facts.length >= 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2', lede && 'mt-5')}>
                {facts.map((fact) => (
                  <div key={fact.label} className="rounded-xl bg-ink-50 px-4 py-3">
                    <dt className="text-xs font-medium text-ink-500">{fact.label}</dt>
                    <dd className="mt-1 font-display text-xl font-semibold text-ink-900">
                      {typeof fact.value === 'number' ? <CountUp value={fact.value} /> : fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {aside}
        </div>
      </section>
    </Reveal>
  );
}

/** The focus card that sits on the right of the masthead. */
export const FocusCard = ({ children, className }) => (
  <div className={cn('rounded-xl bg-ink-50 p-5', className)}>{children}</div>
);

/**
 * Metric row — four comparable numbers, same card, same order of information:
 * label · icon · value · footer. `to` makes the whole card the way into that list.
 */
export function MetricRow({ items }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, index) => (
        <Reveal key={item.label} index={index + 1}>
          <MetricCard {...item} />
        </Reveal>
      ))}
    </div>
  );
}

function MetricCard({ label, value, footer, icon: Icon, visual, to, trend }) {
  const body = (
    <div className={cn(card, 'group flex h-full flex-col p-5 transition hover:border-ink-300')}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-500">{label}</p>
        {Icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Icon className="size-[18px]" aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="font-display text-[30px] font-semibold leading-none tracking-tight text-ink-900">
          {typeof value === 'number' ? <CountUp value={value} /> : value}
        </p>
        {visual && <div className="h-10 w-20 shrink-0" aria-hidden="true">{visual}</div>}
      </div>
      <p className="mt-auto flex items-center gap-1.5 pt-4 text-[13px] text-ink-500">
        {trend != null && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-ink-100 px-1.5 py-0.5 text-xs font-semibold text-ink-700">
            <ArrowUpRight className="size-3.5" aria-hidden="true" />{trend}
          </span>
        )}
        {footer}
      </p>
    </div>
  );
  return to ? <Link to={to} className="block h-full rounded-2xl focus-visible:shadow-focus focus-visible:outline-none">{body}</Link> : body;
}

/** Panel — the one container for every block below the metric row. */
export function OverviewPanel({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn(card, 'flex h-full flex-col', className)}>
      <header className="flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
        </div>
        {action}
      </header>
      <div className={cn('flex-1 p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** `split` = two equal columns; default = primary (2/3) + support (1/3). */
export const OverviewGrid = ({ split, children }) => (
  <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-5', split ? 'lg:grid-cols-2' : 'xl:grid-cols-3')}>{children}</div>
);
export const Primary = ({ children }) => <Reveal className="xl:col-span-2">{children}</Reveal>;
export const Support = ({ children }) => <Reveal index={1}>{children}</Reveal>;

/* ── Charts: one theme for the whole portal ─────────────────────────────────────────────── */

/** Series colours: crimson leads, slate supports (docs/10 §2.2 "one red"). */
export const SERIES = ['var(--color-brand-600)', 'var(--color-ink-300)', 'var(--color-brand-400)', 'var(--color-ink-500)', 'var(--color-ink-200)'];

/**
 * The time-window control for a panel whose data is drawn over a period. It lives in the panel header,
 * beside the data it redraws — never in the page heading, where it would claim to filter the whole page.
 */
export const PeriodFilter = ({ items, value, onChange, label = 'Period' }) => (
  <SegmentedControl label={label} size="sm" items={items} value={value} onChange={onChange} className="shrink-0" />
);

/** Composition ramp: crimson for the biggest part, fading through brand tints into slate. */
export const RAMP = ['var(--color-brand-600)', 'var(--color-brand-400)', 'var(--color-brand-200)', 'var(--color-ink-400)', 'var(--color-ink-300)', 'var(--color-ink-200)'];

export const chartAxis = { tick: { fontSize: 11.5, fill: 'var(--color-ink-500)' }, axisLine: false, tickLine: false };
export const chartGrid = { strokeDasharray: '3 3', vertical: false, stroke: 'var(--color-ink-200)' };
export const chartCursor = { fill: 'var(--color-ink-100)' };
export const BAR_RADIUS = [6, 6, 0, 0];
export const BAR_RADIUS_H = [0, 6, 6, 0];

export function OverviewTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs shadow-raised">
      {label != null && label !== '' && <p className="mb-1 font-semibold text-ink-900">{labelFormatter ? labelFormatter(label) : label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 text-ink-700">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: entry.color }} aria-hidden="true" />{entry.name}
          </span>
          <strong className="font-semibold tabular-nums text-ink-900">{formatNumber(entry.value)}</strong>
        </div>
      ))}
    </div>
  );
}

/** A chart in a panel, with its own loading and empty states so a quiet period reads as quiet, not broken. */
export function ChartPanel({ title, description, action, height = 260, loading, empty, emptyText, className, children }) {
  return (
    <OverviewPanel title={title} description={description} action={action} className={className} bodyClassName="p-5">
      <div style={{ height }}>
        {loading ? <Skeleton className="size-full rounded-xl" />
          : empty ? (
            <div className="flex size-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-ink-200 text-center">
              <BarChart3 className="size-6 text-ink-300" aria-hidden="true" />
              <p className="text-sm text-ink-500">{emptyText}</p>
            </div>
          ) : <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>}
      </div>
    </OverviewPanel>
  );
}

/* ── Shared list shapes ─────────────────────────────────────────────────────────────────── */

/**
 * Ranked rows — the ONE way an overview shows "how much of X sits in each Y". Rows read left to right:
 * name and value on one line, the bar under it carrying the comparison, an optional detail line below.
 * A zero draws no bar — a stub would read as "a little", which is not what zero means.
 */
export function RankedList({ items, empty = 'Nothing to show yet.', valueLabel }) {
  if (!items?.length) return <p className="py-8 text-center text-sm text-ink-500">{empty}</p>;
  const max = Math.max(1, ...items.map((item) => Number(item.value) || 0));
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-sm text-ink-800">{item.label}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
              {formatNumber(item.value)}{valueLabel && <span className="ml-1 text-xs font-normal text-ink-500">{valueLabel}</span>}
            </span>
          </div>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
            <span className="block h-full rounded-full bg-brand-600 transition-[width] duration-500" style={{ width: `${((Number(item.value) || 0) / max) * 100}%` }} />
          </span>
          {item.hint && <span className="mt-1 block text-xs text-ink-500">{item.hint}</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * The standard distribution block: ranked rows with the measures to rank by as buttons in the panel
 * header. One `measure` = { value, label, valueLabel?, rows(): [{ label, value, hint? }] }. With a
 * single measure the buttons are not drawn. Replaces the old grouped column charts, which forced the
 * reader to decode a legend before they could compare two faculties.
 */
export function RankedPanel({ title, description, measures, empty, className, action }) {
  const [measure, setMeasure] = useState(measures[0].value);
  const active = measures.find((item) => item.value === measure) ?? measures[0];
  const rows = [...active.rows()].sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0));
  return (
    <OverviewPanel
      title={title}
      description={description}
      className={className}
      action={(measures.length > 1 || action) && (
        <div className="flex shrink-0 items-center gap-2">
          {measures.length > 1 && (
            <SegmentedControl
              label={`${title} measure`}
              size="sm"
              items={measures.map(({ value, label }) => ({ value, label }))}
              value={measure}
              onChange={setMeasure}
            />
          )}
          {action}
        </div>
      )}
    >
      <RankedList items={rows} valueLabel={active.valueLabel} empty={empty} />
    </OverviewPanel>
  );
}

/**
 * Composition — one bar read left to right showing how a whole splits, with the parts listed under it.
 * Used where the question is "what is this made of", not "which is biggest" (that is RankedPanel).
 */
export function MixBar({ parts, total, unit = '' }) {
  const sum = total ?? parts.reduce((acc, part) => acc + (Number(part.value) || 0), 0);
  if (!sum) return <p className="py-8 text-center text-sm text-ink-500">Nothing to show yet.</p>;
  // Largest first, shaded along one ramp, so the bar reads big-to-small from the left instead of
  // asking the reader to match arbitrary colours against a legend.
  const ordered = [...parts].sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0));
  const share = (value) => ((Number(value) || 0) / sum) * 100;
  return (
    <div>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-ink-100" role="img"
        aria-label={ordered.map((part) => `${part.label}: ${part.value}`).join(', ')}>
        {ordered.map((part, index) => (
          <span key={part.label} className="h-full first:rounded-l-full last:rounded-r-full transition-[width] duration-500"
            style={{ width: `${share(part.value)}%`, background: RAMP[Math.min(index, RAMP.length - 1)] }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {ordered.map((part, index) => (
          <li key={part.label} className="flex items-baseline gap-3">
            <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: RAMP[Math.min(index, RAMP.length - 1)] }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-sm text-ink-800">{part.label}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">{formatNumber(part.value)}</span>
            <span className="w-11 shrink-0 text-right text-xs tabular-nums text-ink-500">{Math.round(share(part.value))}%</span>
          </li>
        ))}
      </ul>
      {unit && <p className="mt-3 border-t border-ink-100 pt-3 text-xs text-ink-500">{formatNumber(sum)} {unit} in total</p>}
    </div>
  );
}

/** Readiness / checklist rows: done, outstanding, or not built yet. */
export function Checklist({ items }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label} className="flex gap-3">
          <span className={cn('mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full',
            item.done ? 'bg-success-50 text-success-700 ring-1 ring-success-200' : item.pending ? 'text-ink-300' : 'bg-danger-50 text-danger-700 ring-1 ring-danger-200')}>
            {item.done ? <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" /> : <CircleDashed className="size-4" aria-hidden="true" />}
          </span>
          <span className="min-w-0">
            <span className={cn('block text-sm font-medium', item.pending ? 'text-ink-500' : 'text-ink-900')}>
              {item.label}
              <span className="sr-only">{item.done ? ' — done' : item.pending ? ' — not built yet' : ' — needs action'}</span>
            </span>
            {item.detail && <span className="block text-xs text-ink-500">{item.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The shared loading state for any module overview. */
export const OverviewSkeleton = ({ label = 'Loading overview' }) => (
  <div className="space-y-5" aria-busy="true" aria-label={label}>
    <Skeleton className="h-56 rounded-2xl" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-36 rounded-2xl" />)}</div>
    <div className="grid gap-5 xl:grid-cols-3"><Skeleton className="h-80 rounded-2xl xl:col-span-2" /><Skeleton className="h-80 rounded-2xl" /></div>
  </div>
);
