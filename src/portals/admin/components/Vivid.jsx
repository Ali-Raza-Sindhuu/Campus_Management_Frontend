import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';

/* Small moving parts of the overview pages: numbers that count up and rings that draw in. */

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

/** White panel with a plain title row. */
export function Panel({ title, description, action, children, className, bodyClassName }) {
  return (
    <section className={cn('flex h-full flex-col rounded-2xl border border-ink-200 bg-white', className)}>
      <header className="flex items-start justify-between gap-4 px-5 pt-4">
        <div><h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>{description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}</div>
        {action}
      </header>
      <div className={cn('flex-1 p-5', bodyClassName)}>{children}</div>
    </section>
  );
}
