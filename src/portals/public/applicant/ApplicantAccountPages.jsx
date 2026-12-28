import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { changePassword, saveProfile } from '@/features/applicant/api';
import { useAccountMutation, useApplicant } from '@/features/applicant/queries';
import { PasswordStrength } from '@/features/identity/components/PasswordStrength';
import { passwordSchema } from '@/features/identity/password';
import { Button, Field, Input } from '@/shared/ui';
import { Section } from '@/shared/ui/public';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AccountHead } from './ApplicantShell';

const FIELDS = [['currentPassword', 'Current password', 'current-password'], ['newPassword', 'New password', 'new-password'], ['confirmPassword', 'Repeat the new password', 'new-password']];

function PasswordForm({ onDone }) {
  const change = useAccountMutation(changePassword);
  const { register, handleSubmit, setError, reset, watch, formState: { errors } } = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  const submit = ({ currentPassword, newPassword }) => change.mutate({ currentPassword, newPassword }, {
    onSuccess: () => { toast.success('Password changed'); reset(); onDone?.(); },
    onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
  });
  return (
    <form className="space-y-5" onSubmit={handleSubmit(submit)} noValidate>
      {FIELDS.map(([name, label, autoComplete]) => (
        <div key={name} className="space-y-3">
          <Field label={label} error={errors[name]?.message}>{(field) => <Input id={field.id} type="password" autoComplete={autoComplete} invalid={field.invalid} aria-describedby={field.describedBy} {...register(name)} />}</Field>
          {name === 'newPassword' && <PasswordStrength value={watch('newPassword')} />}
        </div>
      ))}
      <Button type="submit" variant="public-cta" loading={change.isPending}>Change password</Button>
    </form>
  );
}

/** `/apply/password` — the one-time password of the admissions office is replaced first (AD16). */
export function ApplicantPasswordPage() {
  useDocumentTitle('Choose your password');
  const navigate = useNavigate();
  return (
    <Section>
      <div className="mx-auto max-w-md">
        <AccountHead title="Choose your own password" />
        <PasswordForm onDone={() => navigate('/apply/home', { replace: true })} />
      </div>
    </Section>
  );
}

/** `/apply/account` */
export function ApplicantAccountPage() {
  useDocumentTitle('Your account');
  const { data: me } = useApplicant();
  const save = useAccountMutation(saveProfile);
  const [phone, setPhone] = useState(me.phone ?? '');
  const submit = (event) => {
    event.preventDefault();
    save.mutate({ phone: phone.trim() }, { onSuccess: () => toast.success('Mobile number saved'), onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  };
  return (
    <Section>
      <AccountHead title="Your account" />
      <div className="grid gap-12 lg:grid-cols-2">
        <form onSubmit={submit} className="max-w-md space-y-5">
          <h2 className="text-[22px] font-medium text-ink-950">Contact</h2>
          <Field label="Email" helper="You sign in with this address">{(field) => <Input id={field.id} aria-describedby={field.describedBy} value={me.email} readOnly className="bg-ink-50 text-ink-600" />}</Field>
          <Field label="Mobile number">{(field) => <Input id={field.id} type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />}</Field>
          <Button type="submit" variant="public-cta" loading={save.isPending} disabled={phone.trim() === me.phone || phone.trim().length < 10}>Save number</Button>
        </form>
        <div className="max-w-md">
          <h2 className="mb-5 text-[22px] font-medium text-ink-950">Password</h2>
          <PasswordForm />
        </div>
      </div>
    </Section>
  );
}
