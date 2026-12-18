import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, Clock, MessageCircleQuestion, PhoneCall } from 'lucide-react';
import { usePrograms } from '@/features/academic/queries';
import { useSubmitInquiry } from '@/features/admissions/queries';
import { Button, Card, Checkbox, Field, Input, Select, Textarea } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Honeypot } from '../components/Honeypot';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(150),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().regex(/^[+0-9][0-9 -]{9,18}$/, 'Enter a valid phone number, e.g. 0300 1234567'),
  city: z.string().trim().max(80).optional(),
  programCode: z.string().optional(),
  message: z.string().trim().max(1000).optional(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Please agree to be contacted' }) }),
  website: z.string().optional(),
});

/** P-04 Admissions inquiry — docs/12. Creates an admission lead. */
export default function InquiryPage() {
  useDocumentTitle('Ask admissions');
  const [params] = useSearchParams();
  const programs = usePrograms();
  const mutation = useSubmitInquiry();
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', city: '', programCode: params.get('program') ?? '', message: '', consent: false, website: '' },
  });
  const onSubmit = (values) => mutation.mutate(values, {
    onSuccess: () => reset(),
    onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
  });

  return (
    <>
      <PageHero title="Ask admissions" description="Tell us a little about yourself and an admissions officer will call or email you." breadcrumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Inquiry' }]} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <Card className="p-6 md:p-8">
            {mutation.isSuccess ? (
              <div className="flex flex-col items-center py-12 text-center">
                <CheckCircle2 className="size-14 text-success-700" aria-hidden="true" />
                <h2 className="mt-4 text-2xl font-semibold">We’ve got your details</h2>
                <p className="mt-2 max-w-sm text-ink-600">An admissions officer will contact you within one working day.</p>
                <Button variant="secondary" className="mt-6" onClick={() => mutation.reset()}>Send another inquiry</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" required error={errors.name?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} autoComplete="name" {...register('name')} />}</Field>
                  <Field label="Email" required error={errors.email?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="email" autoComplete="email" {...register('email')} />}</Field>
                  <Field label="Mobile number" required error={errors.phone?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="tel" autoComplete="tel" placeholder="0300 1234567" {...register('phone')} />}</Field>
                  <Field label="City" error={errors.city?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} autoComplete="address-level2" {...register('city')} />}</Field>
                </div>
                <Field label="Programme of interest" error={errors.programCode?.message}>
                  {(field) => (
                    <Select id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} {...register('programCode')}>
                      <option value="">Not sure yet</option>
                      {(programs.data ?? []).map((program) => <option key={program.code} value={program.code}>{program.name}</option>)}
                    </Select>
                  )}
                </Field>
                <Field label="Your question" helper="Optional — up to 1,000 characters" error={errors.message?.message}>{(field) => <Textarea id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} rows={4} {...register('message')} />}</Field>
                <div>
                  <Checkbox label="I agree to be contacted by Northbridge admissions by phone, SMS or email about my inquiry." {...register('consent')} />
                  {errors.consent && <p className="mt-1.5 text-[13px] text-danger-700" role="alert">{errors.consent.message}</p>}
                </div>
                <Honeypot register={register} />
                <Button type="submit" variant="public-cta" size="lg" loading={mutation.isPending}>Submit inquiry</Button>
              </form>
            )}
          </Card>
          <div className="space-y-4">
            {[[PhoneCall, 'A real person calls you', 'Our officers answer questions about programmes, fees and eligibility.'], [Clock, 'Within one working day', 'Inquiries are answered Monday to Saturday.'], [MessageCircleQuestion, 'Prefer to read first?', 'Many answers are already on our FAQ page.']].map(([Icon, title, text]) => (
              <div key={title} className="flex gap-4 rounded-xl bg-ink-50 p-5">
                <Icon className="mt-0.5 size-6 shrink-0 text-brand-600" aria-hidden="true" />
                <div><p className="font-display font-semibold">{title}</p><p className="text-ink-600">{text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}
