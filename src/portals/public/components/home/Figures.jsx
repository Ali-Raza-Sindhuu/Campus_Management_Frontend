import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { formatNumber } from '@/shared/lib/format';

/** Counts up once, when the figure comes into view. */
function CountUp({ value }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen || !value || still) return undefined;
    const started = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / 1200);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, value, still]);
  return <span ref={ref}>{formatNumber(still ? value : shown)}</span>;
}

/** One figure. Under the pointer the tile lifts and turns crimson. */
export function FigureTile({ label, children }) {
  return (
    <div className="public-figure group rounded-md bg-ink-100 p-5 hover:bg-brand-600 md:p-6">
      <p className="font-display text-[34px] font-medium leading-none text-brand-600 group-hover:text-white md:text-[42px]">{children}</p>
      <p className="mt-2.5 text-[14.5px] font-semibold text-ink-700 group-hover:text-white">{label}</p>
    </div>
  );
}

/** Separate figure tiles. `items`: [label, value, suffix]. */
export function Figures({ items }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map(([label, value, suffix = '']) => <FigureTile key={label} label={label}><CountUp value={value} />{suffix}</FigureTile>)}
    </div>
  );
}
