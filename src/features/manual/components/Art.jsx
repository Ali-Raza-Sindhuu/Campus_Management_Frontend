import { memo } from 'react';
import { artOf, FIELD } from '../art';

const paint = (name) => `var(--art-${name})`;
const at = (points) => points.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join(' ');

/** The shapes of a module drawing, for use inside another SVG. */
export const ArtShapes = memo(function ArtShapes({ name }) {
  return artOf(name).map(([kind, ...shape], n) => {
    if (kind === 'r') { const [x, y, width, height, rx, fill] = shape; return <rect key={n} x={x} y={y} width={width} height={height} rx={rx} fill={paint(fill)} />; }
    if (kind === 'c') { const [cx, cy, r, fill] = shape; return <circle key={n} cx={cx} cy={cy} r={r} fill={paint(fill)} />; }
    if (kind === 'p') { const [points, fill] = shape; return <polygon key={n} points={at(points)} fill={paint(fill)} />; }
    const [points, width, stroke] = shape;
    return <polyline key={n} points={at(points)} fill="none" stroke={paint(stroke)} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
  });
});

/** The drawing of a module. It always stands beside the name of the module, so it is hidden from screen readers. */
export function Art({ name, className }) {
  return <svg viewBox={`0 0 ${FIELD.w} ${FIELD.h}`} className={className} aria-hidden="true"><ArtShapes name={name} /></svg>;
}
