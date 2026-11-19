import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { loginAdmission, loginStudent } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import { isDemoMode } from '@/lib/dataMode';
import campusHero from '@/assets/campus-hero.png';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function StudentLoginPage({ experience = 'official' }: { experience?: 'official' | 'applicant' }) {
  const applicant = experience === 'applicant';
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState(isDemoMode ? (applicant ? 'applicant@example.com' : 'student@example.com') : '');
  const [password, setPassword] = useState(isDemoMode ? 'student0129' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    if (!identifier.trim()) {
      setFormError('Please enter your registered email address.');
      return;
    }
    if (!password) {
      setFormError('Please enter your account password.');
      return;
    }

    setLoading(true);
    try {
      if (applicant) await loginAdmission({ email: identifier.trim(), password });
      else await loginStudent({ email: identifier.trim(), password });
      const destination = (location.state as { from?: { pathname?: string } })?.from?.pathname || (applicant ? paths.student.applications : paths.student.dashboard);
      navigate(destination, { replace: true });
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Invalid credentials. Please verify your email and password.'));
    } finally {
      setLoading(false);
    }
  }

  function handleDemoAutofill() {
    setIdentifier(applicant ? 'applicant@example.com' : 'student@example.com');
    setPassword('student0129');
    setFormError('');
  }

  return (
    <div className="font-sans min-h-screen bg-cta text-slate-900 flex flex-col justify-between">
      {/* Top University Nav */}
      <header className="bg-cta border-b border-white/10 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center font-bold">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="block text-base font-bold leading-tight tracking-tight">NorthBridge</span>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">University</span>
            </div>
          </Link>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-300">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            {applicant && <Link to={paths.admissionsApply} className="text-primary hover:text-primary transition-colors">Create admission account</Link>}
          </div>
        </div>
      </header>

      {/* Main Split Section */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden py-12 px-4 sm:px-8">
        <div className="absolute inset-0 z-0">
          <img
            src={campusHero}
            alt="University Campus"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cta via-cta to-cta backdrop-blur-[1px]" />
        </div>

        <div className="relative z-10 max-w-md w-full mx-auto">
          <Card className="rounded-2xl border-slate-100 bg-white p-6 shadow-2xl sm:p-8">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-primary-soft text-primary flex items-center justify-center mx-auto mb-3 shadow-xs">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">{applicant ? 'Applicant Login' : 'Official Student Login'}</h1>
              <p className="text-xs text-slate-500 mt-1">
                {applicant ? 'Continue your admission application and track its review.' : 'Use your university credentials to access academic services.'}
              </p>
            </div>

            {formError && (
              <div role="alert" className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            {isDemoMode ? (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-primary-soft bg-primary-soft p-3 text-xs text-ink">
                <span><Badge variant="primary" className="mb-1">{applicant ? 'Demo Applicant' : 'Demo Student'}</Badge><br /><strong>{applicant ? 'applicant@example.com' : 'student@example.com'}</strong> · <strong>{applicant ? 'applicant0129' : 'student0129'}</strong></span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDemoAutofill}
                  className="text-primary hover:underline"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Autofill</span>
                </Button>
              </div>
            ) : (
              import.meta.env.DEV && (
                <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="mb-1 border-primary/40 text-primary">Live Backend Mode</Badge>
                    {applicant && (
                      <Link to={paths.student.register} className="text-xs font-semibold text-primary hover:underline">
                        Register applicant
                      </Link>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    {applicant
                      ? 'Applicant accounts authenticate with your registered email and password.'
                      : 'Enrolled students authenticate with their university credentials.'}
                  </p>
                </div>
              )
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    {applicant ? 'Applicant email' : 'Student ID or university email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter registered email"
                    className="rounded-xl pl-10 pr-3 text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter account password"
                    className="rounded-xl pl-10 pr-10 text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                  <Input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 p-0 accent-primary"
                  />
                  <span>Remember me</span>
                </label>
                <Link to={paths.contact} className="text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                disabled={loading}
                variant="primary"
                size="md"
                className="mt-2 w-full rounded-xl text-xs shadow-md"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Signing in…' : 'Log In'}</span>
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
              {applicant && <>New applicant without an account? <Link to={paths.admissionsApply} className="text-primary font-bold hover:underline">Create one here</Link></>}
            </div>
          </Card>
          </div>
        </div>
      </div>
  );
}
