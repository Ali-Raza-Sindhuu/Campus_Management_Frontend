import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useLogin, useMe } from '@/features/identity/queries';
import { CodeStep, needsCode } from '@/features/identity/components/TwoStep';
import { Button, ErrorState, Field, Input } from '@/shared/ui';
import { BrandLoader } from '@/shared/ui/Loader';
import { AuthShell } from '@/shared/ui/AuthShell';
import { BrandMark } from '@/portals/admin/components/Brand';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** Guard of the student and teacher portals: signed in, entitled to this portal, password already changed. */
export function RequirePortal({ portal, children }) {
  const me = useMe();
  const { pathname, search } = useLocation();
  if (me.isPending) return <BrandLoader label="Northbridge University" />;
  if (me.isError) {
    if (me.error.status === 401) return <Navigate to={`/${portal}/login?next=${encodeURIComponent(pathname + search)}`} replace />;
    return <div className="p-8"><ErrorState error={me.error} onRetry={me.refetch} /></div>;
  }
  if (!me.data.portals.includes(portal)) return <Navigate to={`/${portal}/login?denied=1`} replace />;
  if (me.data.user.mustChangePassword) return <Navigate to={`/${portal}/change-password`} replace />;
  return children;
}

/** Only same-portal relative paths are accepted as a return URL. */
const safeNext = (value, portal) => (value && (value === `/${portal}` || value.startsWith(`/${portal}/`)) ? value : `/${portal}`);

/** Sign-in and password pages of the portals — the shared AuthShell. */
export function PortalAuthLayout({ portal, image, children }) {
  const student = portal === 'student';
  return (
    <AuthShell brand={<BrandMark onColour={student} />} portal={portal} label={student ? 'Student portal' : 'Teacher portal'} image={image}
      headline={student ? 'Your whole semester, in one place.' : 'Teaching work, without the paperwork.'}>
      {children}
    </AuthShell>
  );
}

/** Student and teacher sign-in. */
export function PortalLogin({ portal, title, hint, identifierLabel, image, other }) {
  useDocumentTitle(title);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const me = useMe();
  const login = useLogin();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [show, setShow] = useState(false);
  const [codeStep, setCodeStep] = useState(false);
  const next = safeNext(params.get('next'), portal);
  if (me.data?.portals?.includes(portal) && !login.isPending) return <Navigate to={me.data.user.mustChangePassword ? `/${portal}/change-password` : next} replace />;
  const send = (code) => login.mutate({ identifier: form.identifier.trim(), password: form.password, portal, ...(code ? { code } : {}) }, { onError: (error) => setCodeStep(needsCode(error)), onSuccess: (result) => navigate(result.user.mustChangePassword ? `/${portal}/change-password` : next, { replace: true }) });
  const submit = (event) => { event.preventDefault(); send(); };
  const message = (needsCode(login.error) ? null : login.error?.message) ?? (params.get('denied') ? 'This account cannot open this portal.' : null);
  return (
    <PortalAuthLayout portal={portal} image={image}>
      <h1 className="text-[26px] font-semibold tracking-tight">{codeStep ? 'One more step' : title}</h1>
      <p className="mt-1.5 text-sm text-ink-500">{codeStep ? 'Your password is correct.' : hint}</p>
      {message && <div role="alert" className="mt-6 flex gap-3 rounded-lg bg-danger-50 p-3.5 short:mt-4 short:p-3 text-sm text-danger-700"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{message}</div>}
      {codeStep ? <div className="mt-6"><CodeStep login={login} send={send} onBack={() => { login.reset(); setCodeStep(false); }} /></div> : <form className="mt-6 space-y-4 short:mt-4 short:space-y-3" onSubmit={submit}>
        <Field label={identifierLabel}>{(field) => <Input id={field.id} autoComplete="username" required autoFocus value={form.identifier} onChange={(event) => setForm({ ...form, identifier: event.target.value })} />}</Field>
        <Field label="Password">{(field) => (
          <div className="relative"><Input id={field.id} className="pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-500 hover:text-ink-900">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>
        )}</Field>
        <Button type="submit" size="lg" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>}
      <p className="mt-5 text-[13px] text-ink-500 short:mt-3">Forgot your password? Ask the IT help desk. <Link to={other.to} className="font-medium text-brand-700 hover:underline">{other.label}</Link></p>
    </PortalAuthLayout>
  );
}
