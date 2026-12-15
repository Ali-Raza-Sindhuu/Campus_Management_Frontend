import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { CircleDollarSign, Clock3 } from 'lucide-react';
import { useApplicationMutations, useApplyOptions } from '@/features/admissions/queries';
import { emptyApplication, walkInSchema } from '@/features/admissions/schemas';
import { AcademicsSection, FormSection, GuardianSection, PersonalSection, PreferencesSection } from '@/features/admissions/components/ApplicationSections';
import { Button, EmptyState, Field, FormBar, Input, QueryState, Skeleton, Textarea } from '@/shared/ui';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A-313 Walk-in application — the admissions office enters a paper / in-person application (channel: walk_in). Same record as P-04 online. */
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

function WalkInForm({ options }) {
  const navigate = useNavigate();
  const { createWalkIn } = useApplicationMutations();
  const form = useForm({
    resolver: zodResolver(walkInSchema),
    mode: 'onTouched',
    defaultValues: { ...emptyApplication(options.cycle.id), preferences: [{ cycleProgramId: '', quotaTypeId: options.quotas[0]?.id ?? '' }], feeStatus: 'paid', feeReference: '', note: '' },
  });
  const submit = form.handleSubmit((values) => createWalkIn.mutate(values, {
    onSuccess: (application) => { toast.success(`Application ${application.applicationNo} recorded`); navigate(`/admin/admissions/applications/${application.id}`); },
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
        <div className="mx-auto max-w-[1040px] rounded-xl border border-ink-200 bg-white px-6 py-7 shadow-xs sm:px-8">
          <PersonalSection />
          <GuardianSection />
          <AcademicsSection />
          <PreferencesSection options={options} />
          <CounterSection fee={options.cycle.applicationFee} />
        </div>
      </form>
    </FormProvider>
  );
}

function CounterSection({ fee }) {
  const { register, setValue, formState: { errors } } = useFormContext();
  const feeStatus = useWatch({ name: 'feeStatus' });
  const choices = [
    { value: 'paid', label: 'Fee received at the counter', hint: `Rs ${formatNumber(fee)} collected now` },
    { value: 'unpaid', label: 'Fee not yet paid', hint: 'Applicant pays at the bank later' },
  ];
  return (
    <FormSection title="Admissions counter" description="Processing fee and anything the office should know. Notes appear on the applicant’s timeline.">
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
          <Field label="Receipt / challan no." required error={errors.feeReference?.message}>
            {(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} placeholder="RCPT-000123" {...register('feeReference')} />}
          </Field>
        )}
        <Field label="Office note" helper="Optional — visible to the applicant" error={errors.note?.message} className={feeStatus === 'paid' ? '' : 'sm:col-span-2'}>
          {(field) => <Textarea id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} rows={2} {...register('note')} />}
        </Field>
      </div>
    </FormSection>
  );
}
