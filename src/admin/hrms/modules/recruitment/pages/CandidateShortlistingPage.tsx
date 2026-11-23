import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Search, Users, UserCheck, ListChecks } from 'lucide-react';
import { listCandidates, screenCandidate, updateCandidateStatus } from '../recruitmentApi';
import type { CandidateRecord } from '../recruitmentApi';

export default function CandidateShortlistingPage() {
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState<CandidateRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const refreshCandidates = () => queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
  const screenMutation = useMutation({
    mutationFn: screenCandidate,
    onSuccess: refreshCandidates,
    onError: (reason) => setError(reason.message),
  });
  const shortlistMutation = useMutation({
    mutationFn: (id: number) => updateCandidateStatus(id, 'SHORTLISTED'),
    onSuccess: refreshCandidates,
    onError: (reason) => setError(reason.message),
  });
  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => updateCandidateStatus(id, 'REJECTED', reason),
    onSuccess: async () => { setRejecting(null); setRejectionReason(''); setError(''); await refreshCandidates(); },
    onError: (reason) => setError(reason.message),
  });
  const rows = candidatesQuery.data?.rows ?? [];
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((candidate) =>
      `${candidate.firstName} ${candidate.lastName} ${candidate.applicationNumber}`.toLowerCase().includes(term),
    );
  }, [rows, query]);
  const eligible = rows.filter((candidate) => candidate.status === 'ELIGIBLE').length;
  const shortlisted = rows.filter((candidate) => candidate.status === 'SHORTLISTED').length;

  function exportRows() {
    const csvRows = [
      ['Application', 'Candidate', 'Email', 'Requisition ID', 'Status'],
      ...visible.map((candidate) => [
        candidate.applicationNumber,
        `${candidate.firstName} ${candidate.lastName}`,
        candidate.email,
        String(candidate.requisitionId),
        candidate.status,
      ]),
    ];
    const csv = csvRows.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'recruitment-shortlist.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-blue-600">Recruitment / Selection</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Candidate shortlisting</h1>
            <p className="mt-1 text-sm text-slate-500">Screen applicants and build a shortlist from verified eligibility results.</p>
          </div>
          <div className="flex flex-wrap gap-2"><Link to="/admin/hrms/recruitment/selection-board" className="rounded-lg border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">Selection Board</Link><button type="button" onClick={exportRows} disabled={!visible.length} className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"><Download size={16} /> Export list</button></div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {([
            ['Applicants', rows.length, Users],
            ['Eligible candidates', eligible, UserCheck],
            ['Shortlisted', shortlisted, ListChecks],
          ] as const).map(([label, count, Icon]) => (
            <div key={label} className="rounded-xl border bg-white p-5">
              <div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} /></div>
              <p className="mt-2 text-3xl font-bold text-slate-900">{count}</p>
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-xl border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
            <div><h2 className="font-semibold text-slate-900">Candidate pool</h2><p className="mt-1 text-sm text-slate-500">Only eligible applicants can be shortlisted.</p></div>
            <span className="text-xs text-slate-500">{shortlisted} shortlisted</span>
          </div>
          <div className="flex items-center gap-2 border-b p-4">
            <Search size={16} className="text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by candidate or application ID" className="h-10 w-full text-sm outline-none" />
          </div>
          {error && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {candidatesQuery.isPending && <p role="status" className="p-8 text-sm text-slate-500">Loading candidates…</p>}
          {candidatesQuery.isError && <p role="alert" className="p-8 text-sm text-red-700">{candidatesQuery.error.message}</p>}
          {!candidatesQuery.isPending && !candidatesQuery.isError && !visible.length && <p className="p-8 text-sm text-slate-500">No candidates match this search.</p>}
          {!!visible.length && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Candidate</th><th className="px-4 py-3">Requisition</th><th className="px-4 py-3">Eligibility</th><th className="px-4 py-3">Stage</th><th className="px-5 py-3 text-right">Action</th></tr></thead>
                <tbody className="divide-y">
                  {visible.map((candidate) => {
                    const screening = candidate.eligibilityResult?.overall ?? 'NOT_SCREENED';
                    const canScreen = ['APPLIED', 'SCREENED_OUT'].includes(candidate.status);
                    return (
                      <tr key={candidate.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4"><p className="text-sm font-semibold text-slate-800">{candidate.firstName} {candidate.lastName}</p><p className="text-xs text-slate-500">{candidate.applicationNumber}</p></td>
                        <td className="px-4 py-4 text-sm text-slate-600">REQ-{candidate.requisitionId}</td>
                        <td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{screening.replaceAll('_', ' ')}</span></td>
                        <td className="px-4 py-4 text-sm text-slate-700">{candidate.status.replaceAll('_', ' ')}</td>
                        <td className="px-5 py-4 text-right"><div className="flex justify-end gap-2">
                          {canScreen && <button type="button" disabled={screenMutation.isPending} onClick={() => { setError(''); screenMutation.mutate(candidate.id); }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Run screening</button>}
                          {candidate.status === 'ELIGIBLE' && <button type="button" disabled={shortlistMutation.isPending} onClick={() => { setError(''); shortlistMutation.mutate(candidate.id); }} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Shortlist</button>}
                          {['APPLIED', 'SCREENED_OUT', 'ELIGIBLE', 'SHORTLISTED', 'INTERVIEWING'].includes(candidate.status) && <button type="button" onClick={() => { setRejecting(candidate); setRejectionReason(''); setError(''); }} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Reject</button>}
                          {!canScreen && candidate.status !== 'ELIGIBLE' && !['APPLIED', 'SCREENED_OUT', 'ELIGIBLE', 'SHORTLISTED', 'INTERVIEWING'].includes(candidate.status) && <span className="text-xs text-slate-500">No action available</span>}
                        </div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      {rejecting && <div role="dialog" aria-modal="true" aria-labelledby="reject-candidate-heading" className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"><h2 id="reject-candidate-heading" className="text-lg font-semibold text-slate-900">Reject candidate</h2><p className="mt-2 text-sm text-slate-600">{rejecting.firstName} {rejecting.lastName} · {rejecting.applicationNumber}</p><label className="mt-4 block text-sm font-medium text-slate-700">Reason<textarea value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} rows={4} maxLength={2000} className="mt-2 w-full rounded-lg border p-3" /></label>{error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setRejecting(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button type="button" disabled={rejectMutation.isPending || rejectionReason.trim().length < 3} onClick={() => rejectMutation.mutate({ id: rejecting.id, reason: rejectionReason.trim() })} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{rejectMutation.isPending ? 'Saving…' : 'Confirm rejection'}</button></div></div></div>}
    </div>
  );
}
