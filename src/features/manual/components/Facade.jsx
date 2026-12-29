import { cn } from '@/shared/lib/cn';
import { WINDOW } from '../city';

/** The roof makes a building easy to know again. (0, 0) is the top left corner of the wall. */
function Roof({ kind, w }) {
  const half = w / 2;
  switch (kind) {
    case 'clock': return <><path d={`M${half - 15} 0V-30H${half + 15}V0Z M${half - 19} -30L${half} -50L${half + 19} -30Z`} /><circle className="city-glass" cx={half} cy="-15" r="8" /><path className="city-ink" d={`M${half} -20V-15H${half + 4}`} /></>;
    case 'temple': return <path d={`M-6 0V-7H${w + 6}V0Z M-2 -7L${half} -38L${w + 2} -7Z`} />;
    case 'gable': return <path d={`M-5 0L${half} -27L${w + 5} 0Z M${w - 24} -8V-29H${w - 16}V-4Z`} />;
    case 'steps': return <path d={`M10 0V-10H${w - 10}V0Z M20 -10V-20H${w - 20}V-10Z`} />;
    case 'arch': return <path d={`M0 0V-8H${w}V0Z M${half - 26} -8A26 24 0 0 1 ${half + 26} -8Z`} />;
    case 'tower': return <path d={`M14 0V-15H${w - 14}V0Z M${half - 12} -15V-27H${half + 12}V-15Z M${half - 1} -27V-48H${half + 1}V-27Z`} />;
    case 'slant': return <path d={`M0 0V-9L${w} -30V0Z`} />;
    case 'dome': return <path d={`M0 0V-8H${w}V0Z M${half - 30} -8A30 30 0 0 1 ${half + 30} -8Z M${half - 2} -36V-47H${half + 2}V-36Z`} />;
    case 'mast': return <path d={`M8 0V-9H${w - 8}V0Z M${half - 1.5} -9V-46H${half + 1.5}V-9Z M${half - 12} -22H${half + 12}V-19H${half - 12}Z M${half - 8} -34H${half + 8}V-31H${half - 8}Z`} />;
    case 'dish': return <path d={`M0 0V-6H${w}V0Z M${half - 1.5} -6V-22H${half + 1.5}V-6Z M${half - 22} -36A24 24 0 0 0 ${half + 14} -10Z`} />;
    case 'bars': return <path d={`M4 0V-10H${w * 0.3}V0Z M${w * 0.36} 0V-20H${w * 0.62}V0Z M${w * 0.68} 0V-34H${w - 4}V0Z`} />;
    case 'saw': return <path d={`M0 0V-18L${half} 0V-18L${w} 0Z`} />;
    case 'castle': return <path d={`M-4 0V-20H8V-12H20V-20H32V-12H${w - 32}V-20H${w - 20}V-12H${w - 8}V-20H${w + 4}V0Z`} />;
    default: return <path d={`M0 0V-7H${w}V0Z M${w - 26} -7V-16H${w - 10}V-7Z`} />;
  }
}

/** One building from the front, standing on y = 0. `paint(n)` gives the class of window n; `windows` may be left out for a small building. */
export function Facade({ site, className, paint, bare = false, children }) {
  return (
    <g className={cn('city-house', className)} transform={`translate(${site.x} ${-site.h})`}>
      <Roof kind={site.roof} w={site.w} />
      <rect width={site.w} height={site.h} />
      <rect className="city-door" x={site.w / 2 - 6} y={site.h - 19} width="12" height="19" />
      {!bare && site.windows.map((spot, n) => <rect key={n} data-n={n} style={{ '--n': n }} className={cn('city-window', paint?.(n))} x={spot.x} y={spot.y} width={WINDOW.w} height={WINDOW.h} rx="1.5" />)}
      {children?.(site)}
    </g>
  );
}
