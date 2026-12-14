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

const gradients = {
  indigo: 'bg-[image:var(--gradient-indigo)]',
  teal: 'bg-[image:var(--gradient-teal)]',
  sunset: 'bg-[image:var(--gradient-sunset)]',
  ocean: 'bg-[image:var(--gradient-ocean)]',
  violet: 'bg-[image:var(--gradient-violet)]',
  gold: 'bg-[image:var(--gradient-gold)]',
  aurora: 'bg-[image:var(--gradient-aurora)]',
};

/** KPI tile on a gradient with a glass icon, counting number, optional delta and a tiny real-data visual. */
export function GradientTile({ gradient = 'indigo', label, value, icon: Icon, footer, delta, deltaLabel, visual, to }) {
  const up = typeof delta === 'number' && delta >= 0;
  const body = (
    <div className={cn('group relative isolate flex h-full flex-col overflow-hidden rounded-2xl p-5 text-white shadow-raised transition duration-300 hover:-translate-y-1 hover:shadow-overlay', gradients[gradient])}>
      <span className="absolute -right-10 -top-12 -z-10 size-40 rounded-full bg-white/20 blur-2xl transition duration-500 group-hover:scale-125" aria-hidden="true" />
      <span className="absolute -bottom-14 -left-10 -z-10 size-36 rounded-full bg-black/10 blur-2xl" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        {Icon && <span className="flex size-11 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/30 backdrop-blur"><Icon className="size-5" aria-hidden="true" /></span>}
        {visual && <div className="h-12 w-24 shrink-0" aria-hidden="true">{visual}</div>}
      </div>
      <p className="mt-5 text-sm font-semibold text-white/90">{label}</p>
      <p className="mt-1 font-display text-[34px] font-extrabold leading-none tracking-tight">{typeof value === 'number' ? <CountUp value={value} /> : value}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-[13px] font-medium text-white/90">
        {typeof delta === 'number' && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-2 py-0.5 text-xs font-bold ring-1 ring-white/25">
            {up ? <ArrowUpRight className="size-3.5" aria-hidden="true" /> : <ArrowDownRight className="size-3.5" aria-hidden="true" />}{Math.abs(delta)}
          </span>
        )}
        {deltaLabel && <span>{deltaLabel}</span>}
        {footer && <span>{footer}</span>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300">{body}</Link> : body;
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
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0.45" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      <path d={`${line} L100,32 L0,32 Z`} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Tiny white bars for gradient tiles. */
export function MiniBars({ data }) {
  if (!data?.length) return null;
  const max = Math.max(1, ...data);
  return (
    <div className="flex h-full items-end justify-end gap-1">
      {data.map((value, index) => <span key={index} className="w-2.5 rounded-t-[3px] bg-white/80" style={{ height: `${Math.max(10, (value / max) * 100)}%`, opacity: 0.45 + (value / max) * 0.55 }} />)}
    </div>
  );
}

const accents = { brand: 'bg-brand-500', indigo: 'bg-indigo-500', teal: 'bg-teal-600', rose: 'bg-rose-500', amber: 'bg-amber-400', cyan: 'bg-cyan-500', violet: 'bg-violet-500', emerald: 'bg-emerald-400', sky: 'bg-sky-400', orange: 'bg-orange-400' };

/** White bento panel with a coloured accent bar beside the title. */
export function Panel({ title, description, accent = 'brand', action, children, className, bodyClassName }) {
  return (
    <section className={cn('flex h-full flex-col rounded-2xl border border-ink-200/70 bg-white shadow-card', className)}>
      <header className="flex items-start justify-between gap-4 px-5 pt-5">
        <div className="flex gap-3">
          <span className={cn('mt-1 h-4 w-1.5 shrink-0 rounded-full', accents[accent])} aria-hidden="true" />
          <div><h2 className="text-[15px] font-bold text-ink-900">{title}</h2>{description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}</div>
        </div>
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
      <span className="absolute -right-24 -top-28 -z-10 size-96 rounded-full bg-orange-400/35 blur-3xl" aria-hidden="true" />
      <span className="absolute -bottom-32 left-1/4 -z-10 size-80 rounded-full bg-fuchsia-500/25 blur-3xl" aria-hidden="true" />
      <span className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(255_255_255/0.14)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_right,transparent,black_40%,black)]" aria-hidden="true" />
      {children}
    </section>
  );
}

export const glass = 'bg-white/10 ring-1 ring-white/20 backdrop-blur-md';
