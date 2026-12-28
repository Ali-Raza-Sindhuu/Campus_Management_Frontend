import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useApplicant, useApplicantSignIn } from '@/features/applicant/queries';
import { Button, Field, Input } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const STEPS = ['Apply online', 'Pay the processing fee', 'Upload your documents', 'Sit the entry test', 'Answer your offer', 'Start at Northbridge'];
/** Only pages of the applicant's own account are accepted as the way back. */
const safeNext = (value) => (/^\/apply\/(home|account|applications\/[0-9A-Z]{26}(\/edit)?)$/.test(value ?? '') ? value : '/apply/home');

/** `/apply/login` — docs/12, AD16. */
export default function ApplicantLoginPage() {
  useDocumentTitle('Applicant sign in');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const me = useApplicant();
  const signIn = useApplicantSignIn();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const next = safeNext(params.get('next'));
  if (me.data && !signIn.isPending) return <Navigate to={me.data.mustChangePassword ? '/apply/password' : next} replace />;
  const submit = (event) => {
    event.preventDefault();
    signIn.mutate({ email: form.email.trim(), password: form.password }, { onSuccess: (account) => navigate(account.mustChangePassword ? '/apply/password' : next, { replace: true }) });
  };
  return (
    <div className="grid lg:min-h-[calc(100vh-73px)] lg:grid-cols-[1fr_1.15fr]">
      <div className="hidden bg-brand-600 px-12 py-12 text-night-0 lg:flex lg:items-center xl:px-20">
        <div>
          <p className="font-display text-[34px] font-medium leading-[1.12]">Your way into Northbridge</p>
          <ol className="mt-8 space-y-4">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-4 text-[15.5px]">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/50 text-[13px] font-semibold tabular-nums">{index + 1}</span>{step}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="flex items-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-[400px] [&_input]:h-11">
          <h1 className="text-[32px] font-medium leading-tight text-ink-950">Sign in to your application</h1>
          {signIn.error && <div role="alert" className="mt-6 flex gap-3 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-700"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{signIn.error.message}</div>}
          <form onSubmit={submit} className="mt-7 space-y-5">
            <Field label="Email">{(field) => <Input id={field.id} type="email" autoComplete="username" required autoFocus value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />}</Field>
            <Field label="Password">{(field) => (
              <div className="relative"><Input id={field.id} className="pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-500 hover:text-ink-900">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>
            )}</Field>
            <Button type="submit" variant="public-cta" size="lg" className="w-full" loading={signIn.isPending}>Sign in</Button>
          </form>
          <p className="mt-6 text-[14px] text-ink-600">Forgot your password? The <Link to="/contact" className="font-semibold text-brand-700 hover:underline">admissions office</Link> gives you a new one.</p>
          <div className="mt-6 flex gap-6 border-t border-ink-200 pt-6 text-[14px] font-semibold">
            <Link to="/apply" className="text-brand-700 hover:underline">New application</Link>
            <Link to="/apply/track" className="text-brand-700 hover:underline">Track without signing in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
