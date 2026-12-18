import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { useSendContactMessage } from '@/features/content/queries';
import { Button, Card, Field, Input, Textarea } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Honeypot } from '../components/Honeypot';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(150),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(3, 'Enter a subject').max(190),
  message: z.string().trim().min(10, 'Message should be at least 10 characters').max(4000),
  website: z.string().optional(),
});

/** P-08 Contact — docs/12. */
export default function ContactPage() {
  useDocumentTitle('Contact us');
  const { data: institution } = useInstitution();
  const mutation = useSendContactMessage();
  const { register, handleSubmit, reset, setError, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: '', email: '', phone: '', subject: '', message: '', website: '' } });

  const onSubmit = (values) => mutation.mutate(values, {
    onSuccess: () => { reset(); toast.success('Message sent — we usually reply within two working days.'); },
    onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
  });

  const mapsUrl = institution?.latitude ? `https://www.google.com/maps/search/?api=1&query=${institution.latitude},${institution.longitude}` : undefined;
  return (
    <>
      <PageHero title="Contact us" description="Questions about admissions, academics or visiting campus? We’re here to help." breadcrumbs={[{ label: 'Contact' }]} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            {[
              [MapPin, 'Visit us', institution && `${institution.address}, ${institution.city}`],
              [Phone, 'Call us', institution?.phone],
              [Mail, 'General enquiries', institution?.email],
              [Mail, 'Admissions office', institution?.admissionsEmail],
              [Clock, 'Office hours', 'Monday – Friday, 8:30 am – 4:30 pm'],
            ].map(([Icon, label, value]) => value && (
              <Card key={label} className="flex items-start gap-4 p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-ink-50 text-ink-800 ring-1 ring-ink-200"><Icon className="size-5" aria-hidden="true" /></span>
                <span><span className="block text-sm text-ink-500">{label}</span><span className="font-semibold text-ink-900">{value}</span></span>
              </Card>
            ))}
            {mapsUrl && <Button asChild variant="public-outline" size="lg" className="w-full"><a href={mapsUrl} target="_blank" rel="noreferrer">Get directions</a></Button>}
          </div>

          <Card className="p-6 md:p-8">
            {mutation.isSuccess ? (
              <div className="flex flex-col items-center py-12 text-center">
                <CheckCircle2 className="size-14 text-success-700" aria-hidden="true" />
                <h2 className="mt-4 text-2xl font-semibold">Thank you!</h2>
                <p className="mt-2 max-w-sm text-ink-600">Your message has reached our team. We usually reply within two working days.</p>
                <Button variant="secondary" className="mt-6" onClick={() => mutation.reset()}>Send another message</Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                <h2 className="text-2xl font-semibold">Send us a message</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Full name" required error={errors.name?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} autoComplete="name" {...register('name')} />}</Field>
                  <Field label="Email" required error={errors.email?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="email" autoComplete="email" {...register('email')} />}</Field>
                  <Field label="Phone" helper="Optional" error={errors.phone?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="tel" autoComplete="tel" {...register('phone')} />}</Field>
                  <Field label="Subject" required error={errors.subject?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} {...register('subject')} />}</Field>
                </div>
                <Field label="Message" required error={errors.message?.message}>{(field) => <Textarea id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} rows={6} {...register('message')} />}</Field>
                <Honeypot register={register} />
                <Button type="submit" variant="public-cta" size="lg" loading={mutation.isPending}>Send message</Button>
              </form>
            )}
          </Card>
        </div>
      </Section>
    </>
  );
}
