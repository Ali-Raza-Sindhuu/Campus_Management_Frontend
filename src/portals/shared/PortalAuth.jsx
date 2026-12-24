import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useLogin, useMe } from '@/features/identity/queries';
import { Button, ErrorState, Field, Input } from '@/shared/ui';
import { BrandLoader } from '@/shared/ui/Loader';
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

/** Sign-in and password pages of the portals: the form beside a campus photograph. */
export function PortalAuthLayout({ image, points, children }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/" className="flex items-center gap-3"><BrandMark /><span className="font-display text-[15px] font-semibold text-ink-900">Northbridge University</span></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <img src={image} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/25 to-transparent" />
        <ul className="absolute inset-x-0 bottom-0 space-y-2 p-12 text-[17px] leading-snug text-white">{points.map((line) => <li key={line}>{line}</li>)}</ul>
      </div>
    </div>
  );
}

/** Student and teacher sign-in. */
export function PortalLogin({ portal, title, hint, identifierLabel, image, points, other }) {
  useDocumentTitle(title);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const me = useMe();
  const login = useLogin();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [show, setShow] = useState(false);
  const next = safeNext(params.get('next'), portal);
  if (me.data?.portals?.includes(portal) && !login.isPending) return <Navigate to={me.data.user.mustChangePassword ? `/${portal}/change-password` : next} replace />;
  const submit = (event) => {
    event.preventDefault();
    login.mutate({ identifier: form.identifier.trim(), password: form.password, portal }, { onSuccess: (result) => navigate(result.user.mustChangePassword ? `/${portal}/change-password` : next, { replace: true }) });
  };
  const message = login.error?.message ?? (params.get('denied') ? 'This account does not have access to this portal.' : null);
  return (
    <PortalAuthLayout image={image} points={points}>
      <h1 className="text-[30px] font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-[15px] text-ink-500">{hint}</p>
      {message && <div role="alert" className="mt-6 flex gap-3 rounded-lg bg-danger-50 p-3.5 text-sm text-danger-700"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{message}</div>}
      <form className="mt-7 space-y-5" onSubmit={submit}>
        <Field label={identifierLabel}>{(field) => <Input id={field.id} autoComplete="username" required autoFocus value={form.identifier} onChange={(event) => setForm({ ...form, identifier: event.target.value })} />}</Field>
        <Field label="Password">{(field) => (
          <div className="relative"><Input id={field.id} className="pr-11" type={show ? 'text' : 'password'} autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-500 hover:text-ink-900">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>
        )}</Field>
        <Button type="submit" className="w-full" loading={login.isPending}>Sign in</Button>
      </form>
      <p className="mt-6 text-[13px] text-ink-500">Forgot your password? Ask the IT help desk to reset it. <Link to={other.to} className="font-medium text-brand-700 hover:underline">{other.label}</Link></p>
    </PortalAuthLayout>
  );
}
