import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { apiDataClient } from '@/services/apiClient';
import { getApiErrorMessage } from '@/services/apiErrors';
import { endpoints } from '@/services/endpoints';
import type { ApiResponse } from '@/types/api';

interface EligibleScholarship {
  scheme: { id: number; code: string; name: string; description: string | null; category: string };
  eligible: boolean;
  reasons: string[];
  suggestedPercent: number | null;
}

interface ApplicantScholarshipData {
  applications: Array<{ id: number; schemeId: number; status: string; requestedPercent: number | null }>;
  awards: Array<{ id: number; status: string; benefitPercent?: number | null; benefitAmount?: number | string | null }>;
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export function ApplicantScholarshipsPanel({ applicationId }: { applicationId: number }) {
  const client = useQueryClient();
  const [rationale, setRationale] = useState('');
  const [error, setError] = useState('');
  const eligible = useQuery({
    queryKey: ['applicant-scholarship-eligibility', applicationId],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<EligibleScholarship[]>>(
        endpoints.student.applicationEligibleScholarships(applicationId),
      );
      return response.data.data;
    },
  });
  const records = useQuery({
    queryKey: ['applicant-scholarship-records', applicationId],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<ApplicantScholarshipData>>(
        endpoints.student.applicationScholarships(applicationId),
      );
      return response.data.data;
    },
  });
  const appliedSchemeIds = new Set(records.data?.applications.map((item) => item.schemeId) ?? []);
  const apply = useMutation({
    mutationFn: async (schemeId: number) => {
      const response = await apiDataClient.post<Envelope<{ id: number }>>(
        endpoints.student.applicationScholarships(applicationId),
        { schemeId, rationale: rationale.trim() || null },
      );
      return response.data.data;
    },
    onSuccess: async () => {
      setError('');
      setRationale('');
      await Promise.all([
        client.invalidateQueries({ queryKey: ['applicant-scholarship-records', applicationId] }),
        client.invalidateQueries({ queryKey: ['applicant-scholarship-eligibility', applicationId] }),
      ]);
    },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Scholarship application could not be submitted.')),
  });
  const respond = useMutation({
    mutationFn: async ({ awardId, accept }: { awardId: number; accept: boolean }) => {
      const response = await apiDataClient.post<Envelope<unknown>>(
        endpoints.student.respondToScholarshipAward(awardId),
        { accept },
      );
      return response.data.data;
    },
    onSuccess: async () => { setError(''); await client.invalidateQueries({ queryKey: ['applicant-scholarship-records', applicationId] }); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Scholarship award response could not be saved.')),
  });

  return <section className="space-y-4 border-t pt-5">
    <header><p className="text-xs font-bold uppercase tracking-widest text-primary">Funding opportunities</p><h2 className="mt-1 text-lg font-bold text-slate-900">Scholarships for this application</h2></header>
    {eligible.isPending && <p className="text-sm text-slate-500">Checking scholarship eligibility…</p>}
    {eligible.isError && <ErrorBanner message={getApiErrorMessage(eligible.error, 'Scholarship eligibility is unavailable.')} />}
    {!eligible.isPending && !eligible.isError && eligible.data?.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">No active scholarship schemes are available for this application.</p>}
    {eligible.data?.map((item) => {
      const alreadyApplied = appliedSchemeIds.has(item.scheme.id);
      return <article key={item.scheme.id} className="rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-slate-900">{item.scheme.name}</h3><p className="text-xs text-slate-500">{item.scheme.code} · {item.scheme.category}</p>{item.scheme.description && <p className="mt-2 text-sm text-slate-600">{item.scheme.description}</p>}</div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.eligible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{item.eligible ? 'Eligible' : 'Not eligible'}</span></div>
        {item.reasons.length > 0 && <ul className="mt-3 list-inside list-disc text-xs text-slate-600">{item.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
        {item.suggestedPercent !== null && <p className="mt-2 text-xs text-slate-600">Merit evaluation suggests {item.suggestedPercent}%.</p>}
        {item.eligible && <div className="mt-3 flex flex-wrap gap-2"><input aria-label={`Rationale for ${item.scheme.name}`} className="h-9 min-w-48 flex-1 rounded-lg border border-slate-200 px-3 text-xs" placeholder="Optional application rationale" value={rationale} onChange={(event) => setRationale(event.target.value)} /><button type="button" disabled={alreadyApplied || apply.isPending} onClick={() => apply.mutate(item.scheme.id)} className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{alreadyApplied ? 'Application submitted' : 'Apply for scholarship'}</button></div>}
      </article>;
    })}
    {records.isError && <ErrorBanner message={getApiErrorMessage(records.error, 'Submitted scholarship records are unavailable.')} />}
    {records.data?.applications.length ? <div className="rounded-lg bg-slate-50 p-4"><h3 className="text-sm font-bold">Your scholarship applications</h3><ul className="mt-2 space-y-1 text-xs">{records.data.applications.map((item) => <li key={item.id}>Scheme #{item.schemeId} · {item.status}{item.requestedPercent !== null ? ` · ${item.requestedPercent}% requested` : ''}</li>)}</ul></div> : null}
    {records.data?.awards.length ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4"><h3 className="text-sm font-bold">Scholarship awards</h3><ul className="mt-2 space-y-3">{records.data.awards.map((award) => <li key={award.id} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>Award #{award.id} · {award.status}</span>{award.status === 'OFFERED' && <span className="flex gap-2"><button type="button" disabled={respond.isPending} onClick={() => respond.mutate({ awardId: award.id, accept: true })} className="rounded bg-emerald-700 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Accept</button><button type="button" disabled={respond.isPending} onClick={() => respond.mutate({ awardId: award.id, accept: false })} className="rounded border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-50">Decline</button></span>}</li>)}</ul></div> : null}
    {error && <ErrorBanner message={error} />}
  </section>;
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}
