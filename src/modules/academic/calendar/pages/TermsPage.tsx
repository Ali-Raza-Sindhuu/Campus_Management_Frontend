import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ApiError } from '@/shared/api/errors';
import {
  createTerm,
  getCurrentTermProgress,
  listAcademicYears,
  listTerms,
  setCurrentTerm,
  transitionTerm,
  updateTerm,
  type Term,
  type TermInput,
  type TermStatus,
  type TermTransition,
  type TermType,
} from '../api/calendarApi';

type TermForm = Omit<TermInput, 'academicYearId' | 'sequence'> & { academicYearId: string; sequence: string };
type DateKey = 'registrationStart' | 'registrationEnd' | 'addDropEnd' | 'withdrawalDeadline' | 'examStart' | 'examEnd' | 'resultPublishDate';
const dateFields: Array<{ key: DateKey; label: string }> = [
  { key: 'registrationStart', label: 'Registration opens' },
  { key: 'registrationEnd', label: 'Registration closes' },
  { key: 'addDropEnd', label: 'Add/drop deadline' },
  { key: 'withdrawalDeadline', label: 'Withdrawal deadline' },
  { key: 'examStart', label: 'Exams begin' },
  { key: 'examEnd', label: 'Exams end' },
  { key: 'resultPublishDate', label: 'Results publish' },
];
const workflow: Array<{ status: TermStatus; label: string }> = [
  { status: 'planned', label: 'Planned' },
  { status: 'registration_open', label: 'Registration open' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'exams', label: 'Exams' },
  { status: 'grading', label: 'Grading' },
  { status: 'closed', label: 'Closed' },
];
const nextAction: Partial<Record<TermStatus, { action: TermTransition; label: string }>> = {
  planned: { action: 'open-registration', label: 'Open registration' },
  registration_open: { action: 'start', label: 'Start term' },
  in_progress: { action: 'begin-exams', label: 'Begin exams' },
  exams: { action: 'begin-grading', label: 'Begin grading' },
  grading: { action: 'close', label: 'Close term' },
};

function blankForm(defaultYearId = ''): TermForm {
  return {
    academicYearId: defaultYearId,
    name: '',
    type: 'fall',
    sequence: '',
    startDate: '',
    endDate: '',
    registrationStart: '',
    registrationEnd: '',
    addDropEnd: '',
    withdrawalDeadline: '',
    examStart: '',
    examEnd: '',
    resultPublishDate: '',
    notes: '',
  };
}

function fromTerm(term: Term): TermForm {
  return {
    academicYearId: String(term.academicYearId),
    name: term.name,
    type: term.type,
    sequence: String(term.sequence),
    startDate: term.startDate.slice(0, 10),
    endDate: term.endDate.slice(0, 10),
    registrationStart: term.registrationStart?.slice(0, 10) ?? '',
    registrationEnd: term.registrationEnd?.slice(0, 10) ?? '',
    addDropEnd: term.addDropEnd?.slice(0, 10) ?? '',
    withdrawalDeadline: term.withdrawalDeadline?.slice(0, 10) ?? '',
    examStart: term.examStart?.slice(0, 10) ?? '',
    examEnd: term.examEnd?.slice(0, 10) ?? '',
    resultPublishDate: term.resultPublishDate?.slice(0, 10) ?? '',
    notes: term.notes ?? '',
  };
}

function toInput(form: TermForm): TermInput {
  return {
    academicYearId: Number(form.academicYearId),
    name: form.name.trim(),
    type: form.type,
    sequence: Number(form.sequence),
    startDate: form.startDate,
    endDate: form.endDate,
    registrationStart: form.registrationStart || null,
    registrationEnd: form.registrationEnd || null,
    addDropEnd: form.addDropEnd || null,
    withdrawalDeadline: form.withdrawalDeadline || null,
    examStart: form.examStart || null,
    examEnd: form.examEnd || null,
    resultPublishDate: form.resultPublishDate || null,
    notes: form.notes?.trim() || null,
  };
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission to manage academic terms.';
  if (error instanceof ApiError) return error.apiMessage;
  return error instanceof Error ? error.message : 'The request could not be completed.';
}

function ProgressStepper({ status }: { status: TermStatus }) {
  const activeIndex = workflow.findIndex((step) => step.status === status);
  return <ol aria-label="Term status progress" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
    {workflow.map((step, index) => <li key={step.status} aria-current={index === activeIndex ? 'step' : undefined} className={`rounded border p-2 text-center text-xs ${index < activeIndex ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : index === activeIndex ? 'border-sky-400 bg-sky-50 font-semibold text-sky-900' : 'border-slate-200 text-slate-500'}`}>{step.label}</li>)}
  </ol>;
}

export function TermsPage() {
  const client = useQueryClient();
  const [form, setForm] = useState<TermForm | null>(null);
  const [editing, setEditing] = useState<Term | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [currentPrompt, setCurrentPrompt] = useState<Term | null>(null);
  const [transitionPrompt, setTransitionPrompt] = useState<{ term: Term; action: TermTransition; label: string } | null>(null);
  const yearsQuery = useQuery({ queryKey: ['academic-years'], queryFn: listAcademicYears });
  const termsQuery = useQuery({ queryKey: ['academic-terms'], queryFn: listTerms });
  const currentQuery = useQuery({ queryKey: ['academic-current-term'], queryFn: getCurrentTermProgress });
  const terms = termsQuery.data?.items ?? [];
  const years = yearsQuery.data?.items ?? [];
  const currentTerm = currentQuery.data?.term ?? null;
  const selectedTerm = useMemo(
    () => terms.find((term) => term.id === selectedId) ?? (selectedId === null ? currentTerm : null),
    [currentTerm, selectedId, terms],
  );
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};
  const refreshCalendar = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['academic-terms'] }),
      client.invalidateQueries({ queryKey: ['academic-current-term'] }),
      client.invalidateQueries({ queryKey: ['academic-years'] }),
      client.invalidateQueries({ queryKey: ['academic-term-selector'] }),
    ]);
  };
  const saveMutation = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Enter term details before saving.');
      const input = toInput(form);
      return editing ? updateTerm(editing.id, input) : createTerm(input);
    },
    onSuccess: async () => { setError(null); setForm(null); setEditing(null); await refreshCalendar(); },
    onError: setError,
  });
  const currentMutation = useMutation({
    mutationFn: setCurrentTerm,
    onSuccess: async (term) => { setError(null); setSelectedId(term.id); await refreshCalendar(); },
    onError: setError,
  });
  const transitionMutation = useMutation({
    mutationFn: (input: { termId: number; action: TermTransition }) => transitionTerm(input.termId, input.action),
    onSuccess: async (term) => { setError(null); setTransitionPrompt(null); setSelectedId(term.id); await refreshCalendar(); },
    onError: setError,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || !form.academicYearId || !form.name.trim() || !form.sequence || !form.startDate || !form.endDate) {
      setError(new Error('Academic year, term name, sequence, teaching start, and teaching end are required.'));
      return;
    }
    if (form.startDate >= form.endDate) {
      setError(new Error('Teaching start must be before teaching end.'));
      return;
    }
    saveMutation.mutate();
  }

  return (
    <main className="space-y-5">
      <PageHeader title="Academic Terms" subtitle="Configure term dates, set the current term, and advance terms through the guarded workflow." />
      {error !== null && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{errorMessage(error)}</p>}
      {termsQuery.isPending && <p role="status">Loading terms…</p>}
      {termsQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{errorMessage(termsQuery.error)}</p>}
      {currentQuery.isError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{errorMessage(currentQuery.error)}</p>}

      <section className="space-y-3 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Current term progress</h2>
            {currentQuery.isPending ? <p role="status" className="text-sm text-slate-500">Loading current-term progress…</p>
              : currentTerm ? <><p className="text-sm text-slate-600">{currentTerm.name} · {currentTerm.academicYear?.name ?? ''}</p><p className="mt-1 text-sm">Phase: <b>{currentTerm.computedPhase ?? currentTerm.status}</b> · {currentQuery.data?.progressPercent ?? 0}% elapsed</p></>
                : <p className="text-sm text-slate-500">No current term is configured.</p>}
          </div>
          {currentQuery.data?.nextImportantDate && <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900">Next: {currentQuery.data.nextImportantDate.name} · {currentQuery.data.nextImportantDate.date} ({currentQuery.data.nextImportantDate.daysRemaining} days)</p>}
        </div>
        {(selectedTerm ?? currentTerm) && <ProgressStepper status={(selectedTerm ?? currentTerm)!.status} />}
        {currentTerm && <div className="h-2 overflow-hidden rounded bg-slate-100" role="progressbar" aria-label="Current term elapsed percentage" aria-valuenow={currentQuery.data?.progressPercent ?? 0} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-rose-700" style={{ width: `${currentQuery.data?.progressPercent ?? 0}%` }} />
        </div>}
      </section>

      <section className="rounded-xl border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-semibold">Terms</h2><Button type="button" onClick={() => { setEditing(null); setForm(blankForm(String(years[0]?.id ?? ''))); setError(null); }}>New term</Button></div>
        {terms.length === 0 && !termsQuery.isPending && !termsQuery.isError && <p className="mb-3 text-sm text-slate-500">No terms have been configured.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50"><tr>{['Term', 'Academic year', 'Teaching dates', 'Status', 'Actions'].map((label) => <th className="px-3 py-2" key={label}>{label}</th>)}</tr></thead>
            <tbody>{terms.map((term) => {
              const action = nextAction[term.status];
              return <tr className={`border-b last:border-0 ${selectedTerm?.id === term.id ? 'bg-sky-50/50' : ''}`} key={term.id}>
                <td className="px-3 py-3"><button type="button" className="font-medium underline-offset-2 hover:underline" onClick={() => setSelectedId(term.id)}>{term.name}</button>{term.isCurrent && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Current</span>}</td>
                <td className="px-3 py-3">{term.academicYear?.name ?? years.find((year) => year.id === term.academicYearId)?.name ?? `Year ${term.academicYearId}`}</td>
                <td className="px-3 py-3">{term.startDate.slice(0, 10)} – {term.endDate.slice(0, 10)}</td>
                <td className="px-3 py-3">{term.status.replaceAll('_', ' ')}</td>
                <td className="px-3 py-3"><div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setEditing(term); setForm(fromTerm(term)); setError(null); }}>Edit dates</Button>
                  {!term.isCurrent && term.status !== 'closed' && <Button size="sm" variant="outline" disabled={currentMutation.isPending} onClick={() => setCurrentPrompt(term)}>Set current</Button>}
                  {action && <Button size="sm" disabled={transitionMutation.isPending} onClick={() => setTransitionPrompt({ term, ...action })}>{action.label}</Button>}
                </div></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </section>

      {form && <section className="rounded-xl border bg-white p-4">
        <h2 className="mb-3 font-semibold">{editing ? `Edit ${editing.name}` : 'Create term'}</h2>
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={submit}>
          <label className="text-sm">Academic year<select className="mt-1 h-10 w-full rounded-md border px-3" required value={form.academicYearId} onChange={(event) => setForm({ ...form, academicYearId: event.target.value })}><option value="">Select year</option>{years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</select>{fieldErrors.academicYearId?.map((message) => <span className="text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <label className="text-sm">Term name<Input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />{fieldErrors.name?.map((message) => <span className="text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <label className="text-sm">Term type<select className="mt-1 h-10 w-full rounded-md border px-3" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as TermType })}>{(['fall', 'spring', 'summer', 'other'] as const).map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}</select></label>
          <label className="text-sm">Sequence<Input required type="number" min={1} step={1} value={form.sequence} onChange={(event) => setForm({ ...form, sequence: event.target.value })} />{fieldErrors.sequence?.map((message) => <span className="text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <label className="text-sm">Teaching starts<Input required type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />{fieldErrors.startDate?.map((message) => <span className="text-xs text-rose-700" key={message}>{message}</span>)}</label>
          <label className="text-sm">Teaching ends<Input required type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />{fieldErrors.endDate?.map((message) => <span className="text-xs text-rose-700" key={message}>{message}</span>)}</label>
          {dateFields.map(({ key, label }) => <label className="text-sm" key={key}>{label}<Input type="date" value={form[key] ?? ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />{fieldErrors[key]?.map((message) => <span className="text-xs text-rose-700" key={message}>{message}</span>)}</label>)}
          <label className="text-sm sm:col-span-2 lg:col-span-4">Notes<textarea className="mt-1 min-h-20 w-full rounded-md border p-2" maxLength={5000} value={form.notes ?? ''} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-4"><Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? 'Saving…' : editing ? 'Save dates' : 'Create term'}</Button><Button type="button" variant="outline" onClick={() => { setForm(null); setEditing(null); }}>Cancel</Button></div>
        </form>
      </section>}

      <ConfirmDialog
        open={currentPrompt !== null}
        title={`Set ${currentPrompt?.name ?? 'term'} as current?`}
        description="This changes the current academic term for the institution. Changing the term you are viewing in the header does not change this setting."
        confirmLabel={currentMutation.isPending ? 'Updating…' : 'Set as current'}
        onCancel={() => setCurrentPrompt(null)}
        onConfirm={() => {
          if (!currentPrompt || currentMutation.isPending) return;
          currentMutation.mutate(currentPrompt.id);
          setCurrentPrompt(null);
        }}
      />
      <ConfirmDialog
        open={!!transitionPrompt}
        title={`${transitionPrompt?.label ?? 'Transition'}?`}
        description={`${transitionPrompt?.term.name ?? 'This term'} will transition to the next legal workflow status.`}
        confirmLabel={transitionMutation.isPending ? 'Updating…' : 'Confirm transition'}
        onCancel={() => setTransitionPrompt(null)}
        onConfirm={() => {
          if (!transitionPrompt || transitionMutation.isPending) return;
          transitionMutation.mutate({ termId: transitionPrompt.term.id, action: transitionPrompt.action });
        }}
      >
        {transitionPrompt?.action === 'open-registration' && transitionPrompt.term.offeringCount === 0 && <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Warning: no course offerings exist for this term. The backend records this warning when registration opens.</p>}
        {transitionPrompt?.action === 'close' && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">The backend will reject closure while any result remains unpublished.</p>}
      </ConfirmDialog>
    </main>
  );
}
