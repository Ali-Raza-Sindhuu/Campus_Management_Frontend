import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUp, Navigation } from 'lucide-react';
import { campusMap } from '@/features/campus/campusMap';
import { useBuildings } from '@/features/campus/queries';
import { Button, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import { CoverArt, PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { formatNumber, humanize, plural } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const SCALE_METRES = 100;

/** `/campus/map` — docs/12 P-06. The places are the coordinates of the buildings; the drawing is our own, no map service. */
export default function CampusMapPage() {
  useDocumentTitle('Campus map');
  const [params, setParams] = useSearchParams();
  const query = useBuildings();
  const wide = useMemo(() => window.matchMedia?.('(min-width: 1024px)').matches ?? true, []);
  const map = useMemo(() => (query.data ? campusMap(query.data, { landscape: wide }) : null), [query.data, wide]);
  const active = map?.blocks.find((block) => block.building.code === params.get('building')) ?? map?.blocks[0];
  const pick = (code) => setParams({ building: code }, { replace: true, preventScrollReset: true });
  return (
    <>
      <PageHero title="Campus map" breadcrumbs={[{ label: 'Campus', to: '/campus/life' }, { label: 'Map' }]} />
      <Section>
        {query.isPending ? <Skeleton className="h-[560px]" /> : query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : !map ? <EmptyState title="The map is not ready yet" description="Ask at the main gate for the way." /> : (
          <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10">
            <div className="lg:order-2"><div className="lg:sticky lg:top-24"><Drawing map={map} active={active} onPick={pick} /></div></div>
            <div>
              <Place building={active.building} />
              <ol className="mt-8 grid sm:grid-cols-2 lg:grid-cols-1" aria-label="Buildings">
                {map.blocks.map((block) => (
                  <li key={block.building.code}>
                    <button type="button" aria-pressed={block === active} onClick={() => pick(block.building.code)}
                      className={cn('flex w-full items-center gap-4 rounded-md px-3 py-1.5 text-left text-[15.5px] transition-colors focus-visible:outline-none focus-visible:shadow-focus', block === active ? 'bg-brand-600 font-semibold text-night-0' : 'text-ink-800 hover:bg-ink-100')}>
                      <span className="w-5 shrink-0 text-right tabular-nums">{block.number}</span><span className="min-w-0">{block.building.name}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Section>
    </>
  );
}

function Drawing({ map, active, onPick }) {
  const label = active.building.name;
  const labelWidth = label.length * 6.7 + 20;
  const middle = Math.min(Math.max(active.x + active.width / 2, labelWidth / 2 + 6), map.width - labelWidth / 2 - 6);
  const above = active.y > 40;
  return (
    <figure className="bg-side-900 p-3 sm:p-5">
      <svg viewBox={`0 0 ${map.width} ${map.height}`} className="block w-full" aria-hidden="true">
        {map.blocks.map((block) => {
          const planned = block.building.status === 'planned';
          const on = block === active;
          return (
            <g key={block.building.code} onClick={() => onPick(block.building.code)} className="group cursor-pointer">
              <rect x={block.x} y={block.y} width={block.width} height={block.height} rx="2.5" strokeWidth="1.4" strokeDasharray={planned ? '5 4' : undefined}
                className={cn('transition-[fill] duration-200', on ? 'fill-brand-600 stroke-brand-600' : planned ? 'fill-side-900 stroke-night-0 group-hover:fill-side-700' : 'fill-white stroke-white group-hover:fill-ink-300')} />
              <text x={block.x + block.width / 2} y={block.y + block.height / 2} textAnchor="middle" dominantBaseline="central" fontSize="13" className={cn('select-none font-semibold', on || planned ? 'fill-night-0' : 'fill-ink-950')}>{block.number}</text>
            </g>
          );
        })}
        <g className="pointer-events-none">
          <rect x={middle - labelWidth / 2} y={above ? active.y - 30 : active.y + active.height + 7} width={labelWidth} height="23" rx="3" strokeWidth="4" className="fill-white stroke-side-900 [paint-order:stroke]" />
          <text x={middle} y={above ? active.y - 18 : active.y + active.height + 19} textAnchor="middle" dominantBaseline="central" fontSize="12.5" className="fill-ink-950 font-semibold">{label}</text>
        </g>
      </svg>
      <figcaption className="mt-3 flex items-center justify-between text-[13.5px] text-night-0">
        <span className="flex items-center gap-2"><ArrowUp className="size-4" style={{ transform: `rotate(${map.north}deg)` }} aria-hidden="true" />North</span>
        <span className="flex items-center gap-3"><span className="h-2 border-x border-b border-night-0" style={{ width: `${(SCALE_METRES / map.width) * 90}%`, minWidth: 40 }} aria-hidden="true" />{SCALE_METRES} m</span>
      </figcaption>
    </figure>
  );
}

function Place({ building }) {
  const facts = [building.status === 'planned' ? 'Planned' : null, plural(building.totalFloors, 'floor'), building.roomCount > 0 ? plural(building.roomCount, 'room') : null, building.teachingSeats > 0 ? `${formatNumber(building.teachingSeats)} seats` : null].filter(Boolean);
  return (
    <section aria-live="polite">
      <div className="h-40"><CoverArt src={building.photoUrl} seed={building.code} /></div>
      <h2 className="mt-4 text-[24px] font-medium leading-tight text-ink-950">{building.name}</h2>
      <p className="mt-1 text-[14.5px] text-ink-600">{[humanize(building.buildingType), ...facts].join(', ')}</p>
      <Button asChild variant="public-cta" className="mt-4"><a href={`https://www.google.com/maps/dir/?api=1&destination=${building.latitude},${building.longitude}`} target="_blank" rel="noreferrer"><Navigation aria-hidden="true" />Directions</a></Button>
    </section>
  );
}
