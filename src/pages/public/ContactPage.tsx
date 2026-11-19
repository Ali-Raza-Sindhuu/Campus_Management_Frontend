import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { university } from '@/data/university';
import { publicImages } from '@/data/publicImages';
import { submitContactMessage, ContactUnavailableError } from '@/services/contactService';
import { contactSchema, zodResolver, type ContactSchema } from '@/lib/validation';
import { PageHero } from '@/components/shared/PageHero';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { isDemoMode } from '@/lib/dataMode';

const departments = [
  { name: 'Admissions', email: university.contact.email, description: 'Programme choices, entry guidance, and applications.' },
  { name: 'Student services', email: university.contact.generalEmail, description: 'Support for current students and campus services.' },
  { name: 'Research office', email: university.contact.generalEmail, description: 'Research partnerships, centres, and collaboration.' },
  { name: 'General enquiries', email: university.contact.generalEmail, description: 'Questions about NorthBridge University.' },
];

export function ContactPage() {
  const form = useForm<ContactSchema>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });
  const mutation = useMutation({
    mutationFn: (values: ContactSchema) => {
      void values;
      return submitContactMessage();
    },
    onSuccess: () => form.reset(),
  });
  const submitError = mutation.error instanceof ContactUnavailableError
    ? isDemoMode
      ? 'The contact form is not connected yet. Please use the published contact details.'
      : 'The backend does not currently provide a contact-message API.'
    : mutation.error ? 'Something went wrong. Please try again later.' : null;

  return (
    <>
      <PageHero eyebrow="Contact" title="We’re here to help." description="Whether you are exploring a programme, preparing an application, or planning a campus visit, we will help you find the right person." />
      <section className="bg-white py-20 md:py-24">
        <div className="public-container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Get in touch</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Let’s start a conversation.</h2>
            <p className="mt-4 leading-7 text-ink-muted">Reach out to our team during office hours or send us a message using the form. We will direct your question to the right office.</p>
            <address className="mt-8 space-y-3 not-italic">
              <p className="flex items-start gap-3 rounded-xl bg-portal-paper p-4 text-sm leading-6 text-ink-muted"><MapPin className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{university.address.line1}<br />{university.address.line2}<br />{university.address.country}</span></p>
              <a href={`tel:${university.contact.phone.replace(/[^\d+]/g, '')}`} className="flex min-h-12 items-center gap-3 rounded-xl bg-portal-paper px-4 text-sm text-ink-muted hover:text-primary"><Phone className="h-4 w-4 text-primary" />{university.contact.phone}</a>
              <a href={`mailto:${university.contact.email}`} className="flex min-h-12 items-center gap-3 rounded-xl bg-portal-paper px-4 text-sm text-ink-muted hover:text-primary"><Mail className="h-4 w-4 text-primary" />{university.contact.email}</a>
              <p className="flex min-h-12 items-center gap-3 rounded-xl bg-portal-paper px-4 text-sm text-ink-muted"><Clock className="h-4 w-4 text-primary" />{university.contact.hours}</p>
            </address>
            <div className="mt-5 overflow-hidden rounded-2xl border border-line">
              <UniversityImage src={publicImages.campus} alt="NorthBridge University campus visitor entrance" className="aspect-[16/8]" />
              <p className="bg-white px-4 py-3 text-xs text-ink-muted">Visitor information and campus map details can be confirmed with the university before your visit.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight">Send us a message</h2>
            <p className="mt-2 text-sm text-ink-muted">Complete the form and include enough detail for our team to direct your enquiry.</p>
            <form noValidate className="mt-7 grid gap-x-5 gap-y-4 sm:grid-cols-2" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
              <div>
                <Label htmlFor="contact-name">Full name</Label>
                <Input id="contact-name" autoComplete="name" aria-invalid={!!form.formState.errors.name} {...form.register('name')} className="mt-2" />
                <p role="alert" className="mt-1 min-h-5 text-xs text-danger">{form.formState.errors.name?.message}</p>
              </div>
              <div>
                <Label htmlFor="contact-email">Email address</Label>
                <Input id="contact-email" type="email" autoComplete="email" aria-invalid={!!form.formState.errors.email} {...form.register('email')} className="mt-2" />
                <p role="alert" className="mt-1 min-h-5 text-xs text-danger">{form.formState.errors.email?.message}</p>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="contact-subject">What is your enquiry about?</Label>
                <Input id="contact-subject" aria-invalid={!!form.formState.errors.subject} {...form.register('subject')} className="mt-2" />
                <p role="alert" className="mt-1 min-h-5 text-xs text-danger">{form.formState.errors.subject?.message}</p>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="contact-message">Your message</Label>
                <Textarea id="contact-message" rows={5} aria-invalid={!!form.formState.errors.message} {...form.register('message')} className="mt-2 min-h-32" />
                <p role="alert" className="mt-1 min-h-5 text-xs text-danger">{form.formState.errors.message?.message}</p>
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="lg" disabled={mutation.isPending} className="min-h-12 rounded-full px-6">
                  {mutation.isPending ? 'Sending…' : 'Send message'}
                </Button>
                {mutation.isSuccess && <p role="status" className="mt-3 text-sm text-ink-muted">Your message has been received.</p>}
                {submitError && <p role="alert" className="mt-3 text-sm text-danger">{submitError}</p>}
              </div>
            </form>
          </div>
        </div>
      </section>

      <section className="bg-primary-soft py-20 md:py-24">
        <div className="public-container">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">The right team</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">Contact a university office.</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {departments.map((department) => (
              <article key={department.name} className="public-lift rounded-2xl border border-white bg-white p-5">
                <h3 className="font-semibold">{department.name}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-ink-muted">{department.description}</p>
                <a href={`mailto:${department.email}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline"><Mail className="h-4 w-4" />{department.email}</a>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
