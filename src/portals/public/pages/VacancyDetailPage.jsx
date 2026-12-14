import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { z } from 'zod';
import { toast } from 'sonner';
import { ArrowLeft, CalendarClock, CheckCircle2, Copy } from 'lucide-react';
import { useApplyForVacancy, useVacancy } from '@/features/hr/queries';
import { Badge, Button, Card, ErrorState, Field, FileInput, Input, Skeleton, Textarea } from '@/shared/ui';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { daysUntil, formatDate, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Honeypot } from '../components/Honeypot';
import NotFoundPage from './NotFoundPage';

const MAX_CV_BYTES = 5 * 1024 * 1024;
const schema = z.object({
  fullName: z.string().trim().min(3, 'Enter your full name').max(150),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().regex(/^[+0-9][0-9 -]{9,18}$/, 'Enter a valid phone number'),
  cnic: z.string().trim().regex(/^\d{5}-\d{7}-\d$/, 'Use the format 35202-1234567-1'),
  highestQualification: z.string().trim().min(2, 'Enter your highest qualification').max(150),
  experienceYears: z.coerce.number({ invalid_type_error: 'Enter a number' }).min(0, 'Cannot be negative').max(60),
  coverLetter: z.string().trim().max(4000).optional(),
  cv: z.any()
    .refine((files) => files?.length === 1, 'Attach your CV as a PDF')
    .refine((files) => !files?.[0] || files[0].type === 'application/pdf', 'Your CV must be a PDF file')
    .refine((files) => !files?.[0] || files[0].size <= MAX_CV_BYTES, 'Your CV must be 5 MB or smaller'),
  website: z.string().optional(),
});

/** Formats digits as 12345-1234567-1 while typing. */
const maskCnic = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  return [digits.slice(0, 5), digits.slice(5, 12), digits.slice(12)].filter(Boolean).join('-');
};

function ApplyForm({ slug }) {
  const mutation = useApplyForVacancy();
  const [reference, setReference] = useState(null);
  const { register, handleSubmit, setError, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', phone: '', cnic: '', highestQualification: '', experienceYears: '', coverLetter: '', website: '' },
  });
  const cvFile = watch('cv')?.[0];

  const onSubmit = (values) => {
    const formData = new FormData();
    Object.entries(values).forEach(([key, value]) => { if (key !== 'cv' && value !== undefined) formData.append(key, String(value)); });
    formData.append('cv', values.cv[0]);
    mutation.mutate({ slug, formData }, {
      onSuccess: (data) => setReference(data?.referenceNo ?? 'received'),
      onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
    });
  };

  if (reference) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <CheckCircle2 className="size-14 text-success-700" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-extrabold">Application received</h2>
        <p className="mt-2 text-ink-600">Keep your reference number for any follow-up.</p>
        <button type="button" onClick={() => { navigator.clipboard.writeText(reference); toast.success('Reference copied'); }} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ink-50 px-4 py-2 font-mono text-lg font-semibold ring-1 ring-ink-200 hover:bg-ink-100">{reference}<Copy className="size-4" aria-hidden="true" /></button>
        <p className="mt-4 max-w-sm text-sm text-ink-500">Shortlisted candidates are contacted by email within three weeks of the closing date.</p>
      </div>
    );
  }

  const cnicField = register('cnic');
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <h2 className="text-2xl font-extrabold">Apply for this position</h2>
      <Field label="Full name" required error={errors.fullName?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} autoComplete="name" {...register('fullName')} />}</Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" required error={errors.email?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="email" autoComplete="email" {...register('email')} />}</Field>
        <Field label="Mobile number" required error={errors.phone?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="tel" autoComplete="tel" placeholder="0300 1234567" {...register('phone')} />}</Field>
        <Field label="CNIC" required helper="13 digits" error={errors.cnic?.message}>
          {(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} inputMode="numeric" placeholder="35202-1234567-1" {...cnicField} onChange={(event) => { event.target.value = maskCnic(event.target.value); cnicField.onChange(event); }} />}
        </Field>
        <Field label="Years of experience" required error={errors.experienceYears?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="number" min="0" max="60" {...register('experienceYears')} />}</Field>
      </div>
      <Field label="Highest qualification" required helper="e.g. PhD Computer Science, LUMS (2021)" error={errors.highestQualification?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} {...register('highestQualification')} />}</Field>
      <Field label="CV" required error={errors.cv?.message}>
        {(field) => <FileInput id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} accept="application/pdf" hint="PDF only, up to 5 MB" fileName={cvFile?.name} {...register('cv')} />}
      </Field>
      <Field label="Cover letter" helper="Optional" error={errors.coverLetter?.message}>{(field) => <Textarea id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} rows={5} {...register('coverLetter')} />}</Field>
      <Honeypot register={register} />
      <p className="text-xs text-ink-500">Your CV is stored privately and is only visible to the recruitment committee.</p>
      <Button type="submit" variant="public-cta" size="lg" className="w-full" loading={mutation.isPending} onClick={() => setValue('website', '')}>Submit application</Button>
    </form>
  );
}

/** P-09 Vacancy detail + apply — docs/12. */
export default function VacancyDetailPage() {
  const { slug } = useParams();
  const { data: vacancy, isPending, isError, error, refetch } = useVacancy(slug);
  useDocumentTitle(vacancy?.title);
  if (isPending) return <div className="container-page py-16"><Skeleton className="h-96" /></div>;
  if (isError) return error.status === 404 ? <NotFoundPage /> : <div className="container-page py-16"><ErrorState error={error} onRetry={refetch} /></div>;
  const open = daysUntil(vacancy.closesOn) >= 0;
  return (
    <div className="container-page py-10 md:py-14">
      <Link to="/careers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />All positions</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_440px]">
        <div>
          <div className="flex flex-wrap gap-2"><Badge intent={vacancy.category === 'teaching' ? 'brand' : 'info'}>{vacancy.category === 'teaching' ? 'Faculty' : 'Staff'}</Badge><Badge>{humanize(vacancy.employmentType)}</Badge><Badge>{vacancy.designation}</Badge></div>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight">{vacancy.title}</h1>
          <p className="mt-2 text-lg text-ink-600">{vacancy.departmentName ?? vacancy.facultyName} · {vacancy.positions} {vacancy.positions === 1 ? 'position' : 'positions'}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-warning-50 px-3 py-2 text-sm font-medium text-warning-700"><CalendarClock className="size-4" aria-hidden="true" />Applications close {formatDate(vacancy.closesOn)}</p>
          <h2 className="mt-10 text-2xl font-extrabold">About the role</h2>
          <p className="mt-3 text-lg leading-8 text-ink-700">{vacancy.description}</p>
          {vacancy.requirements?.length > 0 && (
            <>
              <h2 className="mt-10 text-2xl font-extrabold">Requirements</h2>
              <ul className="mt-4 space-y-3">{vacancy.requirements.map((item) => <li key={item} className="flex gap-3 text-ink-700"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success-700" aria-hidden="true" />{item}</li>)}</ul>
            </>
          )}
        </div>
        <Card className="self-start p-6 md:p-7 lg:sticky lg:top-24">
          {open ? <ApplyForm slug={vacancy.slug} /> : <p className="text-ink-600">This vacancy has closed.</p>}
        </Card>
      </div>
    </div>
  );
}
