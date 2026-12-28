import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Search } from 'lucide-react';
import { useResultLookup } from '@/features/applicant/queries';
import { formatCnic } from '@/features/admissions/schemas';
import { Button, Field, Input, StatusBadge } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { zodResolver } from '@/shared/lib/forms';
import { formatDate, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Honeypot } from '../components/Honeypot';

const schema = z.object({
  rollNo: z.string().trim().min(3, 'Enter the roll number of your slip'),
  cnic: z.string().trim().regex(/^\d{5}-\d{7}-\d$/, 'Use the format 00000-0000000-0'),
  website: z.string().optional(),
});

/** `/admissions/results` — docs/13 AD21. Both values travel in the request body, never in an address. */
export default function AdmissionResultsPage() {
  useDocumentTitle('Entry test results');
  const lookup = useResultLookup();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { rollNo: '', cnic: '', website: '' } });
  const cnic = register('cnic');
  const submit = ({ website, ...values }) => lookup.mutate(website ? { ...values, website } : values);
  return (
    <>
      <PageHero title="Entry test results" breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Results' }]} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[340px_1fr]">
          <form onSubmit={handleSubmit(submit)} noValidate className="relative space-y-5 [&_input]:h-11">
            <Field label="Roll number" error={errors.rollNo?.message}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} autoComplete="off" {...register('rollNo')} />}</Field>
            <Field label="CNIC / B-form" error={errors.cnic?.message}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} inputMode="numeric" placeholder="00000-0000000-0" {...cnic} onChange={(event) => { event.target.value = formatCnic(event.target.value); cnic.onChange(event); }} />}</Field>
            <Honeypot register={register} />
            <Button type="submit" variant="public-cta" size="lg" className="w-full" loading={lookup.isPending}><Search aria-hidden="true" />Show result</Button>
            <p className="text-[14px] text-ink-600">Your roll number stands on the slip in <Link to="/apply/home" className="font-semibold text-brand-700 hover:underline">your account</Link>.</p>
          </form>
          <div aria-live="polite">
            {lookup.error && <div className="border-l-[3px] border-brand-600 bg-ink-50 p-6"><p className="text-[18px] font-semibold text-ink-950">{lookup.error.status === 404 ? 'No candidate found' : 'The result could not be loaded'}</p><p className="mt-1 text-[15px] text-ink-600">{lookup.error.status === 404 ? 'Check the roll number and the CNIC of your application.' : lookup.error.message}</p></div>}
            {lookup.data && <Result data={lookup.data} />}
          </div>
        </div>
      </Section>
    </>
  );
}

function Result({ data }) {
  return (
    <article>
      <h2 className="text-[30px] font-medium leading-tight text-ink-950">{data.fullName}</h2>
      <p className="mt-1 text-[14.5px] text-ink-600">{data.applicationNo}</p>
      <ul className="mt-7 divide-y divide-ink-200 border-y border-ink-200">
        {data.tests.map((test) => (
          <li key={test.startsAt} className="flex items-center justify-between gap-5 py-5">
            <span><b className="block text-[17px] text-ink-950">{test.testName}</b><span className="text-[14.5px] text-ink-600">{formatDate(test.startsAt)}, roll number {test.rollNo}</span></span>
            {test.isPublished
              ? <span className="text-right"><b className="font-display text-[44px] font-medium leading-none tabular-nums text-ink-950">{test.attendance === 'absent' ? 'Absent' : test.marks ?? '–'}</b>{test.attendance !== 'absent' && <span className="block text-[13px] text-ink-500">out of 100</span>}</span>
              : <span className="text-[15px] text-ink-600">Not published yet</span>}
          </li>
        ))}
        {data.merit.map((row) => (
          <li key={`${row.programCode}-${row.runNo}`} className="flex items-center justify-between gap-5 py-5">
            <span><b className="block text-[17px] text-ink-950">{row.programName}</b><span className="text-[14.5px] text-ink-600">Merit list {row.runNo}, {row.quotaName}, position {row.position}, merit {Number(row.aggregate).toFixed(2)}</span></span>
            <StatusBadge status={row.decision} label={row.decision === 'offer' ? 'Selected' : humanize(row.decision)} />
          </li>
        ))}
      </ul>
    </article>
  );
}
