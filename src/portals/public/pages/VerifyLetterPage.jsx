import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { BadgeCheck, Search } from 'lucide-react';
import { useLetterCheck } from '@/features/letters/api';
import { Button, Field, Input } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { zodResolver } from '@/shared/lib/forms';
import { formatDate } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Honeypot } from '../components/Honeypot';

const schema = z.object({ letterNo: z.string().trim().min(5, 'Enter the letter number'), code: z.string().trim().length(8, 'The code has 8 signs'), website: z.string().optional() });

/** `/verify` — docs/13 ST25: number and code of a printed letter prove that the university gave it. */
export default function VerifyLetterPage() {
  useDocumentTitle('Check a letter');
  const check = useLetterCheck(); const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { letterNo: '', code: '', website: '' } });
  const submit = ({ website, ...values }) => check.mutate(website ? { ...values, website } : values); const letter = check.data;
  return (
    <>
      <PageHero title="Check a letter" breadcrumbs={[{ label: 'Check a letter' }]} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[340px_1fr]">
          <form onSubmit={handleSubmit(submit)} noValidate className="relative space-y-5 self-start [&_input]:h-11 [&_input]:uppercase">
            <Field label="Letter number" error={errors.letterNo?.message}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} autoComplete="off" placeholder="LTR-26-00001" {...register('letterNo')} />}</Field>
            <Field label="Code" helper="At the foot of the letter" error={errors.code?.message}>{(field) => <Input id={field.id} aria-describedby={field.describedBy} invalid={field.invalid} autoComplete="off" maxLength={8} {...register('code')} />}</Field>
            <Honeypot register={register} />
            <Button type="submit" variant="public-cta" size="lg" className="w-full" loading={check.isPending}><Search aria-hidden="true" />Check</Button>
          </form>
          <div aria-live="polite">
            {check.error && <div className="border-l-[3px] border-brand-600 bg-ink-50 p-6"><p className="text-[18px] font-semibold text-ink-950">{check.error.status === 404 ? 'Not a letter of this university' : 'The letter could not be checked'}</p><p className="mt-1 text-[15px] text-ink-600">{check.error.message}</p></div>}
            {letter && !check.isPending && (
              <article className="border border-ink-200">
                <header className="flex items-center gap-4 bg-side-900 px-6 py-5 text-night-0 sm:px-8"><BadgeCheck className="size-9 shrink-0" aria-hidden="true" /><div><p className="text-[20px] font-semibold leading-tight">Genuine letter</p><p className="mt-0.5 text-[14.5px]">{letter.letterNo}, given {formatDate(letter.issuedAt)}</p></div></header>
                <div className="p-6 sm:p-8">
                  <h2 className="text-[26px] font-medium leading-tight text-ink-950">{letter.fullName}</h2><p className="mt-1 text-[15px] text-ink-600">{letter.registrationNo}, {letter.programName}</p>
                  <h3 className="mt-7 text-[17px] font-semibold text-ink-950">{letter.typeName}</h3><p className="mt-3 max-w-[68ch] whitespace-pre-line text-[15.5px] leading-7 text-ink-800">{letter.text}</p>
                  <p className="mt-6 border-t border-ink-200 pt-4 text-[14px] text-ink-600">The paper must say the same.</p>
                </div>
              </article>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
