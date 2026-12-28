import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BarChart3, Check, CircleDashed } from 'lucide-react';
import { ResponsiveContainer } from 'recharts';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { Masthead as PhotoMasthead, SegmentedControl, Skeleton } from '@/shared/ui';
import { CountUp } from './Vivid';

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

export const OverviewPage = ({ children }) => <div className="space-y-4">{children}</div>;

/** Section radius (16 px) and the tile radius inside a section (12 px). */
const card = 'rounded-2xl border border-ink-200 bg-white';

/**
 * Masthead — the page's one identity block (docs/10 §12.3). `facts` are the module's headline counts; `aside` is the
 * single thing the person most needs to see on arriving (current term, open cycle, who is in today).
 */
export function Masthead({ title, photo, facts, aside, actions }) {
  const head = <PhotoMasthead title={title} photo={photo} actions={actions} facts={facts?.map((fact) => ({ ...fact, value: typeof fact.value === 'number' ? <CountUp value={fact.value} /> : fact.value }))} />;
  return aside ? <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">{head}{aside}</div> : head;
}

/** The focus card that sits on the right of the masthead. */
export const FocusCard = ({ children, className }) => <div className={cn(card, 'p-5 short:p-4', className)}>{children}</div>;

/** Metric row — four comparable numbers, one card each: label, value, one small fact. `to` opens that list. */
export const MetricRow = ({ items }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{items.map((item) => <MetricCard key={item.label} {...item} />)}</div>
);

function MetricCard({ label, value, footer, icon: Icon, to }) {
  const body = (
    <div className="stat-card flex h-full flex-col px-5 py-4 short:py-3.5">
      <p className="flex items-center justify-between gap-3 text-[13px] text-ink-500">{label}{Icon && <Icon className="stat-icon size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />}</p>
      <p className="mt-1 font-display text-[28px] font-semibold leading-9 tracking-tight tabular-nums text-ink-900">{typeof value === 'number' ? <CountUp value={value} /> : value}</p>
      {footer && <p className="mt-0.5 text-[12.5px] text-ink-500">{footer}</p>}
    </div>
  );
  return to ? <Link to={to} className="block h-full rounded-2xl focus-visible:shadow-focus focus-visible:outline-none">{body}</Link> : body;
}

/** Panel — the one container for every block below the metric row. */
export function OverviewPanel({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn(card, 'flex h-full flex-col', className)}>
      <header className="flex items-start justify-between gap-4 px-5 pt-4">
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
  <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-4', split ? 'lg:grid-cols-2' : 'xl:grid-cols-3')}>{children}</div>
);
export const Primary = ({ children }) => <div className="xl:col-span-2">{children}</div>;
export const Support = ({ children }) => <div>{children}</div>;

/* ── Charts: one theme for the whole portal ─────────────────────────────────────────────── */

/** Series colours: crimson leads, graphite and grey support (docs/10 §12.1). */
export const SERIES = ['var(--chart-key)', 'var(--color-ink-800)', 'var(--color-ink-400)', 'var(--color-ink-600)', 'var(--color-ink-300)'];

/**
 * The time-window control for a panel whose data is drawn over a period. It lives in the panel header,
 * beside the data it redraws — never in the page heading, where it would claim to filter the whole page.
 */
export const PeriodFilter = ({ items, value, onChange, label = 'Period' }) => (
  <SegmentedControl label={label} size="sm" items={items} value={value} onChange={onChange} className="shrink-0" />
);

/** Composition: crimson for the biggest part, then graphite into grey. */
export const RAMP = ['var(--chart-key)', 'var(--color-ink-800)', 'var(--color-ink-500)', 'var(--color-ink-400)', 'var(--color-ink-300)', 'var(--color-ink-200)'];

export const chartAxis = { tick: { fontSize: 11.5, fill: 'var(--color-ink-500)' }, axisLine: false, tickLine: false };
export const chartGrid = { vertical: false, stroke: 'var(--color-ink-200)' };
export const chartCursor = { fill: 'var(--color-ink-100)' };
export const BAR_RADIUS = [3, 3, 0, 0];
export const BAR_RADIUS_H = [0, 3, 3, 0];

export function OverviewTooltip({ active, payload, label, labelFormatter, format = formatNumber }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs shadow-raised">
      {label != null && label !== '' && <p className="mb-1 font-semibold text-ink-900">{labelFormatter ? labelFormatter(label) : label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 text-ink-700">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: entry.color }} aria-hidden="true" />{entry.name}
          </span>
          <strong className="font-semibold tabular-nums text-ink-900">{format(entry.value)}</strong>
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
export function RankedList({ items, empty = 'Nothing to show yet.', valueLabel, limit = 8, format = formatNumber }) {
  const [all, setAll] = useState(false);
  if (!items?.length) return <p className="py-8 text-center text-sm text-ink-500">{empty}</p>;
  const max = Math.max(1, ...items.map((item) => Number(item.value) || 0));
  const shown = all || items.length <= limit + 1 ? items : items.slice(0, limit);
  return (
    <>
    <ul className="space-y-3">
      {shown.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-sm text-ink-800">{item.label}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-900">
              {format(item.value)}{valueLabel && <span className="ml-1 text-xs font-normal text-ink-500">{valueLabel}</span>}
            </span>
          </div>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-ink-100" aria-hidden="true">
            <span className="block h-full rounded-full bg-[var(--chart-key)] transition-[width] duration-500" style={{ width: `${((Number(item.value) || 0) / max) * 100}%` }} />
          </span>
          {item.hint && <span className="mt-1 block text-xs text-ink-500">{item.hint}</span>}
        </li>
      ))}
    </ul>
    {shown.length < items.length && <button type="button" onClick={() => setAll(true)} className="mt-4 rounded text-[13px] font-medium text-brand-700 hover:underline focus-visible:shadow-focus focus-visible:outline-none">Show all {items.length}</button>}
    </>
  );
}

/**
 * The standard distribution block: ranked rows with the measures to rank by as buttons in the panel
 * header. One `measure` = { value, label, valueLabel?, rows(): [{ label, value, hint? }] }. With a
 * single measure the buttons are not drawn. Replaces the old grouped column charts, which forced the
 * reader to decode a legend before they could compare two faculties.
 */
export function RankedPanel({ title, description, measures, empty, className, action, limit }) {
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
      <RankedList items={rows} valueLabel={active.valueLabel} empty={empty} limit={limit} />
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
  <div className="space-y-4" aria-busy="true" aria-label={label}>
    <Skeleton className="h-36 rounded-2xl" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((n) => <Skeleton key={n} className="h-28 rounded-2xl" />)}</div>
    <div className="grid gap-5 xl:grid-cols-3"><Skeleton className="h-80 rounded-2xl xl:col-span-2" /><Skeleton className="h-80 rounded-2xl" /></div>
  </div>
);
