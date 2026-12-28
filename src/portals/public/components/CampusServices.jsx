import { useQuery } from '@tanstack/react-query';
import { fetchBusRoutes, fetchHostels } from '@/features/content/api';
import { RouteMap } from '@/features/services/RouteMap';
import { Accordion, Skeleton } from '@/shared/ui';
import { formatMoney, plural } from '@/shared/lib/format';

/** Live parts of the hostel and transport pages (docs/12 P-05): what the hostel and transport offices have saved, never typed text. */

const heading = 'mb-6 text-[26px] font-medium leading-tight md:text-[32px]';
const clock = (time) => { const [hours, minutes] = String(time).split(':').map(Number); return `${((hours + 11) % 12) + 1}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`; };
const SHARING = { 1: 'Single room', 2: 'Two people', 3: 'Three people', 4: 'Four people' };

export function BusRoutes() {
  const { data, isPending } = useQuery({ queryKey: ['public', 'bus-routes'], queryFn: ({ signal }) => fetchBusRoutes(signal) });
  if (isPending) return <Skeleton className="h-64" />;
  if (!data?.length) return null;
  return (
    <section>
      <h2 className={heading}>Routes and stops</h2>
      <Accordion defaultValue={data[0].code} items={data.map((route) => ({
        id: route.code, title: `${route.code} ${route.name}`, meta: `${plural(route.stops.length, 'stop')}, ${formatMoney(route.fare)} a semester`,
        content: (
          <ol className="relative ml-1.5 space-y-4 border-l-2 border-ink-200 pl-6">
            {route.stops.map((stop) => (
              <li key={stop.name} className="relative flex justify-between gap-6 text-[15.5px]">
                <span aria-hidden="true" className="absolute -left-[31px] top-1.5 size-3 rounded-full border-2 border-brand-600 bg-white" />
                <span className="text-ink-900">{stop.name}</span><span className="shrink-0 tabular-nums text-ink-600">{clock(stop.pickupTime)}</span>
              </li>
            ))}
            <li className="relative text-[15.5px] font-medium text-ink-900"><span aria-hidden="true" className="absolute -left-[31px] top-1.5 size-3 rounded-full bg-brand-600" />University campus</li>
          </ol>
        ),
      }))} />
      <RouteMap routes={data} className="mt-8" />
    </section>
  );
}

export function HostelCharges() {
  const { data, isPending } = useQuery({ queryKey: ['public', 'hostels'], queryFn: ({ signal }) => fetchHostels(signal) });
  if (isPending) return <Skeleton className="h-64" />;
  if (!data?.length) return null;
  return (
    <section>
      <h2 className={heading}>Halls and charges</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {data.map((hall) => (
          <div key={hall.code} className="rounded-xl bg-ink-100 p-6">
            <h3 className="text-[19px] font-medium">{hall.name}</h3>
            <p className="mt-1 text-[15px] text-ink-600">{hall.free ? `${plural(hall.free, 'free bed')} now` : 'Full now'}</p>
            <dl className="mt-5 divide-y divide-ink-200 border-t border-ink-200">
              {hall.charges.map((row) => <div key={row.sharing} className="flex justify-between gap-4 py-2.5 text-[15.5px]"><dt className="text-ink-700">{SHARING[row.sharing] ?? `${row.sharing} people`}</dt><dd className="font-medium tabular-nums text-ink-900">{formatMoney(row.amount)}</dd></div>)}
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[14px] text-ink-600">Per person, for one semester.</p>
    </section>
  );
}
