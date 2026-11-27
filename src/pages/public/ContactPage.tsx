import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { submitContactMessage } from '@/services/contactService';
import { contactSchema, zodResolver, type ContactSchema } from '@/lib/validation';
import { PageHero } from '@/components/shared/PageHero';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export function ContactPage() {
  const form = useForm<ContactSchema>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });
  const mutation = useMutation({
    mutationFn: (values: ContactSchema) => submitContactMessage(values),
    onSuccess: () => form.reset(),
  });
  const submitError = mutation.error instanceof Error
    ? `Unable to send your message: ${mutation.error.message}`
    : mutation.error ? 'Unable to send your message. Please try again later.' : null;

  return (
    <>
      <PageHero eyebrow="Contact" title="We’re here to help." description="Whether you are exploring a programme, preparing an application, or planning a campus visit, we will help you find the right person." />
      <section className="bg-white py-20 md:py-24">
        <div className="public-container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Get in touch</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight">Let’s start a conversation.</h2>
            <p className="mt-4 leading-7 text-ink-muted">Reach out to our team during office hours or send us a message using the form. We will direct your question to the right office.</p>
            <p className="mt-8 rounded-xl border border-dashed border-line bg-portal-paper p-4 text-sm leading-6 text-ink-muted">Direct phone, postal, and office contact details have not been published. Messages submitted here are recorded for the admissions team.</p>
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

    </>
  );
}
