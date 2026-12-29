import { useEffect, useRef } from 'react';
import { calm } from '../useManualUrl';

/** Glides along `path` (an SVG path element) and rests at `at`. What it looks like is given by the children. */
export function Traveller({ path, at, ms = 900, className, children }) {
  const mark = useRef(null); const [x, y] = at;
  useEffect(() => {
    const put = (a, b) => mark.current?.setAttribute('transform', `translate(${a} ${b})`);
    if (!path || calm() || !path.getTotalLength) { put(x, y); return undefined; }
    const length = path.getTotalLength(); const start = performance.now(); let frame;
    const tick = (now) => {
      const part = Math.min(1, (now - start) / ms); const eased = part < 0.5 ? 2 * part * part : 1 - ((-2 * part + 2) ** 2) / 2;
      const point = path.getPointAtLength(length * eased); put(point.x, point.y);
      if (part < 1) frame = requestAnimationFrame(tick); else put(x, y);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [path, x, y, ms]);
  return <g ref={mark} className={className} aria-hidden="true">{children}</g>;
}
