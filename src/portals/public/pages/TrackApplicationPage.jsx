import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Printer, Search } from 'lucide-react';
import { useRaiseComplaint, useTrackApplication } from '@/features/admissions/queries';
import { formatCnic } from '@/features/admissions/schemas';
import { ApplicationTimeline, applicationStatusLabel } from '@/features/admissions/components/ApplicationTimeline';
import { Badge, Button, Field, Input, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { zodResolver } from '@/shared/lib/forms';
import { formatDate } from '@/shared/lib/format';
import { ApplicationComplaints } from '@/features/admissions/components/ApplicationComplaints';
import { ChallanList } from '@/features/admissions/components/ChallanList';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const schema = z.object({
  applicationNo: z.string().trim().min(5, 'Enter your application number'),
  cnic: z.string().trim().regex(/^\d{5}-\d{7}-\d$/, 'Use the format 00000-0000000-0'),
});

/** P-04b Track application — application number + CNIC → status and public timeline. The CNIC is sent in the request body, never in an address. */
export default function TrackApplicationPage() {
  useDocumentTitle('Track application');
  const [params, setParams] = useSearchParams();
  const [submitted, setSubmitted] = useState(null);
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { applicationNo: params.get('no') ?? '', cnic: '' } });
  const query = useTrackApplication(submitted);
  const raise = useRaiseComplaint(submitted);
  const onSubmit = (values) => {
    const applicationNo = values.applicationNo.trim().toUpperCase();
    setSubmitted({ applicationNo, cnic: values.cnic });
    setParams({ no: applicationNo }, { replace: true });
  };
  const cnic = form.register('cnic');

  return (
    <>
      <PageHero title="Track your application" breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Track application' }]} />
      <Section>
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[320px_1fr]">
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="h-fit space-y-4 rounded-2xl border border-ink-200 bg-white p-6">
            <Field label="Application number" required error={form.formState.errors.applicationNo?.message}>
              {(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} placeholder="APP-SP27-00001" className="font-mono" {...form.register('applicationNo')} />}
            </Field>
            <Field label="CNIC / B-form" required error={form.formState.errors.cnic?.message}>
              {(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} inputMode="numeric" placeholder="00000-0000000-0" {...cnic}
                onChange={(event) => { event.target.value = formatCnic(event.target.value); cnic.onChange(event); }} />}
            </Field>
            <Button type="submit" variant="public-cta" className="w-full" loading={query.isFetching}><Search aria-hidden="true" />Find application</Button>
            <p className="text-center text-[13px] text-ink-500">Have a password? <Link to="/apply/login" className="font-medium text-brand-700 hover:underline">Open your account</Link></p>
          </form>

          <div className="min-w-0">
            {!submitted && (
              <div className="flex h-full min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-ink-300 bg-ink-25 p-8 text-center text-ink-500">
                <Search className="size-8 text-ink-300" aria-hidden="true" />
                <p className="mt-3 max-w-xs text-sm">Your application status and every update from the admissions office will appear here.</p>
              </div>
            )}
            {submitted && query.isPending && <Skeleton className="h-80 rounded-2xl" />}
            {submitted && query.isError && (
              <div className="rounded-2xl border border-ink-200 bg-white p-8 text-center">
                <p className="font-semibold text-ink-900">{query.error.status === 404 ? 'No application found' : 'Could not load the application'}</p>
                <p className="mt-1 text-sm text-ink-500">{query.error.status === 404 ? 'Check the application number and the CNIC used on the form.' : query.error.message}</p>
              </div>
            )}
            {query.data && (
              <article className="rounded-2xl border border-ink-200 bg-white p-6 sm:p-8">
                <header className="flex flex-wrap items-start justify-between gap-4 border-b border-ink-100 pb-5">
                  <div>
                    <p className="font-mono text-sm text-ink-500">{query.data.applicationNo}</p>
                    <h2 className="mt-1 font-display text-2xl text-ink-900">{applicationStatusLabel(query.data.status)}</h2>
                    <p className="mt-1 text-[13px] text-ink-500">{query.data.cycleName}, submitted {formatDate(query.data.submittedAt)}</p>
                  </div>
                  <Badge intent={query.data.feeStatus === 'paid' ? 'success' : 'warning'} dot>{query.data.feeStatus === 'paid' ? 'Fee received' : 'Fee pending'}</Badge>
                </header>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {query.data.preferences.map((preference) => (
                    <li key={preference.preferenceOrder} className="rounded-lg bg-ink-25 px-3 py-1.5 text-[13px] text-ink-700">
                      <span className="mr-1.5 font-semibold text-brand-700">{preference.preferenceOrder}</span>{preference.programName}
                    </li>
                  ))}
                </ul>
                <ApplicationTimeline compact className="mt-7" status={query.data.status} channel={query.data.channel} feeStatus={query.data.feeStatus} events={query.data.events} />
                {query.data.challans?.length > 0 && (
                  <section className="mt-7 border-t border-ink-100 pt-5">
                    <h3 className="mb-3 text-[14px] font-semibold text-ink-900">Fee challans</h3>
                    <ChallanList challans={query.data.challans} canPay={false} renderPrint={(challan) => (
                      <Link to={`/print/voucher/${challan.voucherNo}`} state={{ applicationNo: submitted.applicationNo, cnic: submitted.cnic }} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] font-semibold text-brand-700 hover:bg-brand-50"><Printer className="size-3.5" aria-hidden="true" />Print voucher</Link>
                    )} />
                    <p className="mt-3 text-[12.5px] text-ink-500">Print the voucher and pay at any listed bank branch, or through 1Bill / Kuickpay using the consumer number. Payments show here once Finance confirms them (usually the next working day).</p>
                  </section>
                )}
                <ApplicationComplaints key={query.data.applicationNo} raise={raise} complaints={query.data.grievances ?? []} />
              </article>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
