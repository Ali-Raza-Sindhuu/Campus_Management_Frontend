import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, FileText, Clock3, CheckCircle2, XCircle, Plus, Download } from 'lucide-react';
import { approveOffer, issueOffer, listCandidates, listOffers, withdrawOffer, type OfferRecord } from '../recruitmentApi';

const statuses = ['DRAFT', 'APPROVED', 'ISSUED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'WITHDRAWN'];

export default function JobOffersPage() {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [actionOffer, setActionOffer] = useState<OfferRecord | null>(null);
  const [actionMode, setActionMode] = useState<'APPROVE' | 'ISSUE' | 'WITHDRAW' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [issuedToken, setIssuedToken] = useState('');
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const offersQuery = useQuery({ queryKey: ['hr-recruitment-offers'], queryFn: () => listOffers() });
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const offers = offersQuery.data ?? [];
  const candidates = new Map((candidatesQuery.data?.rows ?? []).map((candidate) => [candidate.id, candidate]));
  const visible = useMemo(() => offers.filter((offer) => {
    const candidate = candidates.get(offer.candidateId);
    const matchesStatus = statusFilter === 'ALL' || offer.status === statusFilter;
    return matchesStatus && `${offer.id} ${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`.toLowerCase().includes(query.trim().toLowerCase());
  }), [offers, candidatesQuery.data, statusFilter, query]);
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-offers'] });
    await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
  };
  const approveMutation = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) => approveOffer(id, note),
    onSuccess: async () => { setActionOffer(null); setRemarks(''); setError(''); await refresh(); },
    onError: (reason) => setError(reason.message),
  });
  const issueMutation = useMutation({
    mutationFn: issueOffer,
    onSuccess: async (offer) => { setIssuedToken(offer.acceptanceToken); setActionOffer(null); setError(''); await refresh(); },
    onError: (reason) => setError(reason.message),
  });
  const withdrawMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => withdrawOffer(id, reason),
    onSuccess: async () => { setActionOffer(null); setActionMode(null); setRemarks(''); setError(''); await refresh(); },
    onError: (reason) => setError(reason.message),
  });
  const acceptedCount = offers.filter((offer) => offer.status === 'ACCEPTED').length;
  const awaitingCount = offers.filter((offer) => ['ISSUED'].includes(offer.status)).length;
  const expiredCount = offers.filter((offer) => offer.status === 'EXPIRED').length;

  function exportRows() {
    const lines = [
      ['Offer ID', 'Candidate', 'Start date', 'Expiry', 'Status'],
      ...visible.map((offer) => {
        const candidate = candidates.get(offer.candidateId);
        return [String(offer.id), `${candidate?.firstName ?? ''} ${candidate?.lastName ?? ''}`, offer.startDate, offer.expiresOn, offer.status];
      }),
    ];
    const content = lines.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'recruitment-offers.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function confirmAction() {
    if (!actionOffer) return;
    if (actionMode === 'APPROVE') {
      if (remarks.trim().length < 3) { setError('Approval remarks are required.'); return; }
      await approveMutation.mutateAsync({ id: actionOffer.id, note: remarks.trim() });
    } else if (actionMode === 'ISSUE') {
      await issueMutation.mutateAsync(actionOffer.id);
    } else if (actionMode === 'WITHDRAW') {
      if (remarks.trim().length < 5) { setError('A withdrawal reason of at least five characters is required.'); return; }
      await withdrawMutation.mutateAsync({ id: actionOffer.id, reason: remarks.trim() });
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-medium text-blue-600">Recruitment / Offers</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Job offers</h1><p className="mt-1 text-sm text-slate-500">Prepare, approve, issue, and track offers for selected candidates.</p></div><Link to="/admin/hrms/recruitment/create-job-offer" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Create offer</Link></div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {issuedToken && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><p className="font-semibold">One-time offer decision link</p><p className="mt-1">Securely send this link to the candidate. It contains a single-use token and will not be displayed again.</p><Link to={`/careers/offers/${encodeURIComponent(issuedToken)}`} target="_blank" rel="noreferrer" className="mt-2 block break-all rounded-lg bg-white p-3 text-xs font-medium text-blue-700 underline">{`${window.location.origin}/careers/offers/${encodeURIComponent(issuedToken)}`}</Link><button type="button" onClick={() => setIssuedToken('')} className="mt-2 text-xs font-semibold underline">Dismiss</button></div>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{([
          ['Total offers', offers.length, FileText], ['Accepted', acceptedCount, CheckCircle2],
          ['Awaiting response', awaitingCount, Clock3], ['Expired', expiredCount, XCircle],
        ] as const).map(([label, count, Icon]) => <div key={label} className="rounded-xl border bg-white p-5"><div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} /></div><p className="mt-2 text-3xl font-bold text-slate-900">{count}</p></div>)}</div>
        <section className="overflow-hidden rounded-xl border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5"><div><h2 className="font-semibold text-slate-900">Offer register</h2><p className="mt-1 text-sm text-slate-500">Offer lifecycle records and approval status.</p></div><button type="button" onClick={exportRows} disabled={!visible.length} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-slate-600 disabled:opacity-50"><Download size={15} /> Export</button></div>
          <div className="flex flex-col gap-2 border-b p-4 sm:flex-row"><div className="flex flex-1 items-center gap-2 rounded-lg border px-3"><Search size={16} className="text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search offer or candidate…" className="h-10 w-full text-sm outline-none" /></div><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="ALL">All statuses</option>{statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></div>
          {offersQuery.isPending && <p role="status" className="p-8 text-sm text-slate-500">Loading offers…</p>}
          {offersQuery.isError && <p role="alert" className="p-8 text-sm text-red-700">{offersQuery.error.message}</p>}
          {!offersQuery.isPending && !offersQuery.isError && !visible.length && <p className="p-8 text-center text-sm text-slate-500">No offers match this filter.</p>}
          {!!visible.length && <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Offer</th><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Start date</th><th className="px-4 py-3">Salary</th><th className="px-4 py-3">Expiry</th><th className="px-4 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y">{visible.map((offer) => {
            const candidate = candidates.get(offer.candidateId);
            return <tr key={offer.id} className="hover:bg-slate-50"><td className="px-5 py-4 text-sm font-semibold text-blue-700"><Link to={`/admin/hrms/recruitment/job-offer-details?offerId=${offer.id}`} className="hover:underline">OFR-{offer.id}</Link></td><td className="px-4 py-4 text-sm font-medium text-slate-800">{candidate ? `${candidate.firstName} ${candidate.lastName}` : `Candidate ${offer.candidateId}`}</td><td className="px-4 py-4 text-sm text-slate-600">{offer.startDate}</td><td className="px-4 py-4 text-sm text-slate-600">{offer.proposedSalary == null ? '—' : `PKR ${Number(offer.proposedSalary).toLocaleString()}`}</td><td className="px-4 py-4 text-sm text-slate-600">{offer.expiresOn}</td><td className="px-4 py-4 text-sm font-semibold text-slate-700">{offer.status.replaceAll('_', ' ')}</td><td className="px-5 py-4 text-right"><div className="flex justify-end gap-2">{offer.status === 'DRAFT' && <button type="button" onClick={() => { setActionOffer(offer); setActionMode('APPROVE'); setRemarks(''); setError(''); }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Review</button>}{offer.status === 'APPROVED' && <button type="button" onClick={() => { setActionOffer(offer); setActionMode('ISSUE'); setRemarks(''); setError(''); }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white">Issue</button>}{['DRAFT', 'APPROVED', 'ISSUED'].includes(offer.status) && <button type="button" onClick={() => { setActionOffer(offer); setActionMode('WITHDRAW'); setRemarks(''); setError(''); }} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Withdraw</button>}</div></td></tr>;
          })}</tbody></table></div>}
        </section>
        {actionOffer && actionMode && <div role="dialog" aria-modal="true" aria-labelledby="offer-action-heading" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"><h2 id="offer-action-heading" className="text-lg font-semibold text-slate-900">{actionMode === 'APPROVE' ? 'Approve job offer' : actionMode === 'ISSUE' ? 'Issue job offer' : 'Withdraw job offer'}</h2><p className="mt-2 text-sm text-slate-600">Offer OFR-{actionOffer.id} · Candidate {actionOffer.candidateId}</p>{actionMode !== 'ISSUE' && <label className="mt-4 block text-sm font-medium text-slate-700">{actionMode === 'APPROVE' ? 'Approval remarks' : 'Withdrawal reason'}<textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={4} className="mt-2 w-full rounded-lg border p-3" /></label>}{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => { setActionOffer(null); setActionMode(null); }} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={approveMutation.isPending || issueMutation.isPending || withdrawMutation.isPending} onClick={() => void confirmAction().catch(() => undefined)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{approveMutation.isPending || issueMutation.isPending || withdrawMutation.isPending ? 'Saving…' : actionMode === 'APPROVE' ? 'Approve' : actionMode === 'ISSUE' ? 'Issue offer' : 'Withdraw offer'}</button></div></div></div>}
      </div>
    </div>
  );
}
