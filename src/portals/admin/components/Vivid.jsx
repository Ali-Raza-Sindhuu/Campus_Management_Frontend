import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';

/* Energetic dashboard building blocks — docs/10 §2.7. Used only on dashboard-type admin pages. */

const ease = [0.22, 1, 0.36, 1];

/** Counts from 0 to `target` (ease-out cubic). Returns the final value at once under reduced motion. */
export function useCountUp(target, duration = 900) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce || typeof target !== 'number') { setValue(target); return undefined; }
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduce]);
  return value;
}

export function CountUp({ value, className }) {
  const current = useCountUp(value);
  return <span className={cn('tabular-nums', className)}>{formatNumber(current)}</span>;
}

/** Fade-up entrance with a small stagger. */
export function Reveal({ index = 0, className, children }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: index * 0.04, ease }}>
      {children}
    </motion.div>
  );
}

/**
 * KPI tile — v2.0 (docs/10 §5.3): white card, one crimson icon tile, big dark number, optional delta
 * and a tiny brand-coloured visual. The `gradient` prop is kept for compatibility but no longer adds colour.
 */
// eslint-disable-next-line no-unused-vars
export function GradientTile({ gradient, label, value, icon: Icon, footer, delta, deltaLabel, visual, to }) {
  const up = typeof delta === 'number' && delta >= 0;
  const body = (
    <div className="group relative flex h-full flex-col rounded-2xl border border-ink-200 bg-white p-5 shadow-xs transition duration-200 hover:border-ink-300 hover:shadow-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-ink-500">{label}</p>
        {Icon && <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon className="size-[18px]" aria-hidden="true" /></span>}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="font-display text-[30px] font-semibold leading-none tracking-tight text-ink-900">{typeof value === 'number' ? <CountUp value={value} /> : value}</p>
        {visual && <div className="h-10 w-24 shrink-0 text-brand-500" aria-hidden="true">{visual}</div>}
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-[13px] text-ink-500">
        {typeof delta === 'number' && (
          <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold', up ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700')}>
            {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}{Math.abs(delta)}
          </span>
        )}
        {deltaLabel && <span>{deltaLabel}</span>}
        {footer && <span>{footer}</span>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full rounded-2xl focus-visible:shadow-focus focus-visible:outline-none">{body}</Link> : body;
}

/** Circular progress (value 0–1). Colour follows `currentColor`. */
export function Ring({ value, size = 96, stroke = 10, trackClassName = 'text-white/20', className, label, children }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const reduce = useReducedMotion();
  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} stroke="currentColor" className={trackClassName} />
        <motion.circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} stroke="currentColor" strokeLinecap="round" strokeDasharray={circumference}
          initial={reduce ? false : { strokeDashoffset: circumference }} animate={{ strokeDashoffset: circumference * (1 - ratio) }} transition={{ duration: 1.1, ease }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Tiny white area sparkline for gradient tiles. */
export function Sparkline({ data }) {
  const id = useId();
  if (!data?.length) return null;
  const max = Math.max(1, ...data);
  const step = 100 / Math.max(1, data.length - 1);
  const points = data.map((value, index) => [index * step, 30 - (value / max) * 26]);
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-full w-full overflow-visible">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity="0.25" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L100,32 L0,32 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Tiny white bars for gradient tiles. */
export function MiniBars({ data }) {
  if (!data?.length) return null;
  const max = Math.max(1, ...data);
  return (
    <div className="flex h-full items-end justify-end gap-1">
      {data.map((value, index) => <span key={index} className="w-2.5 rounded-t-[3px] bg-current" style={{ height: `${Math.max(10, (value / max) * 100)}%`, opacity: 0.45 + (value / max) * 0.55 }} />)}
    </div>
  );
}

/** White panel — v2.0: no coloured accent bars; a quiet title row with a hairline divider. `accent` kept for compatibility. */
// eslint-disable-next-line no-unused-vars
export function Panel({ title, description, accent, action, children, className, bodyClassName }) {
  return (
    <section className={cn('flex h-full flex-col rounded-2xl border border-ink-200 bg-white shadow-xs', className)}>
      <header className="flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4">
        <div><h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>{description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}</div>
        {action}
      </header>
      <div className={cn('flex-1 p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Hero surface: aurora gradient, glow blobs and a faint dot grid. */
export function Hero({ children, className }) {
  return (
    <section className={cn('relative isolate overflow-hidden rounded-3xl bg-[image:var(--gradient-aurora)] p-6 text-white shadow-raised sm:p-8 lg:p-9', className)}>
      <span className="absolute -right-24 -top-28 -z-10 size-96 rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true" />
      <span className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(255_255_255/0.14)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_right,transparent,black_40%,black)]" aria-hidden="true" />
      {children}
    </section>
  );
}

export const glass = 'bg-white/10 ring-1 ring-white/20 backdrop-blur-md';
