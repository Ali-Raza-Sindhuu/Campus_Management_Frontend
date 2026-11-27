import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { getApiErrorMessage } from '@/services/apiErrors';
import { activateStudentAccount } from '@/services/studentAdmissionService';
import { paths } from '@/routes/paths';

const fieldClass = 'mt-1 h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 text-sm text-white outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-500/20';

export function StudentAccountActivationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => new URLSearchParams(location.search).get('token')?.trim() ?? '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ studentNumber: string; enrollmentNumber: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (token) navigate(location.pathname, { replace: true });
  }, [location.pathname, navigate, token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('This activation link is missing its security token. Open the link from your welcome email.');
      return;
    }
    if (password !== passwordConfirmation) {
      setError('The password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const activation = await activateStudentAccount({ token, password, passwordConfirmation });
      setResult({ studentNumber: activation.studentNumber, enrollmentNumber: activation.enrollmentNumber });
      setPassword('');
      setPasswordConfirmation('');
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Student account activation failed.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-950 px-4 py-10 font-sans text-white">
      <section className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl sm:p-9">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-white">
          <ArrowLeft className="size-4" /> NorthBridge Home
        </Link>
        <div className="mt-7 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary text-white">
            <GraduationCap className="size-6" />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">Student Portal</p>
          <h1 className="mt-1 text-2xl font-extrabold">Activate your account</h1>
          <p className="mt-2 text-sm text-slate-400">Choose a password to activate your university student account.</p>
        </div>

        {result ? (
          <div role="status" className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-4 text-sm text-emerald-100">
            <p className="font-semibold">Student account activated.</p>
            <p className="mt-2">Student number: {result.studentNumber}</p>
            <p>Enrollment number: {result.enrollmentNumber}</p>
            <p className="mt-2">Sign in to the student portal. You will be asked to change this password before continuing.</p>
            <Link to={paths.student.portalLogin} className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover">
              Continue to student sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {!token && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-sm text-rose-200">This activation link is missing its security token. Open the link from your welcome email.</p>}
            <label className="block text-sm font-medium text-slate-200">
              Student password
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-200">
              Confirm student password
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={passwordConfirmation}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
                className={fieldClass}
              />
            </label>
            <p className="text-xs text-slate-400">Use at least 6 characters, one uppercase letter, and one special character.</p>
            {error && token && <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}
            <button type="submit" disabled={saving || !token} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? 'Activating account…' : 'Activate student account'}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
