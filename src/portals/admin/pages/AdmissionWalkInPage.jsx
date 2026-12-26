import { useEffect, useState } from 'react';
import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, CircleDollarSign, Clock3, FileCheck2, Receipt } from 'lucide-react';
import { useApplicationMutations, useApplyOptions } from '@/features/admissions/queries';
import { emptyApplication, walkInSchema } from '@/features/admissions/schemas';
import { AcademicsSection, FormSection, GuardianSection, PersonalSection, PreferencesSection } from '@/features/admissions/components/ApplicationSections';
import { Button, EmptyState, Field, FormBar, Input, QueryState, Skeleton, Textarea } from '@/shared/ui';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/**
 * A-313 Walk-in application (docs/13 §7.0) — the admissions office enters an in-person application (channel: walk_in).
 * Same record as P-04 online. Layout: numbered step rail with completion checks (design ref 02) beside the form sections.
 */
export default function AdmissionWalkInPage() {
  useDocumentTitle('Walk-in application');
  const options = useApplyOptions();
  return (
    <QueryState query={options} loading={<Skeleton className="h-[520px] rounded-xl" />}>
      {(data) => (data.cycle ? <WalkInForm options={data} /> : (
        <>
          <FormBar title="Walk-in application" description="Record an application made in person at the admissions office." backTo="/admin/admissions/applications" />
          <EmptyState icon={Clock3} title="No admission cycle is open" description="Open a cycle in Admissions setup → Cycles & seats before recording walk-in applications."
            action={<Button asChild variant="secondary"><Link to="/admin/admissions/cycles">Cycles & seats</Link></Button>} />
        </>
      ))}
    </QueryState>
  );
}

const filled = (value) => String(value ?? '').trim().length > 0;
const STEPS = [
  { id: 'walkin-applicant', label: 'Applicant', done: (v) => ['fullName', 'dateOfBirth', 'gender', 'email', 'phone', 'address', 'city'].every((key) => filled(v.personal?.[key])) && /^\d{5}-\d{7}-\d$/.test(v.personal?.cnic ?? '') },
  { id: 'walkin-guardian', label: 'Guardian', done: (v) => ['name', 'relation', 'phone'].every((key) => filled(v.guardian?.[key])) },
  { id: 'walkin-academics', label: 'Academic record', done: (v) => (v.qualifications ?? []).length > 0 && v.qualifications.every((q) => ['level', 'boardUniversity', 'institution', 'passingYear', 'totalMarks', 'obtainedMarks'].every((key) => filled(q[key]))) },
  { id: 'walkin-programmes', label: 'Programmes', done: (v) => (v.preferences ?? []).length > 0 && v.preferences.every((p) => filled(p.cycleProgramId) && filled(p.quotaTypeId)) },
  { id: 'walkin-counter', label: 'Admissions counter', done: (v) => v.feeStatus === 'unpaid' || filled(v.feeReference) },
];

function WalkInForm({ options }) {
  const navigate = useNavigate();
  const { createWalkIn } = useApplicationMutations();
  const form = useForm({
    resolver: zodResolver(walkInSchema),
    mode: 'onTouched',
    defaultValues: { ...emptyApplication(options.cycle.id), preferences: [{ cycleProgramId: '', quotaTypeId: options.quotas[0]?.id ?? '' }], feeStatus: 'paid', feeReference: '', note: '', documentsSeen: [] },
  });
  const submit = form.handleSubmit((values) => createWalkIn.mutate(values, {
    onSuccess: (application) => {
      const challan = application.challans?.[0];
      toast.success(`Application ${application.applicationNo} recorded`, { description: challan ? `Challan ${challan.challanNo} · ${challan.status === 'paid' ? 'paid at the counter' : `due ${formatDate(challan.dueOn)}`}` : undefined });
      navigate(`/admin/admissions/applications/${application.id}`);
    },
    onError: (error) => { applyServerErrors(error, form.setError); toast.error(error.message); },
  }), () => {
    toast.error('Please complete the highlighted fields.');
    requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); submit(); } }}>
        <FormBar title="Walk-in application" backTo="/admin/admissions/applications" unsaved={form.formState.isDirty}
          description={`${options.cycle.name} · closes ${formatDate(options.cycle.closesAt)} · recorded with you as the admissions officer`}>
          <Button asChild variant="secondary"><Link to="/admin/admissions/applications">Cancel</Link></Button>
          <Button type="submit" loading={createWalkIn.isPending}>Record application</Button>
        </FormBar>
        <div className="mx-auto grid max-w-[1180px] gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
          <StepRail fee={options.cycle.applicationFee} />
          <div className="rounded-xl border border-ink-200 bg-white px-6 py-7 shadow-xs sm:px-8">
            <div id="walkin-applicant" className="scroll-mt-24 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0"><PersonalSection /></div>
            <div id="walkin-guardian" className="scroll-mt-24 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0"><GuardianSection /></div>
            <div id="walkin-academics" className="scroll-mt-24 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0"><AcademicsSection /></div>
            <div id="walkin-programmes" className="scroll-mt-24 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0"><PreferencesSection options={options} /></div>
            <div id="walkin-counter" className="scroll-mt-24 border-b border-ink-100 py-7 first:pt-0 last:border-0 last:pb-0"><CounterSection fee={options.cycle.applicationFee} documents={options.documents} /></div>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}

/** Numbered sections with a completion check; the section in view is highlighted and a click scrolls to it. */
function StepRail({ fee }) {
  const values = useWatch();
  const [active, setActive] = useState(STEPS[0].id);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: '-100px 0px -55% 0px' });
    STEPS.forEach((step) => { const node = document.getElementById(step.id); if (node) observer.observe(node); });
    return () => observer.disconnect();
  }, []);
  const doneCount = STEPS.filter((step) => step.done(values)).length;
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-24 space-y-3">
        <nav aria-label="Form sections" className="rounded-xl border border-ink-200 bg-white p-2 shadow-xs">
          <p className="px-3 pb-2 pt-2 text-[12px] font-medium text-ink-500">{doneCount} of {STEPS.length} sections complete</p>
          <ol className="space-y-0.5">
            {STEPS.map((step, index) => {
              const done = step.done(values);
              const current = active === step.id;
              return (
                <li key={step.id}>
                  <button type="button" onClick={() => document.getElementById(step.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} aria-current={current ? 'step' : undefined}
                    className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] transition-colors', current ? 'bg-brand-50 font-medium text-brand-700' : 'text-ink-700 hover:bg-ink-50')}>
                    <span className={cn('w-4 text-right text-[12px] tabular-nums', current ? 'text-brand-600' : 'text-ink-400')}>{index + 1}</span>
                    <span className="flex-1">{step.label}</span>
                    <span className={cn('flex size-[18px] items-center justify-center rounded-full border', done ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-300 bg-white')} aria-label={done ? 'Complete' : 'Not complete'}>
                      {done && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <div className="flex items-start gap-3 rounded-xl border border-ink-200 bg-white px-4 py-3.5 shadow-xs">
          <Receipt className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
          <p className="text-[12.5px] leading-5 text-ink-600">A processing-fee challan of <span className="font-medium text-ink-900">{formatMoney(fee)}</span> is generated when you record the application.</p>
        </div>
      </div>
    </aside>
  );
}

function CounterSection({ fee, documents = [] }) {
  const { register, setValue, formState: { errors } } = useFormContext();
  const feeStatus = useWatch({ name: 'feeStatus' });
  const seen = useWatch({ name: 'documentsSeen' }) ?? [];
  const choices = [
    { value: 'paid', label: 'Fee received at the counter', hint: `${formatMoney(fee)} collected now — challan marked paid` },
    { value: 'unpaid', label: 'Pay at the bank', hint: 'Challan printed; the office marks it paid later' },
  ];
  const toggle = (id) => setValue('documentsSeen', seen.includes(id) ? seen.filter((value) => value !== id) : [...seen, id], { shouldDirty: true });
  return (
    <FormSection title="Admissions counter">
      <div role="radiogroup" aria-label="Processing fee" className="grid gap-3 sm:grid-cols-2">
        {choices.map((choice) => (
          <button key={choice.value} type="button" role="radio" aria-checked={feeStatus === choice.value} onClick={() => setValue('feeStatus', choice.value, { shouldValidate: true })}
            className={cn('flex items-start gap-3 rounded-xl border p-4 text-left transition-colors', feeStatus === choice.value ? 'border-brand-600 bg-brand-50/60 ring-1 ring-brand-600' : 'border-ink-200 hover:border-ink-300')}>
            <CircleDollarSign className={cn('mt-0.5 size-5 shrink-0', feeStatus === choice.value ? 'text-brand-600' : 'text-ink-400')} aria-hidden="true" />
            <span><span className="block text-sm font-medium text-ink-900">{choice.label}</span><span className="block text-[13px] text-ink-500">{choice.hint}</span></span>
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {feeStatus === 'paid' && (
          <Field label="Counter receipt no." required error={errors.feeReference?.message}>
            {(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} placeholder="RCPT-000123" {...register('feeReference')} />}
          </Field>
        )}
        <Field label="Office note" helper="Optional — visible to the applicant" error={errors.note?.message} className={feeStatus === 'paid' ? '' : 'sm:col-span-2'}>
          {(field) => <Textarea id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} rows={2} {...register('note')} />}
        </Field>
      </div>
      {documents.length > 0 && (
        <fieldset className="mt-6">
          <legend className="text-[13.5px] font-medium text-ink-900">Originals seen at the counter</legend>
          <p className="mt-0.5 text-[12.5px] text-ink-500">Ticked documents are recorded as verified by you. The rest wait for the scrutiny desk.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {documents.map((doc) => {
              const checked = seen.includes(doc.id);
              return (
                <li key={doc.id}>
                  <label className={cn('flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[13.5px] transition-colors', checked ? 'border-brand-600 bg-brand-50/50' : 'border-ink-200 hover:border-ink-300')}>
                    <input type="checkbox" className="size-4 accent-[var(--color-brand-600)]" checked={checked} onChange={() => toggle(doc.id)} />
                    <FileCheck2 className={cn('size-4 shrink-0', checked ? 'text-brand-600' : 'text-ink-400')} aria-hidden="true" />
                    <span className="flex-1 text-ink-800">{doc.name}</span>
                    {doc.isMandatory && <span className="text-[11.5px] text-ink-500">Required</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}
    </FormSection>
  );
}
