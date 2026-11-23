import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, CheckCircle2, FileText, UserRound, Wallet } from 'lucide-react';
import { createOffer, getCandidate, listCandidates, listOnboardingTemplates } from '../recruitmentApi';

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export default function CreateJobOfferPage() {
  const [candidateId, setCandidateId] = useState('');
  const [startDate, setStartDate] = useState(dateOffset(45));
  const [expiresOn, setExpiresOn] = useState(dateOffset(14));
  const [salary, setSalary] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const candidatesQuery = useQuery({ queryKey: ['hr-recruitment-candidates'], queryFn: () => listCandidates() });
  const templatesQuery = useQuery({ queryKey: ['hr-onboarding-templates'], queryFn: listOnboardingTemplates });
  const candidates = (candidatesQuery.data?.rows ?? []).filter((candidate) => candidate.status === 'SELECTED');
  const candidateQuery = useQuery({
    queryKey: ['hr-recruitment-candidate', candidateId],
    queryFn: () => getCandidate(Number(candidateId)),
    enabled: Boolean(candidateId),
  });
  const candidate = candidateQuery.data;
  const templates = templatesQuery.data ?? [];
  const createMutation = useMutation({
    mutationFn: createOffer,
    onSuccess: async () => {
      setSaved(true);
      setError('');
      await queryClient.invalidateQueries({ queryKey: ['hr-recruitment-offers'] });
      navigate('/admin/hrms/recruitment/job-offers');
    },
    onError: (reason) => setError(reason.message),
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSaved(false);
    if (!candidate || !templateId) {
      setError('Select a candidate and an onboarding template.');
      return;
    }
    if (expiresOn < dateOffset(0) || expiresOn > startDate) {
      setError('Offer expiry must be today or later and no later than the proposed start date.');
      return;
    }
    try {
      await createMutation.mutateAsync({
        candidateId: candidate.id,
        designationId: candidate.requisition.designationId,
        gradeId: candidate.requisition.gradeId,
        startDate,
        expiresOn,
        proposedSalary: Number(salary),
        onboardingTemplateId: Number(templateId),
      });
    } catch {
      return;
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <div><Link to="/admin/hrms/recruitment/job-offers" className="text-sm text-slate-500 hover:text-slate-900">← Job offers</Link><p className="mt-4 text-sm font-medium text-blue-600">Recruitment / Offers</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Create job offer</h1><p className="mt-1 text-sm text-slate-500">Prepare proposed employment terms and the onboarding checklist for a selected candidate.</p></div>
        {saved && <p role="status" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={17} /> Offer draft created.</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <form onSubmit={submit} className="rounded-xl border bg-white p-5 sm:p-6">
            <h2 className="font-semibold text-slate-900">Offer details</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Selected candidate
                <select required value={candidateId} onChange={(event) => setCandidateId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border bg-white px-3 font-normal"><option value="">Select candidate</option>{candidates.map((item) => <option key={item.id} value={item.id}>{item.applicationNumber} · {item.firstName} {item.lastName}</option>)}</select>
                {candidatesQuery.isError && <span className="mt-1 block text-xs text-red-600">{candidatesQuery.error.message}</span>}
              </label>
              <label className="text-sm font-medium text-slate-700">Monthly salary (PKR)<input required type="number" min="0" step="0.01" value={salary} onChange={(event) => setSalary(event.target.value)} className="mt-2 h-11 w-full rounded-lg border px-3 font-normal" /></label>
              <label className="text-sm font-medium text-slate-700">Onboarding template<select required value={templateId} onChange={(event) => setTemplateId(event.target.value)} className="mt-2 h-11 w-full rounded-lg border bg-white px-3 font-normal"><option value="">Select template</option>{templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}</select>{templatesQuery.isError && <span className="mt-1 block text-xs text-red-600">{templatesQuery.error.message}</span>}</label>
              <label className="text-sm font-medium text-slate-700">Proposed joining date<input required type="date" min={dateOffset(0)} value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-2 h-11 w-full rounded-lg border px-3 font-normal" /></label>
              <label className="text-sm font-medium text-slate-700">Offer expiry date<input required type="date" min={dateOffset(0)} max={startDate} value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} className="mt-2 h-11 w-full rounded-lg border px-3 font-normal" /></label>
            </div>
            <div className="mt-6 flex justify-end"><button type="submit" disabled={createMutation.isPending || !candidates.length || !templates.length} className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{createMutation.isPending ? 'Saving…' : 'Save offer draft'}</button></div>
          </form>
          <aside className="h-fit rounded-xl border bg-white p-5">
            <h2 className="font-semibold text-slate-900">Offer summary</h2>
            {candidate ? <div className="mt-4 space-y-4 text-sm">
              <div className="flex gap-3"><UserRound size={17} className="text-slate-400" /><div><p className="text-xs text-slate-500">Candidate</p><p className="font-medium text-slate-800">{candidate.firstName} {candidate.lastName}</p></div></div>
              <div className="flex gap-3"><FileText size={17} className="text-slate-400" /><div><p className="text-xs text-slate-500">Designation</p><p className="font-medium text-slate-800">ID {candidate.requisition.designationId}</p></div></div>
              <div className="flex gap-3"><Wallet size={17} className="text-slate-400" /><div><p className="text-xs text-slate-500">Monthly salary</p><p className="font-medium text-slate-800">PKR {Number(salary || 0).toLocaleString('en-PK')}</p></div></div>
              <div className="flex gap-3"><CalendarDays size={17} className="text-slate-400" /><div><p className="text-xs text-slate-500">Joining date</p><p className="font-medium text-slate-800">{startDate}</p></div></div>
            </div> : <p className="mt-4 text-sm text-slate-500">Select a candidate to preview the offer.</p>}
            {!candidatesQuery.isPending && !candidates.length && <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">No board-selected candidates are available.</p>}
            {!templatesQuery.isPending && !templates.length && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Create an onboarding template before drafting an offer.</p>}
            <p className="mt-5 rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">The offer must be approved by a different user before it can be issued.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
