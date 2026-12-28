import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, Lock, UserRound } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { useLogin, useMe } from '@/features/identity/queries';
import { CodeStep, needsCode } from '@/features/identity/components/TwoStep';
import { Button, Checkbox, Dialog, Field, Input } from '@/shared/ui';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AuthLayout } from '../components/AuthLayout';

const schema = z.object({
  identifier: z.string().trim().min(1, 'Enter your username or email'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean().optional(),
});

/** Only same-portal relative paths are accepted as a return URL. */
const safeNext = (value) => (value && value.startsWith('/admin') && !value.startsWith('//') ? value : '/admin');

/** A-000 Admin sign-in — docs/10 §7.3, docs/01 §3. */
export default function LoginPage() {
  useDocumentTitle('Sign in · Admin');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const me = useMe();
  const login = useLogin();
  const { data: institution } = useInstitution();
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [codeStep, setCodeStep] = useState(false);
  const { register, handleSubmit, setError, getValues, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { identifier: '', password: '', remember: false } });

  if (me.data?.portals?.includes('admin') && !login.isPending) return <Navigate to={me.data.user.mustChangePassword ? '/admin/change-password' : safeNext(params.get('next'))} replace />;

  const onSubmit = (values, code) => login.mutate({ ...values, portal: 'admin', ...(typeof code === 'string' ? { code } : {}) }, {
    onSuccess: (result) => navigate(result.user.mustChangePassword ? '/admin/change-password' : safeNext(params.get('next')), { replace: true }),
    onError: (error) => { if (needsCode(error)) setCodeStep(true); else { setCodeStep(false); applyServerErrors(error, setError); } },
  });
  const trackCaps = (event) => setCapsLock(event.getModifierState?.('CapsLock') ?? false);
  const serverError = login.error && !needsCode(login.error) && !login.error.errors?.some((item) => item.path) ? login.error : null;
  const denied = params.get('denied') === '1';

  return (
    <AuthLayout>
      <h1 className="text-[32px] font-semibold tracking-tight text-ink-900">{codeStep ? 'One more step' : 'Welcome back'}</h1>
      <p className="mt-2 text-[15px] text-ink-500">{codeStep ? 'Your password is correct.' : 'Sign in to the administration portal.'}</p>

      {(serverError || denied) && (
        <div role="alert" className="mt-6 flex gap-3 rounded-lg border border-danger-200 bg-danger-50 p-3.5 text-sm text-danger-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{serverError?.message ?? 'Your account does not have access to this portal.'}</span>
        </div>
      )}

      {codeStep && <div className="mt-8"><CodeStep login={login} send={(code) => onSubmit(getValues(), code)} onBack={() => { login.reset(); setCodeStep(false); }} /></div>}
      <form onSubmit={handleSubmit((values) => onSubmit(values))} noValidate className={codeStep ? 'hidden' : 'mt-8 space-y-5'}>
        <Field label="Username or email" error={errors.identifier?.message}>
          {(field) => (
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} autoComplete="username" autoFocus className="h-12 pl-10" {...register('identifier')} />
            </div>
          )}
        </Field>
        <Field label="Password" error={errors.password?.message} helper={capsLock ? 'Caps Lock is on' : undefined}>
          {(field) => (
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-400" aria-hidden="true" />
              <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="h-12 px-10" onKeyUp={trackCaps} onKeyDown={trackCaps} {...register('password')} />
              <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-800" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
                {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
              </button>
            </div>
          )}
        </Field>
        <div className="flex items-center justify-between">
          <Checkbox label="Keep me signed in" {...register('remember')} />
          <button type="button" onClick={() => setHelpOpen(true)} className="text-sm font-semibold text-brand-600 hover:text-brand-700 hover:underline">Forgot password?</button>
        </div>
        <Button type="submit" size="lg" className="h-12 w-full text-[15px]" loading={login.isPending}>Sign in</Button>
      </form>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen} title="Reset your password" description="Staff passwords are reset by the IT service desk." className="max-w-md">
        <p className="text-ink-600">Contact IT from your official email{institution?.email ? <> at <a className="font-semibold text-brand-600 hover:underline" href={`mailto:${institution.email}?subject=Admin%20portal%20password%20reset`}>{institution.email}</a></> : ''}. They will verify your identity and issue a temporary password that you change at your next sign-in.</p>
        <Button className="mt-6 w-full" variant="secondary" onClick={() => setHelpOpen(false)}>Got it</Button>
      </Dialog>
    </AuthLayout>
  );
}
