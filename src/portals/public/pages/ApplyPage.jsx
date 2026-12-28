import { useEffect, useRef, useState } from 'react';
import { FormProvider, useForm, useFormContext } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Copy, FileCheck2 } from 'lucide-react';
import { useApplyOptions, useSubmitOnlineApplication } from '@/features/admissions/queries';
import { submitApplication } from '@/features/applicant/api';
import { useApplicant, useApplicantHome, useApplicationMutation } from '@/features/applicant/queries';
import { useQueryClient } from '@tanstack/react-query';
import { emptyApplication, onlineApplicationSchema, signedInApplicationSchema, toApplicationBody } from '@/features/admissions/schemas';
import { AcademicsSection, ApplicationSummary, FormSection, GuardianSection, PersonalSection, PreferencesSection, SectionLayoutProvider } from '@/features/admissions/components/ApplicationSections';
import { Badge, Button, Checkbox, EmptyState, Field, Input, QueryState, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { formatDate, formatMoney } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Honeypot } from '../components/Honeypot';

/** Wizard steps — docs/12 P-04. `fields` are validated before moving on. */
const STEPS = [
  { key: 'personal', label: 'Applicant', hint: 'Identity & contact', fields: ['personal', 'isInternational'] },
  { key: 'guardian', label: 'Guardian', hint: 'Parent or guardian', fields: ['guardian'] },
  { key: 'academics', label: 'Academics', hint: 'Marks & boards', fields: ['qualifications'] },
  { key: 'preferences', label: 'Programmes', hint: 'Up to three choices', fields: ['preferences'] },
  { key: 'review', label: 'Review & submit', hint: 'Account & declaration', fields: ['password', 'confirmPassword', 'consent'] },
];

/** P-04 Online application — one public wizard that creates a SUBMITTED application (channel: online). */
export default function ApplyPage() {
  useDocumentTitle('Apply online');
  const options = useApplyOptions();
  const cycle = options.data?.cycle;
  const me = useApplicant();
  const home = useApplicantHome(Boolean(me.data));
  const sent = home.data && !home.data.openCycle;
  const [done, setDone] = useState(null); // kept here: sending the form signs the applicant in, and that changes what the page shows
  useEffect(() => { if (done) window.scrollTo({ top: 0, behavior: 'smooth' }); }, [done]);
  return (
    <>
      <PageHero title="Apply online" description={cycle ? `${cycle.name} — applications close ${formatDate(cycle.closesAt)}.` : 'Apply to Northbridge University in five short steps.'}
        breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Apply online' }]} />
      <Section>
        <QueryState query={options} loading={<Skeleton className="h-[480px] rounded-2xl" />}>
          {() => (done ? <Submitted {...done} cycle={cycle} /> : me.isPending || (me.data && home.isPending) ? <Skeleton className="h-[480px] rounded-2xl" /> : cycle && sent ? (
            <EmptyState title="You have already applied" description={`Your application for ${cycle.name} is in your account.`} action={<Button asChild variant="public-cta"><Link to="/apply/home">My applications</Link></Button>} />
          ) : cycle ? <ApplicationWizard options={options.data} account={me.data} onDone={setDone} /> : (
            <EmptyState title="Admissions are closed" description="There is no open admission cycle right now. Send us an inquiry and we will tell you when the next intake opens."
              action={<Button asChild variant="public-cta"><Link to="/admissions/inquiry">Ask admissions</Link></Button>} />
          ))}
        </QueryState>
      </Section>
    </>
  );
}

function ApplicationWizard({ options, account, onDone }) {
  const [step, setStep] = useState(0);
  const top = useRef(null);
  const client = useQueryClient();
  const newcomer = useSubmitOnlineApplication();
  const member = useApplicationMutation(submitApplication);
  const [signedIn] = useState(Boolean(account)); // sending the form signs a newcomer in; the open form keeps its shape
  const mutation = signedIn ? member : newcomer;
  const empty = emptyApplication(options.cycle.id);
  if (signedIn) Object.assign(empty.personal, { email: account.email, phone: account.phone ?? '', fullName: account.fullName ?? '' });
  const form = useForm({
    resolver: zodResolver(signedIn ? signedInApplicationSchema : onlineApplicationSchema),
    mode: 'onTouched',
    defaultValues: { ...empty, preferences: [{ cycleProgramId: '', quotaTypeId: options.quotas[0]?.id ?? '' }], ...(signedIn ? {} : { password: '', confirmPassword: '' }), consent: false, website: '' },
  });
  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [step]);

  const next = async () => { if (await form.trigger(STEPS[step].fields)) setStep((current) => Math.min(current + 1, STEPS.length - 1)); };
  const goTo = async (index) => { if (index < step || await form.trigger(STEPS[step].fields)) setStep(index); };
  const submit = form.handleSubmit((values) => mutation.mutate(toApplicationBody(values), {
    onSuccess: (data) => {
      onDone({ applicationNo: data?.applicationNo, publicId: data?.publicId, challan: data?.challan ?? data?.challans?.[0] });
      client.invalidateQueries({ queryKey: ['applicant'] });
    },
    onError: (error) => {
      const applied = applyServerErrors(error, form.setError);
      if (applied) { const first = STEPS.findIndex((candidate) => candidate.fields.some((field) => form.getFieldState(field).invalid)); if (first >= 0) setStep(first); }
      toast.error(error.message);
    },
  }), () => toast.error('Please complete the highlighted fields.'));

  return (
    <div ref={top} className="grid scroll-mt-28 gap-10 lg:grid-cols-[260px_1fr]">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <ol className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
          {STEPS.map((item, index) => {
            const state = index < step ? 'done' : index === step ? 'current' : 'todo';
            return (
              <li key={item.key} className="shrink-0">
                <button type="button" onClick={() => goTo(index)} aria-current={state === 'current' ? 'step' : undefined}
                  className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors', state === 'current' ? 'bg-brand-50' : 'hover:bg-ink-50')}>
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition-colors',
                    state === 'done' && 'bg-brand-600 text-night-0', state === 'current' && 'bg-white text-brand-700 ring-2 ring-brand-600', state === 'todo' && 'bg-ink-100 text-ink-500')}>
                    {state === 'done' ? <Check className="size-4" aria-hidden="true" /> : index + 1}
                  </span>
                  <span className="hidden sm:block">
                    <span className={cn('block text-sm font-semibold', state === 'todo' ? 'text-ink-500' : 'text-ink-900')}>{item.label}</span>
                    <span className="block text-xs text-ink-500">{item.hint}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-6 hidden rounded-xl border border-ink-200 p-4 text-sm lg:block">
          <p className="font-semibold text-ink-900">{options.cycle.name}</p>
          <dl className="mt-3 space-y-2 text-[13px]">
            <div className="flex justify-between gap-3"><dt className="text-ink-500">Closes</dt><dd className="text-ink-800">{formatDate(options.cycle.closesAt)}</dd></div>
            {options.cycle.testDate && <div className="flex justify-between gap-3"><dt className="text-ink-500">Entry test</dt><dd className="text-ink-800">{formatDate(options.cycle.testDate)}</dd></div>}
            <div className="flex justify-between gap-3"><dt className="text-ink-500">Processing fee</dt><dd className="text-ink-800">{formatMoney(options.cycle.applicationFee)}</dd></div>
          </dl>
        </div>
      </aside>

      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="min-w-0 rounded-2xl border border-ink-200 bg-white p-6 sm:p-9">
          <div className="mb-7 flex items-baseline justify-between gap-4 border-b border-ink-100 pb-5">
            <h2 className="font-display text-2xl text-ink-900">{STEPS[step].label}</h2>
            <span className="text-[13px] text-ink-500">Step {step + 1} of {STEPS.length}</span>
          </div>
          <SectionLayoutProvider value="stacked">
          <div key={step} className="animate-[fade-in_200ms_ease-out]">
            {step === 0 && <PersonalSection locked={signedIn ? ['email'] : []} />}
            {step === 1 && <GuardianSection />}
            {step === 2 && <AcademicsSection />}
            {step === 3 && <PreferencesSection options={options} />}
            {step === 4 && <ReviewStep options={options} signedIn={signedIn} />}
          </div>
          </SectionLayoutProvider>
          <Honeypot register={form.register} />
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-ink-100 pt-6">
            {step > 0 ? <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft aria-hidden="true" />Back</Button> : <span />}
            {step < STEPS.length - 1
              ? <Button type="button" variant="public-cta" onClick={next}>Continue<ArrowRight aria-hidden="true" /></Button>
              : <Button type="submit" variant="public-cta" loading={mutation.isPending}>Submit application</Button>}
          </div>
        </form>
      </FormProvider>
    </div>
  );
}

function ReviewStep({ options, signedIn }) {
  const { register, getValues, formState: { errors } } = useFormContext();
  return (
    <div>
      <FormSection title="Your application" description="Check everything once more. You can go back to any step from the list on the left.">
        <ApplicationSummary values={getValues()} options={options} />
      </FormSection>
      <FormSection title="Documents" description="Upload a photo or PDF of each one in your account after sending.">
        <ul className="grid gap-2 sm:grid-cols-2">
          {options.documents.map((document) => (
            <li key={document.id} className="flex items-center gap-2.5 rounded-lg bg-ink-25 px-3 py-2.5 text-sm text-ink-800">
              <FileCheck2 className="size-4 shrink-0 text-brand-600" aria-hidden="true" />
              <span className="min-w-0 flex-1">{document.name}</span>
              {document.isMandatory && <Badge intent="neutral">Required</Badge>}
            </li>
          ))}
        </ul>
      </FormSection>
      <FormSection title={signedIn ? 'Declaration' : 'Your account'} description={signedIn ? undefined : 'Your email and this password open your application: documents, vouchers, slip and offer.'}>
        {!signedIn && <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" required error={errors.password?.message} helper="10+ characters with upper-case, lower-case and a digit">
            {(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} type="password" autoComplete="new-password" {...register('password')} />}
          </Field>
          <Field label="Confirm password" required error={errors.confirmPassword?.message}>
            {(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} type="password" autoComplete="new-password" {...register('confirmPassword')} />}
          </Field>
        </div>}
        <div className={signedIn ? undefined : 'mt-5'}>
          <Checkbox label="I declare that the information given is correct. A false statement may cancel my admission at any stage." {...register('consent')} />
          {errors.consent && <p className="mt-1.5 text-[13px] text-danger-700" role="alert">{errors.consent.message}</p>}
        </div>
      </FormSection>
    </div>
  );
}

function Submitted({ applicationNo, publicId, challan, cycle }) {
  const copy = () => navigator.clipboard?.writeText(applicationNo).then(() => toast.success('Application number copied'));
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-ink-200 bg-white p-8 text-center sm:p-12">
      <CheckCircle2 className="mx-auto size-14 text-success-700" aria-hidden="true" />
      <h2 className="mt-5 font-display text-3xl text-ink-900">Application submitted</h2>
      <p className="mt-2 text-ink-600">Every update appears in your account.</p>
      <button type="button" onClick={copy} className="mx-auto mt-6 flex items-center gap-3 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-6 py-4 font-mono text-xl font-semibold text-brand-800 hover:border-brand-500">
        {applicationNo}<Copy className="size-4 text-brand-600" aria-label="Copy" />
      </button>
      {challan && challan.status !== 'paid' && (
        <div className="mx-auto mt-6 max-w-md rounded-xl border border-ink-200 px-5 py-4 text-left">
          <p className="text-[12px] font-medium text-ink-500">Fee challan</p>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <span className="font-mono text-[15px] font-semibold text-ink-900">{challan.challanNo}</span>
            <span className="text-[15px] font-semibold tabular-nums text-ink-900">{formatMoney(challan.amount)}</span>
          </div>
          <p className="mt-1 text-[13px] text-ink-500">Quote this challan number at the bank. Pay by {formatDate(challan.dueOn)}.</p>
        </div>
      )}
      <ol className="mx-auto mt-8 max-w-md space-y-3 text-left text-sm text-ink-700">
        <li className="flex gap-3"><span className="font-semibold text-brand-700">1</span>Print the voucher and pay {formatMoney(cycle.applicationFee)} at any listed bank.</li>
        <li className="flex gap-3"><span className="font-semibold text-brand-700">2</span>Upload your documents. The admissions office checks them.</li>
        <li className="flex gap-3"><span className="font-semibold text-brand-700">3</span>{cycle.testDate ? `Sit the entry test on ${formatDate(cycle.testDate)}; merit lists follow.` : 'Merit lists are published after scrutiny.'}</li>
      </ol>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild variant="public-cta" size="lg"><Link to={publicId ? `/apply/applications/${publicId}` : '/apply/home'}>Open my application<ArrowRight aria-hidden="true" /></Link></Button>
      </div>
    </div>
  );
}

