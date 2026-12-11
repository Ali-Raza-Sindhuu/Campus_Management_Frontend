import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus } from 'lucide-react';
import { apiDataClient } from '@/services/apiClient';
import { getApiErrorMessage } from '@/services/apiErrors';
import { endpoints } from '@/services/endpoints';
import type { ApiResponse } from '@/types/api';

type SchemeStatus = 'DRAFT' | 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
type SchemeCategory = 'MERIT' | 'MERIT_BASED' | 'ALUMNI' | 'NEED_BASED' | 'ORPHAN' | 'HAFIZ_QURAN' | 'KINSHIP' | 'EMPLOYEE_WARD' | 'ARMED_FORCES_WARD' | 'SPORTS' | 'DISABLED' | 'GENDER_TARGETED' | 'EXTERNAL' | 'INTERNATIONAL' | 'OTHER';
type BenefitType = 'PERCENT' | 'FIXED_AMOUNT' | 'FULL';

interface ScholarshipScheme {
  id: number;
  code: string;
  name: string;
  description: string | null;
  category: SchemeCategory;
  benefitType: BenefitType;
  benefitValue: number | null;
  isPublic: boolean;
  status: SchemeStatus;
  autoAward: boolean;
  bands?: MeritBand[];
}

interface MeritBand {
  id?: number;
  qualificationLevel: string | null;
  minPercentage: number;
  maxPercentage: number;
  awardPercent: number;
}

interface ScholarshipApplication {
  id: number;
  applicationId: number;
  schemeId: number;
  status: string;
  requestedPercent: number | null;
  rationale: string | null;
}

interface ScholarshipApplicationDetail {
  eligible: Array<{ scheme: ScholarshipScheme; eligible: boolean; reasons: string[]; suggestedPercent: number | null }>;
  applications: ScholarshipApplication[];
  awards: Array<{ id: number; status: string; benefitPercent?: number | null; benefitAmount?: number | string | null }>;
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

const categories: SchemeCategory[] = ['MERIT', 'MERIT_BASED', 'ALUMNI', 'NEED_BASED', 'ORPHAN', 'HAFIZ_QURAN', 'KINSHIP', 'EMPLOYEE_WARD', 'ARMED_FORCES_WARD', 'SPORTS', 'DISABLED', 'GENDER_TARGETED', 'EXTERNAL', 'INTERNATIONAL', 'OTHER'];
const statuses: SchemeStatus[] = ['DRAFT', 'ACTIVE', 'SUSPENDED', 'CLOSED'];
const input = 'mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';
const tabs = ['Scholarship schemes', 'Application review'] as const;
type Tab = (typeof tabs)[number];

export function AdminScholarshipsPage() {
  const [tab, setTab] = useState<Tab>('Scholarship schemes');
  return <div className="space-y-5">
    <header><p className="text-xs font-bold uppercase tracking-widest text-primary">Admissions and financial aid</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Scholarships</h1><p className="mt-1 text-sm text-slate-600">Manage scholarship schemes, merit bands, applicant reviews, and award status using the admissions API.</p></header>
    <nav className="flex gap-2 border-b border-slate-200">{tabs.map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === item ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}>{item}</button>)}</nav>
    {tab === 'Scholarship schemes' ? <SchemesPanel /> : <ApplicationsPanel />}
  </div>;
}

export function SchemesPanel() {
  const client = useQueryClient();
  const schemes = useQuery({
    queryKey: ['admin-scholarship-schemes'],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<ScholarshipScheme[]>>(endpoints.admin.scholarshipSchemes);
      return response.data.data;
    },
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const selected = schemes.data?.find((scheme) => scheme.id === selectedId);
  const detail = useQuery({
    queryKey: ['admin-scholarship-scheme', selectedId],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<ScholarshipScheme>>(endpoints.admin.scholarshipScheme(selectedId ?? 0));
      return response.data.data;
    },
    enabled: selectedId !== null,
  });
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SchemeCategory>('MERIT');
  const [benefitType, setBenefitType] = useState<BenefitType>('PERCENT');
  const [benefitValue, setBenefitValue] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [bands, setBands] = useState<MeritBand[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!detail.data) return;
    setCode(detail.data.code);
    setName(detail.data.name);
    setDescription(detail.data.description ?? '');
    setCategory(detail.data.category);
    setBenefitType(detail.data.benefitType);
    setBenefitValue(detail.data.benefitValue == null ? '' : String(detail.data.benefitValue));
    setIsPublic(Boolean(detail.data.isPublic));
    setBands(detail.data.bands ?? []);
  }, [detail.data]);
  function invalidate() {
    void client.invalidateQueries({ queryKey: ['admin-scholarship-schemes'] });
    if (selectedId !== null) void client.invalidateQueries({ queryKey: ['admin-scholarship-scheme', selectedId] });
  }
  const save = useMutation({
    mutationFn: async () => {
      const body = { code: code.trim(), name: name.trim(), description: description.trim() || null, category, benefitType, benefitValue: benefitValue ? Number(benefitValue) : null, isPublic };
      if (!body.code || !body.name || (benefitValue && !Number.isFinite(Number(benefitValue)))) throw new Error('Provide valid scheme details.');
      const response = creating
        ? await apiDataClient.post<Envelope<ScholarshipScheme>>(endpoints.admin.scholarshipSchemes, body)
        : await apiDataClient.patch<Envelope<ScholarshipScheme>>(endpoints.admin.scholarshipScheme(selectedId ?? 0), body);
      return response.data.data;
    },
    onSuccess: async (scheme) => {
      setError('');
      setCreating(false);
      setSelectedId(scheme.id);
      await client.invalidateQueries({ queryKey: ['admin-scholarship-schemes'] });
      await client.invalidateQueries({ queryKey: ['admin-scholarship-scheme', scheme.id] });
    },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Scholarship scheme could not be saved.')),
  });
  const saveBands = useMutation({
    mutationFn: async () => {
      if (selectedId === null) throw new Error('Choose a scheme first.');
      const response = await apiDataClient.put<Envelope<MeritBand[]>>(endpoints.admin.scholarshipSchemeBands(selectedId), { bands });
      return response.data.data;
    },
    onSuccess: async (updated) => {
      setBands(updated);
      setError('');
      await client.invalidateQueries({ queryKey: ['admin-scholarship-scheme', selectedId] });
    },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Merit bands could not be saved.')),
  });
  const changeStatus = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'activate' | 'suspend' | 'close' }) => {
      const response = await apiDataClient.post<Envelope<ScholarshipScheme>>(endpoints.admin.scholarshipSchemeAction(id, action), {});
      return response.data.data;
    },
    onSuccess: () => { setError(''); invalidate(); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Scheme status could not be changed.')),
  });

  function selectScheme(scheme: ScholarshipScheme) {
    setCreating(false);
    setSelectedId(scheme.id);
    setError('');
  }
  function newScheme() {
    setCreating(true);
    setSelectedId(null);
    setCode('');
    setName('');
    setDescription('');
    setCategory('MERIT');
    setBenefitType('PERCENT');
    setBenefitValue('');
    setIsPublic(false);
    setBands([]);
    setError('');
  }

  return <div className="grid gap-5 xl:grid-cols-[minmax(240px,0.8fr)_minmax(0,2fr)]">
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b p-4"><h2 className="font-bold">Schemes</h2><button type="button" onClick={newScheme} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white"><Plus className="size-4" /> New</button></div>
      {schemes.isPending && <p className="p-4 text-sm text-slate-500">Loading schemes…</p>}
      {schemes.isError && <p className="p-4 text-sm text-rose-700">Unable to load schemes.</p>}
      <div className="divide-y">{schemes.data?.map((scheme) => <button key={scheme.id} type="button" onClick={() => selectScheme(scheme)} className={`block w-full p-4 text-left hover:bg-slate-50 ${selectedId === scheme.id ? 'bg-sky-50' : ''}`}><span className="font-semibold">{scheme.name}</span><span className="mt-1 block text-xs text-slate-500">{scheme.code} · {scheme.status} · {scheme.isPublic ? 'Public' : 'Internal'}</span></button>)}</div>
      {!schemes.isPending && !schemes.isError && !schemes.data?.length && <p className="p-4 text-sm text-slate-500">No scholarship schemes have been configured.</p>}
    </section>
    <section className="space-y-5">
      {(creating || selectedId !== null) ? <>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{creating ? 'Create scheme' : `${selected?.name ?? 'Scholarship scheme'} · ${selected?.status ?? ''}`}</h2>{selected && selected.status === 'DRAFT' && <button type="button" onClick={() => changeStatus.mutate({ id: selected.id, action: 'activate' })} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Activate</button>}</div>
          {detail.isPending && !creating ? <p className="text-sm text-slate-500">Loading scheme…</p> : <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">Code<input className={input} value={code} onChange={(event) => setCode(event.target.value)} disabled={Boolean(selected && selected.status !== 'DRAFT')} /></label>
            <label className="text-xs font-semibold">Name<input className={input} value={name} onChange={(event) => setName(event.target.value)} disabled={Boolean(selected && selected.status !== 'DRAFT')} /></label>
            <label className="text-xs font-semibold">Category<select className={input} value={category} onChange={(event) => setCategory(event.target.value as SchemeCategory)} disabled={Boolean(selected && selected.status !== 'DRAFT')}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label className="text-xs font-semibold">Benefit type<select className={input} value={benefitType} onChange={(event) => setBenefitType(event.target.value as BenefitType)} disabled={Boolean(selected && selected.status !== 'DRAFT')}><option>PERCENT</option><option>FIXED_AMOUNT</option><option>FULL</option></select></label>
            <label className="text-xs font-semibold">Benefit value<input className={input} type="number" min="0" value={benefitValue} onChange={(event) => setBenefitValue(event.target.value)} disabled={Boolean(selected && selected.status !== 'DRAFT')} /></label>
            <label className="text-xs font-semibold sm:col-span-2">Description<textarea className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 p-3 text-sm" value={description} onChange={(event) => setDescription(event.target.value)} disabled={Boolean(selected && selected.status !== 'DRAFT')} /></label>
            <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2"><input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} disabled={Boolean(selected && selected.status !== 'DRAFT')} />Show on the public Scholarships page</label>
          </div>}
          {(!selected || selected.status === 'DRAFT') && <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{save.isPending ? 'Saving…' : creating ? 'Create scheme' : 'Save scheme'}</button>}
          {selected && selected.status !== 'CLOSED' && selected.status !== 'DRAFT' && <div className="mt-4 flex gap-2"><button type="button" onClick={() => changeStatus.mutate({ id: selected.id, action: selected.status === 'ACTIVE' ? 'suspend' : 'activate' })} className="rounded-lg border px-3 py-2 text-xs font-semibold">{selected.status === 'ACTIVE' ? 'Suspend' : 'Activate'}</button><button type="button" onClick={() => changeStatus.mutate({ id: selected.id, action: 'close' })} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Close</button></div>}
        </div>
        {selectedId !== null && selected?.category === 'MERIT' || selectedId !== null && selected?.category === 'MERIT_BASED' ? <MeritBands bands={bands} disabled={selected?.status !== 'DRAFT' || saveBands.isPending} onChange={setBands} onSave={() => saveBands.mutate()} saving={saveBands.isPending} /> : null}
      </> : <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">Choose a scheme or create one to edit its details.</p>}
      {error && <ErrorBanner message={error} />}
    </section>
  </div>;
}

function MeritBands({ bands, disabled, onChange, onSave, saving }: { bands: MeritBand[]; disabled: boolean; onChange: (bands: MeritBand[]) => void; onSave: () => void; saving: boolean }) {
  function update(index: number, field: keyof MeritBand, value: string) {
    onChange(bands.map((band, bandIndex) => bandIndex === index
      ? { ...band, [field]: field === 'qualificationLevel' ? value || null : Number(value) }
      : band));
  }
  return <section className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-bold">Merit bands</h2><p className="text-xs text-slate-500">Saved only while the scheme is a draft.</p></div><button type="button" disabled={disabled} onClick={() => onChange([...bands, { qualificationLevel: null, minPercentage: 0, maxPercentage: 100, awardPercent: 0 }])} className="rounded border px-3 py-2 text-xs disabled:opacity-50">Add band</button></div>
    {!bands.length && <p className="mt-3 text-sm text-slate-500">No merit bands configured.</p>}
    <div className="mt-3 space-y-3">{bands.map((band, index) => <div key={band.id ?? index} className="grid gap-2 sm:grid-cols-4"><label className="text-[11px] font-semibold">Qualification<input className={input} value={band.qualificationLevel ?? ''} disabled={disabled} onChange={(event) => update(index, 'qualificationLevel', event.target.value)} /></label><label className="text-[11px] font-semibold">Minimum %<input className={input} type="number" value={band.minPercentage} disabled={disabled} onChange={(event) => update(index, 'minPercentage', event.target.value)} /></label><label className="text-[11px] font-semibold">Maximum %<input className={input} type="number" value={band.maxPercentage} disabled={disabled} onChange={(event) => update(index, 'maxPercentage', event.target.value)} /></label><label className="text-[11px] font-semibold">Award %<input className={input} type="number" value={band.awardPercent} disabled={disabled} onChange={(event) => update(index, 'awardPercent', event.target.value)} /></label></div>)}</div>
    {!disabled && <button type="button" onClick={onSave} className="mt-4 rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary">{saving ? 'Saving…' : 'Save merit bands'}</button>}
  </section>;
}

export function ApplicationsPanel() {
  const client = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ScholarshipApplication | null>(null);
  const [applicationId, setApplicationId] = useState('');
  const [error, setError] = useState('');
  const pageSize = 50;
  const queue = useQuery({
    queryKey: ['admin-scholarship-applications', status, page],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<ScholarshipApplication[]> & { meta: { page: number; pageSize: number; total: number } }>(endpoints.admin.scholarshipApplications, {
        params: { status: status || undefined, page, pageSize },
      });
      return { rows: response.data.data, meta: response.data.meta };
    },
  });
  const autoEvaluate = useMutation({
    mutationFn: async () => {
      if (!applicationId || !Number.isSafeInteger(Number(applicationId))) throw new Error('Enter a valid application ID.');
      const response = await apiDataClient.post<Envelope<unknown[]>>(endpoints.admin.scholarshipAutoEvaluate(Number(applicationId)), {});
      return response.data.data;
    },
    onSuccess: async () => { setError(''); await client.invalidateQueries({ queryKey: ['admin-scholarship-applications'] }); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Merit evaluation failed.')),
  });
  const review = useMutation({
    mutationFn: async ({ id, action, notes }: { id: number; action: string; notes: string }) => {
      const response = await apiDataClient.post<Envelope<unknown>>(endpoints.admin.scholarshipApplicationReview(id), {
        action, notes: notes.trim() || null,
      });
      return response.data.data;
    },
    onSuccess: async () => { setError(''); await client.invalidateQueries({ queryKey: ['admin-scholarship-applications'] }); if (selected) await client.invalidateQueries({ queryKey: ['admin-scholarship-application-detail', selected.applicationId] }); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Scholarship review action failed.')),
  });
  const totalPages = queue.data ? Math.max(1, Math.ceil(queue.data.meta.total / queue.data.meta.pageSize)) : 1;
  return <div className="space-y-4">
    <section className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <label className="text-xs font-semibold">Review status<select className={input} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{['APPLIED', 'UNDER_REVIEW', 'DOCUMENTS_REQUIRED', 'RECOMMENDED', 'APPROVED', 'REJECTED', 'WITHDRAWN', 'CANCELLED', 'WAITLISTED'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="text-xs font-semibold">Application ID for auto-evaluation<input className={input} inputMode="numeric" value={applicationId} onChange={(event) => setApplicationId(event.target.value.replace(/\D/g, ''))} /></label>
      <button type="button" disabled={autoEvaluate.isPending || !applicationId} onClick={() => autoEvaluate.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{autoEvaluate.isPending ? 'Evaluating…' : 'Auto-evaluate merit'}</button>
    </section>
    {queue.isError && <ErrorBanner message={getApiErrorMessage(queue.error, 'Scholarship review queue is unavailable.')} />}
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Application</th><th className="p-3">Scheme</th><th className="p-3">Status</th><th className="p-3">Requested %</th><th className="p-3" /></tr></thead><tbody className="divide-y">{queue.isPending && <tr><td colSpan={5} className="p-6 text-center text-slate-500">Loading applications…</td></tr>}
        {queue.data?.rows.map((item) => <tr key={item.id}><td className="p-3">#{item.applicationId}</td><td className="p-3">#{item.schemeId}</td><td className="p-3">{item.status}</td><td className="p-3">{item.requestedPercent ?? '—'}</td><td className="p-3 text-right"><button type="button" onClick={() => setSelected(item)} className="rounded border px-3 py-1.5 text-xs">Review</button></td></tr>)}
        {!queue.isPending && !queue.isError && !queue.data?.rows.length && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No scholarship applications in this queue.</td></tr>}</tbody></table></div>
      <footer className="flex justify-between border-t p-3 text-xs"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Previous</button><span>Page {page} of {totalPages} · {queue.data?.meta.total ?? 0} applications</span><button type="button" disabled={!queue.data || page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Next</button></footer>
    </section>
    {selected && <ReviewPanel application={selected} reviewPending={review.isPending} onClose={() => setSelected(null)} onReview={(action, notes) => review.mutate({ id: selected.id, action, notes })} error={error} />}
    {error && !selected && <ErrorBanner message={error} />}
  </div>;
}

function ReviewPanel({ application, reviewPending, onClose, onReview, error }: { application: ScholarshipApplication; reviewPending: boolean; onClose: () => void; onReview: (action: string, notes: string) => void; error: string }) {
  const [notes, setNotes] = useState('');
  const detail = useQuery({
    queryKey: ['admin-scholarship-application-detail', application.applicationId],
    queryFn: async () => {
      const response = await apiDataClient.get<Envelope<ScholarshipApplicationDetail>>(
        endpoints.admin.applicationScholarships(application.applicationId),
      );
      return response.data.data;
    },
  });
  const autoApply = useQueryClient();
  const [awardStatus, setAwardStatus] = useState('ACTIVE');
  const [awardReason, setAwardReason] = useState('');
  const [actionError, setActionError] = useState('');
  const awardStatusMutation = useMutation({
    mutationFn: async (awardId: number) => {
      const response = await apiDataClient.post<Envelope<unknown>>(
        endpoints.admin.scholarshipAwardStatus(awardId),
        { status: awardStatus, reason: awardReason.trim() || null },
      );
      return response.data.data;
    },
    onSuccess: async () => { setActionError(''); await autoApply.invalidateQueries({ queryKey: ['admin-scholarship-application-detail', application.applicationId] }); },
    onError: (cause) => setActionError(getApiErrorMessage(cause, 'Award status could not be changed.')),
  });
  const respond = useMutation({
    mutationFn: async ({ awardId, accept }: { awardId: number; accept: boolean }) => {
      const response = await apiDataClient.post<Envelope<unknown>>(endpoints.admin.scholarshipAwardRespond(awardId), { accept });
      return response.data.data;
    },
    onSuccess: async () => { setActionError(''); await autoApply.invalidateQueries({ queryKey: ['admin-scholarship-application-detail', application.applicationId] }); },
    onError: (cause) => setActionError(getApiErrorMessage(cause, 'Award response could not be saved.')),
  });
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><section role="dialog" aria-modal="true" aria-label="Review scholarship application" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5">
    <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Application #{application.applicationId} · Scheme #{application.schemeId}</h2><button type="button" onClick={onClose} className="rounded border px-3 py-1.5 text-xs">Close</button></div>
    <p className="mt-2 text-sm text-slate-600">Application review #{application.id}: {application.status}</p>
    <label className="mt-4 block text-xs font-semibold">Review notes<textarea className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 p-3 text-sm" value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
    <div className="mt-3 flex flex-wrap gap-2">{(['REQUEST_DOCUMENTS', 'UNDER_REVIEW', 'RECOMMEND', 'APPROVE', 'REJECT', 'WITHDRAW'] as const).map((action) => <button key={action} type="button" disabled={reviewPending} onClick={() => onReview(action, notes)} className="rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50">{action.replace('_', ' ')}</button>)}</div>
    {detail.isPending && <p className="mt-4 text-sm text-slate-500">Loading associated awards…</p>}
    {detail.isError && <ErrorBanner message={getApiErrorMessage(detail.error, 'Associated awards are unavailable.')} />}
    {detail.data?.awards.map((award) => <div key={award.id} className="mt-4 rounded-lg border border-slate-200 p-4"><p className="font-semibold">Award #{award.id} · {award.status}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={respond.isPending} onClick={() => respond.mutate({ awardId: award.id, accept: true })} className="rounded bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Record acceptance</button><button type="button" disabled={respond.isPending} onClick={() => respond.mutate({ awardId: award.id, accept: false })} className="rounded border px-3 py-2 text-xs disabled:opacity-50">Record decline</button><select className="h-9 rounded border px-2 text-xs" value={awardStatus} onChange={(event) => setAwardStatus(event.target.value)}>{['SUSPENDED', 'REVOKED', 'ACTIVE', 'COMPLETED', 'EXPIRED'].map((status) => <option key={status}>{status}</option>)}</select><input className="h-9 min-w-36 rounded border px-2 text-xs" placeholder="Reason (optional)" value={awardReason} onChange={(event) => setAwardReason(event.target.value)} /><button type="button" disabled={awardStatusMutation.isPending} onClick={() => awardStatusMutation.mutate(award.id)} className="rounded border px-3 py-2 text-xs disabled:opacity-50">Update award status</button></div></div>)}
    {(error || actionError) && <ErrorBanner message={error || actionError} />}
  </section></div>;
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}
