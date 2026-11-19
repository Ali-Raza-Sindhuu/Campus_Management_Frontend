import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, LogIn, AlertCircle, Shield, Sparkles } from 'lucide-react';
import { loginTeacher } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { paths } from '@/routes/paths';
import { isDemoMode } from '@/lib/dataMode';
import campusHero from '@/assets/campus-hero.png';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function TeacherLoginPage() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState(isDemoMode ? 'teacher@example.com' : '');
  const [password, setPassword] = useState(isDemoMode ? 'teacher0129' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    if (!identifier.trim()) {
      setFormError('Please enter your faculty email address.');
      return;
    }
    if (!password) {
      setFormError('Please enter your account password.');
      return;
    }

    setLoading(true);
    try {
      await loginTeacher({ email: identifier.trim(), password });
      navigate(paths.teacher.dashboard, { replace: true });
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        setFormError('Faculty authentication route is not provisioned on this backend deployment. Please switch to Demo Mode to explore the Teacher Portal.');
      } else {
        setFormError(getApiErrorMessage(err, 'Invalid credentials. Please verify your faculty email and password.'));
      }
    } finally {
      setLoading(false);
    }
  }

  function handleDemoAutofill() {
    setIdentifier('teacher@example.com');
    setPassword('teacher0129');
    setFormError('');
  }

  return (
    <div className="font-sans min-h-screen bg-cta text-slate-900 flex flex-col justify-between">
      {/* Header */}
      <header className="bg-cta border-b border-white/10 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-white">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center font-bold">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="block text-base font-bold leading-tight tracking-tight">Teacher Portal</span>
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">NorthBridge University</span>
            </div>
          </div>

          <span className="text-xs font-semibold text-slate-400">Faculty account access</span>
        </div>
      </header>

      {/* Main Section */}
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
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">Faculty & Teacher Portal</h1>
              <p className="text-xs text-slate-500 mt-1">
                Manage assigned courses, mark class attendance, enter assessment marks, and post resources.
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
                <span><Badge variant="primary" className="mb-1">Demo Teacher</Badge><br /><strong>teacher@example.com</strong> · <strong>teacher0129</strong></span>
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
              <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-800">
                <span className="font-semibold">Backend API Notice:</span> Live backend currently provisions Admin, Student, and Applicant accounts. Faculty portal workflows are demonstrated in Demo Mode.
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="teacher-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Faculty Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="teacher-email"
                    type="email"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. arjun.sharma@example.com"
                    className="rounded-xl pl-10 pr-3 text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="teacher-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <Input
                    id="teacher-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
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

              <Button
                type="submit"
                disabled={loading}
                variant="primary"
                size="md"
                className="mt-2 w-full rounded-xl text-xs shadow-md"
              >
                <LogIn className="w-4 h-4" />
                <span>{loading ? 'Signing in…' : 'Log In to Teacher Portal'}</span>
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              <p>University-issued faculty credentials only.</p>
              <p className="mt-1">
                For login inquiries, contact the Faculty Registrar Desk.
              </p>
            </div>
          </Card>
          </div>
        </div>
      </div>
  );
}
