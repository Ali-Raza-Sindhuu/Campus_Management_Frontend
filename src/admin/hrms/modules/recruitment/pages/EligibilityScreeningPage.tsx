import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, ClipboardCheck, Clock3, Search } from 'lucide-react';
import { listCandidates, screenCandidate } from '../recruitmentApi';

export default function EligibilityScreeningPage() {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const rows = candidatesQuery.data?.rows ?? [];
  const selected = rows.find((candidate) => candidate.id === selectedId) ?? rows[0] ?? null;
  const visible = useMemo(() => rows.filter((candidate) => {
    const matchesStatus = statusFilter === 'ALL' || candidate.status === statusFilter;
    const term = query.trim().toLowerCase();
    return matchesStatus && `${candidate.firstName} ${candidate.lastName} ${candidate.applicationNumber}`.toLowerCase().includes(term);
  }), [rows, statusFilter, query]);
  const screenMutation = useMutation({
    mutationFn: screenCandidate,
    onSuccess: async () => {
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-candidates'] });
    },
    onError: (reason) => setError(reason.message),
  });
  const pending = rows.filter((candidate) => !candidate.eligibilityResult).length;
  const eligible = rows.filter((candidate) => candidate.status === 'ELIGIBLE').length;
  const screenedOut = rows.filter((candidate) => candidate.status === 'SCREENED_OUT').length;
  const criteria = selected?.eligibilityResult?.criteria ?? [];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div><p className="text-sm font-medium text-blue-600">Recruitment / Screening</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Eligibility screening</h1><p className="mt-1 text-sm text-slate-500">Evaluate candidate qualifications, verified experience, and publications against the published rank criteria.</p></div>
        <div className="grid gap-4 sm:grid-cols-3">
          {([
            ['Pending screening', pending, Clock3],
            ['Eligible', eligible, CheckCircle2],
            ['Screened out', screenedOut, AlertCircle],
          ] as const).map(([label, count, Icon]) => <div key={label} className="rounded-xl border bg-white p-5"><div className="flex items-center justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} /></div><p className="mt-2 text-3xl font-bold text-slate-900">{count}</p></div>)}
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <section className="overflow-hidden rounded-xl border bg-white">
            <div className="border-b p-4"><h2 className="font-semibold text-slate-900">Applications to screen</h2><div className="mt-3 flex flex-col gap-2 sm:flex-row"><div className="flex flex-1 items-center gap-2 rounded-lg border px-3"><Search size={16} className="text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search candidates…" className="h-10 w-full text-sm outline-none" /></div><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-10 rounded-lg border bg-white px-3 text-sm"><option value="ALL">All stages</option><option value="APPLIED">Applied</option><option value="SCREENED_OUT">Screened out</option><option value="ELIGIBLE">Eligible</option></select></div></div>
            {candidatesQuery.isPending && <p role="status" className="p-8 text-sm text-slate-500">Loading applications…</p>}
            {candidatesQuery.isError && <p role="alert" className="p-8 text-sm text-red-700">{candidatesQuery.error.message}</p>}
            {!candidatesQuery.isPending && !candidatesQuery.isError && !visible.length && <p className="p-8 text-sm text-slate-500">No applications match this filter.</p>}
            <div className="divide-y">{visible.map((candidate) => <button key={candidate.id} type="button" onClick={() => setSelectedId(candidate.id)} className={`flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 ${selected?.id === candidate.id ? 'bg-blue-50/70' : ''}`}><span className="min-w-0"><span className="block font-semibold text-slate-800">{candidate.firstName} {candidate.lastName}</span><span className="mt-1 block text-xs text-slate-500">{candidate.applicationNumber} · Requisition {candidate.requisitionId}</span></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{candidate.status.replaceAll('_', ' ')}</span></button>)}</div>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <div className="flex items-center gap-2"><ClipboardCheck className="text-blue-600" /><h2 className="font-semibold text-slate-900">Screening assessment</h2></div>
            {selected ? <>
              <p className="mt-4 text-lg font-bold text-slate-900">{selected.firstName} {selected.lastName}</p><p className="text-sm text-slate-500">{selected.applicationNumber}</p>
              <div className="mt-5 space-y-3">{criteria.map((criterion) => <div key={criterion.criterion} className="rounded-lg border p-3"><div className="flex justify-between gap-2"><p className="text-sm font-semibold text-slate-800">{criterion.criterion.replaceAll('_', ' ')}</p><span className={`text-xs font-semibold ${criterion.status === 'PASS' ? 'text-emerald-700' : criterion.status === 'FAIL' ? 'text-rose-700' : 'text-amber-700'}`}>{criterion.status}</span></div><p className="mt-1 text-xs leading-5 text-slate-500">{criterion.message}</p></div>)}</div>
              {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              <button type="button" onClick={() => { setError(''); screenMutation.mutate(selected.id); }} disabled={screenMutation.isPending || !['APPLIED', 'SCREENED_OUT'].includes(selected.status)} className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{screenMutation.isPending ? 'Evaluating…' : 'Run eligibility screening'}</button>
            </> : <p className="py-10 text-center text-sm text-slate-500">Select an application to review.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
