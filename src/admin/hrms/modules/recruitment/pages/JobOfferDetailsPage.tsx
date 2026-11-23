import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock3, FileText, UserRound, Wallet } from 'lucide-react';
import { getCandidate, listCandidates, listOffers } from '../recruitmentApi';

function dateTime(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function JobOfferDetailsPage() {
  const [searchParams] = useSearchParams();
  const offerId = Number(searchParams.get('offerId'));
  const offersQuery = useQuery({ queryKey: ['hr-recruitment-offers'], queryFn: () => listOffers() });
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const offer = offersQuery.data?.find((row) => row.id === offerId);
  const candidateQuery = useQuery({
    queryKey: ['hr-recruitment-candidate', offer?.candidateId],
    queryFn: () => getCandidate(offer!.candidateId),
    enabled: Boolean(offer?.candidateId),
  });
  const candidate = candidateQuery.data ?? candidatesQuery.data?.rows.find((row) => row.id === offer?.candidateId);
  const events = offer ? [
    { title: 'Offer draft created', at: offer.createdAt },
    { title: 'Offer approved', at: offer.approvedAt },
    { title: 'Offer issued', at: offer.issuedAt },
    { title: offer.status === 'ACCEPTED' ? 'Candidate accepted' : offer.status === 'DECLINED' ? 'Candidate declined' : offer.status === 'EXPIRED' ? 'Offer expired' : offer.status === 'WITHDRAWN' ? 'Offer withdrawn' : '', at: offer.decisionAt },
  ].filter((event) => Boolean(event.title) && Boolean(event.at)) : [];

  if (offersQuery.isPending) return <p role="status" className="p-8 text-sm text-slate-500">Loading offer details…</p>;
  if (offersQuery.isError) return <p role="alert" className="m-8 rounded-lg bg-red-50 p-4 text-sm text-red-700">{offersQuery.error.message}</p>;
  if (!offer) return <div className="m-8 rounded-xl border bg-white p-8 text-center"><h1 className="text-lg font-semibold">Offer not found</h1><p className="mt-2 text-sm text-slate-500">Choose an offer from the offer register to view its details.</p><Link to="/admin/hrms/recruitment/job-offers" className="mt-4 inline-flex text-sm font-semibold text-blue-700">Back to job offers</Link></div>;

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <div><Link to="/admin/hrms/recruitment/job-offers" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Job offers</Link><p className="mt-4 text-sm font-medium text-blue-600">Recruitment / Offers</p><div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold text-slate-900">Offer OFR-{offer.id}</h1><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{offer.status.replaceAll('_', ' ')}</span></div><p className="mt-1 text-sm text-slate-500">Offer details and persisted approval and candidate decision history.</p></div>
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <main className="space-y-5">
            <section className="rounded-xl border bg-white p-5 sm:p-6"><h2 className="font-semibold text-slate-900">Employment offer</h2><div className="mt-5 grid gap-5 sm:grid-cols-2">
              {([
                ['Candidate', candidate ? `${candidate.firstName} ${candidate.lastName}` : `Candidate ${offer.candidateId}`, UserRound],
                ['Designation', `Designation ID ${offer.designationId}`, FileText],
                ['Grade', offer.gradeId == null ? 'Not specified' : `Grade ID ${offer.gradeId}`, FileText],
                ['Monthly salary', offer.proposedSalary == null ? 'Not specified' : `PKR ${Number(offer.proposedSalary).toLocaleString()}`, Wallet],
                ['Proposed joining date', offer.startDate, CalendarDays],
                ['Response deadline', offer.expiresOn, Clock3],
              ] as const).map(([label, value, Icon]) => <div key={label} className="flex gap-3"><Icon size={18} className="mt-0.5 text-slate-400" /><div><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div></div>)}
            </div>{offer.approvalRemarks && <div className="mt-6 rounded-lg bg-slate-50 p-4"><p className="text-sm font-semibold text-slate-800">Approval remarks</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{offer.approvalRemarks}</p></div>}{offer.decisionRemarks && <div className="mt-4 rounded-lg bg-slate-50 p-4"><p className="text-sm font-semibold text-slate-800">Decision remarks</p><p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{offer.decisionRemarks}</p></div>}</section>
            <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold text-slate-900">Offer activity</h2>{events.length ? <div className="mt-5 space-y-5">{events.map((event) => <div key={`${event.title}-${event.at}`} className="flex gap-3"><CheckCircle2 size={18} className="text-emerald-600" /><div><p className="text-sm font-semibold text-slate-800">{event.title}</p><p className="text-xs text-slate-500">{dateTime(event.at)}</p></div></div>)}</div> : <p className="mt-4 text-sm text-slate-500">No offer actions have been recorded yet.</p>}</section>
          </main>
          <aside className="h-fit space-y-4"><section className="rounded-xl border bg-white p-5"><h2 className="font-semibold text-slate-900">Candidate response</h2><p className="mt-3 text-sm text-slate-600">{offer.status === 'ACCEPTED' ? 'The candidate accepted this offer.' : offer.status === 'DECLINED' ? 'The candidate declined this offer.' : offer.status === 'EXPIRED' ? 'The response deadline passed.' : offer.status === 'WITHDRAWN' ? 'This offer was withdrawn.' : offer.status === 'ISSUED' ? 'Awaiting the candidate’s decision.' : 'The offer has not yet been issued.'}</p>{candidateQuery.isError && <p role="alert" className="mt-3 text-xs text-red-700">{candidateQuery.error.message}</p>}</section><section className="rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="text-sm font-semibold text-blue-900">Decision token security</p><p className="mt-2 text-sm leading-5 text-blue-900/80">The decision token is only shown once at issue time. It is not stored in readable form and cannot be resent from this page.</p></section></aside>
        </div>
      </div>
    </div>
  );
}
