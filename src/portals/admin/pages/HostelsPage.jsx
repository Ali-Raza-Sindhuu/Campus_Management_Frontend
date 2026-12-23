import { Link } from 'react-router-dom';
import { ArrowRight, BedDouble } from 'lucide-react';
import { useHostels } from '@/features/services/api';
import { Fill } from '@/features/services/ui';
import { Badge, Button, EmptyState, PageHeader, QueryState } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { resolveMediaUrl } from '@/shared/lib/media';

const FOR = { male: 'For men', female: 'For women', none: 'For everyone' };
/** A-811 Hostels — docs/13 §12.2. */
export default function HostelsPage() {
  useDocumentTitle('Hostels'); const query = useHostels(); const waiting = query.data?.waiting;
  return (
    <div>
      <PageHeader title="Hostels" description="Who lives where, and which beds are free." actions={waiting > 0 && <Button asChild><Link to="/admin/hostel/applications">{waiting} {waiting === 1 ? 'application waits' : 'applications wait'}<ArrowRight className="size-4" /></Link></Button>} />
      <QueryState query={query}>{({ hostels }) => (hostels.length ? <ul className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">{hostels.map((hostel) => (
        <li key={hostel.id} className="group relative overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs transition hover:shadow-raised focus-within:shadow-focus">
          <div className="h-44 overflow-hidden bg-ink-100">{hostel.photoUrl ? <img src={resolveMediaUrl(hostel.photoUrl)} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.02] motion-reduce:transform-none" /> : <span className="flex h-full items-center justify-center text-ink-400"><BedDouble className="size-10" aria-hidden="true" /></span>}</div>
          <div className="p-5"><div className="flex items-start justify-between gap-3"><h2 className="text-[17px] font-semibold text-ink-900"><Link to={`/admin/hostel/${hostel.id}`} className="outline-none after:absolute after:inset-0">{hostel.name}</Link></h2><Badge>{FOR[hostel.genderRestriction]}</Badge></div><p className="mt-1 text-[13.5px] text-ink-600">{hostel.rooms} rooms{hostel.closed ? `, ${hostel.closed} beds closed` : ''}{hostel.incidents ? `, ${hostel.incidents} open ${hostel.incidents === 1 ? 'incident' : 'incidents'}` : ''}</p>{hostel.beds ? <Fill className="mt-4" taken={hostel.taken} total={hostel.beds} closed={hostel.closed} /> : <p className="mt-4 text-[14px] text-warning-700">Beds are not set up yet. Open the hostel to add them.</p>}</div>
        </li>
      ))}</ul> : <EmptyState icon={BedDouble} title="No hostels yet" description="Add a building of type hostel under Campus, with its rooms." />)}</QueryState>
    </div>
  );
}
