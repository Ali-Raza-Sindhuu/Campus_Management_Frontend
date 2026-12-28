import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { cn } from '@/shared/lib/cn';
import { drawRoutes, googleMapsUrl } from './stopPlace';

/** All routes on one drawing (TP9). The chosen route is red with its stop names; `chosen` marks the stop of a student. Draws nothing until a stop has a place. */
export function RouteMap({ routes, chosen, code, className }) {
  const { data: site } = useInstitution(); const [own, setOwn] = useState(code ?? null);
  useEffect(() => { if (code) setOwn(code); }, [code]);
  const map = drawRoutes(routes, site);
  if (!map) return null;
  const active = map.routes.find((route) => route.code === own) ?? map.routes[0];
  const path = (route) => [...route.stops, ...(map.campus ? [map.campus] : [])].map(({ x, y }, index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  // A name stands on the side away from the campus, so the line does not run through it.
  const label = ({ x }) => (x > map.width * 0.78 || (x < (map.campus?.x ?? 0) && x > map.width * 0.24) ? { textAnchor: 'end', dx: -13 } : { textAnchor: 'start', dx: 13 });
  const near = map.campus && [...active.stops].sort((a, b) => Math.hypot(a.x - map.campus.x, a.y - map.campus.y) - Math.hypot(b.x - map.campus.x, b.y - map.campus.y))[0];
  const picked = active.stops.find((stop) => String(stop.id) === String(chosen));
  return (
    <figure className={cn('overflow-hidden rounded-2xl border border-ink-200 bg-white', className)}>
      <div className="flex flex-wrap gap-1.5 border-b border-ink-100 p-3" role="group" aria-label="Routes on the map">
        {map.routes.map((route) => <button key={route.code} type="button" aria-pressed={route === active} onClick={() => setOwn(route.code)} className={cn('rounded-lg px-3 py-1.5 text-[13px] font-medium transition focus-visible:shadow-focus focus-visible:outline-none', route === active ? 'bg-brand-600 text-night-0' : 'text-ink-700 hover:bg-ink-100')}><span className="font-mono">{route.code}</span> {route.name}</button>)}
      </div>
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block h-auto w-full" role="img" aria-label={`Route ${active.code} ${active.name}: ${active.stops.map((stop) => stop.name).join(', ')}`}>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {map.routes.filter((route) => route !== active).map((route) => <path key={route.code} d={path(route)} className="stroke-ink-300" strokeWidth="2.5" />)}
          <path key={active.code} d={path(active)} className="stroke-brand-600" strokeWidth="4" />
        </g>
        {map.routes.filter((route) => route !== active).flatMap((route) => route.stops.map((stop) => <circle key={`${route.code}-${stop.name}`} cx={stop.x} cy={stop.y} r="4" className="fill-white stroke-ink-400" strokeWidth="2"><title>{`${route.code} ${stop.name}`}</title></circle>))}
        {active.stops.map((stop) => <g key={stop.name}><circle cx={stop.x} cy={stop.y} r={stop === picked ? 9 : 6} className={cn('stroke-brand-600', stop === picked ? 'fill-brand-600' : 'fill-white')} strokeWidth="3" /><text x={stop.x} y={stop.y} dy="4.5" {...label(stop)} className="fill-ink-900 stroke-white text-[14px] font-medium" strokeWidth="4" paintOrder="stroke">{stop.name}</text></g>)}
        {map.campus && <g><rect x={map.campus.x - 9} y={map.campus.y - 9} width="18" height="18" rx="4" className="fill-ink-900" /><text x={map.campus.x} y={map.campus.y + (near.y > map.campus.y ? -16 : 26)} textAnchor={map.campus.x > map.width * 0.85 ? 'end' : 'middle'} className="fill-ink-900 stroke-white text-[14px] font-semibold" strokeWidth="4" paintOrder="stroke">Campus</text></g>}
        <text x="16" y={map.height - 16} className="fill-ink-500 text-[12px]">North is up. Straight lines, not the streets.</text>
      </svg>
      {picked && <figcaption className="border-t border-ink-100 px-4 py-3 text-[14px]"><a href={googleMapsUrl(picked)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">{picked.name} in Google Maps<ExternalLink className="size-3.5" aria-hidden="true" /></a></figcaption>}
    </figure>
  );
}
