import { useSearchParams } from 'react-router-dom';
import { Building2, CalendarClock, Layers, Users } from 'lucide-react';
import { useBuildings } from '@/features/campus/queries';
import { Badge, CardGridSkeleton, ErrorState } from '@/shared/ui';
import { CoverArt, PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { formatNumber, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const types = ['academic', 'administrative', 'library', 'hostel', 'sports', 'auditorium', 'cafeteria', 'medical', 'mosque'];

/** P-06 Campus facilities — docs/12. One campus → buildings → floors → rooms; planned buildings show the expansion. */
export default function CampusFacilitiesPage() {
  useDocumentTitle('Campus facilities');
  const [params, setParams] = useSearchParams();
  const type = params.get('type') ?? undefined;
  const query = useBuildings({ type });
  const all = useBuildings();
  const totals = (all.data ?? []).reduce((sum, building) => ({ rooms: sum.rooms + building.roomCount, seats: sum.seats + building.teachingSeats }), { rooms: 0, seats: 0 });
  const chip = (active) => cn('rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition', active ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200 hover:text-ink-950 hover:ring-ink-400');
  return (
    <>
      <PageHero title="Campus & facilities" description="One connected campus of lecture halls, laboratories, hostels and green spaces — and it keeps growing." breadcrumbs={[{ label: 'Campus' }, { label: 'Facilities' }]} image="/images/campus-hero.png">
        {all.data && (
          <div className="flex flex-wrap gap-12 text-white">
            {[['Buildings', all.data.length], ['Rooms', totals.rooms], ['Teaching seats', totals.seats]].map(([label, value]) => <div key={label}><p className="font-display text-[32px] font-medium leading-none tabular-nums">{formatNumber(value)}</p><p className="mt-2 text-[13px] text-white/60">{label}</p></div>)}
          </div>
        )}
      </PageHero>
      <Section>
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Building type">
          <button type="button" className={chip(!type)} onClick={() => setParams({})}>All</button>
          {types.map((item) => <button key={item} type="button" aria-pressed={type === item} className={chip(type === item)} onClick={() => setParams({ type: item })}>{humanize(item)}</button>)}
        </div>
        {query.isPending ? <CardGridSkeleton /> : query.isError ? <ErrorState error={query.error} onRetry={query.refetch} /> : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {query.data.map((building) => (
              <article key={building.code} className={cn('flex flex-col overflow-hidden rounded-xl border bg-white', building.status === 'planned' ? 'border-dashed border-ink-300' : 'border-ink-200')}>
                <div className="relative h-48">
                  <CoverArt src={building.photoUrl} seed={building.code} icon={Building2} />
                  <div className="absolute left-4 top-4 flex gap-2">
                    <Badge className="bg-white/95 ring-0">{humanize(building.buildingType)}</Badge>
                    {building.status === 'planned' && <Badge intent="neutral" className="ring-0"><CalendarClock className="size-3.5" aria-hidden="true" />Coming soon</Badge>}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="font-mono text-xs font-semibold text-brand-600">{building.code}</p>
                  <h2 className="mt-1 text-lg font-semibold">{building.name}</h2>
                  <p className="mt-2 line-clamp-3 text-[15px] text-ink-500">{building.description}</p>
                  <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-600">
                    <div className="flex items-center gap-1.5"><Layers className="size-4 text-ink-400" aria-hidden="true" /><dt className="sr-only">Floors</dt><dd>{building.totalFloors} floors</dd></div>
                    <div className="flex items-center gap-1.5"><Building2 className="size-4 text-ink-400" aria-hidden="true" /><dt className="sr-only">Rooms</dt><dd>{building.roomCount} rooms</dd></div>
                    {building.teachingSeats > 0 && <div className="flex items-center gap-1.5"><Users className="size-4 text-ink-400" aria-hidden="true" /><dt className="sr-only">Seats</dt><dd>{formatNumber(building.teachingSeats)} seats</dd></div>}
                  </dl>
                  {building.features.length > 0 && (
                    <ul className="mt-auto flex flex-wrap gap-1.5 pt-4">{building.features.map((feature) => <li key={feature.code} className="rounded-full bg-ink-50 px-2.5 py-1 text-xs font-medium text-ink-600">{feature.name}</li>)}</ul>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
