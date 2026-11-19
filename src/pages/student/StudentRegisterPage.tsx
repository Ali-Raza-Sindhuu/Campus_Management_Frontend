import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  PenTool,
  Files,
  BarChart3,
  GraduationCap,
  AlertCircle,
} from 'lucide-react';
import { registerAdmission } from '@/services/authService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { passwordPolicyMessage, passwordSchema } from '@/lib/validation';
import { paths } from '@/routes/paths';
import campusHero from '@/assets/campus-hero.png';

export function StudentRegisterPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmation: '',
    agreeTerms: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  function updateField<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    const errors: Partial<Record<keyof typeof form, string>> = {};
    if (!form.name.trim()) errors.name = 'Full name is required as per academic records.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!form.phone.trim() || form.phone.trim().length < 8) {
      errors.phone = 'Enter a valid mobile contact number.';
    }
    if (!passwordSchema.safeParse(form.password).success) {
      errors.password = passwordPolicyMessage;
    }
    if (form.password !== form.confirmation) {
      errors.confirmation = 'Passwords do not match.';
    }
    if (!form.agreeTerms) {
      errors.agreeTerms = 'You must agree to the Terms and Conditions and Privacy Policy.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await registerAdmission({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        passwordConfirmation: form.confirmation,
      });

      // Directive: After successful registration, redirect student directly to admission form
      navigate(paths.student.applications, { replace: true });
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Unable to create account. Please verify your details.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="font-sans min-h-screen bg-cta text-slate-900 flex flex-col justify-between">
      {/* Top University Nav matching Reference Image */}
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

          <nav aria-label="Portal Top Links" className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <Link to={paths.programs} className="hover:text-white transition-colors">Programmes</Link>
            <Link to={paths.admissions} className="text-white px-3 py-1 rounded-full bg-white/15">Admissions</Link>
            <Link to={paths.faculties} className="hover:text-white transition-colors">Academics</Link>
            <Link to={paths.campusLife} className="hover:text-white transition-colors">Campus Life</Link>
            <Link to={paths.about} className="hover:text-white transition-colors">About Us</Link>
            <Link to={paths.contact} className="hover:text-white transition-colors">Contact</Link>
          </nav>

          <Link
            to={paths.admissionsLogin}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg border border-white/30 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
          >
            <User className="w-3.5 h-3.5" />
            <span>Applicant Login</span>
          </Link>
        </div>
      </header>

      {/* Main Split Hero & Form Section */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden py-10 px-4 sm:px-8">
        {/* Campus Background Image with Deep Blue Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src={campusHero}
            alt="University Campus Building"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cta via-cta to-cta backdrop-blur-[1px]" />
        </div>

        <div className="relative z-10 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Headline and 3 Features */}
          <div className="lg:col-span-7 text-white space-y-8 pr-0 lg:pr-6">
            <div className="inline-block px-3.5 py-1 rounded-full bg-success-soft/20 text-primary text-xs font-bold uppercase tracking-widest border border-success/30">
              ADMISSIONS 2026–2027
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.15]">
                Create Your <br />
                <span className="text-primary">Admission Account</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                Start your university admission journey by creating an admission applicant account.
                Fill in your details, submit your application, and track the status online in real time.
              </p>
            </div>

            {/* 3 Highlights matching reference */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                <div className="w-9 h-9 rounded-lg bg-primary-soft/20 text-primary flex items-center justify-center mb-3">
                  <PenTool className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-white">Apply Online</h4>
                <p className="text-xs text-slate-300 mt-1 leading-snug">
                  Complete the admission form in a few guided steps
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                <div className="w-9 h-9 rounded-lg bg-primary-soft/20 text-purple-300 flex items-center justify-center mb-3">
                  <Files className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-white">Upload Documents</h4>
                <p className="text-xs text-slate-300 mt-1 leading-snug">
                  Submit required academic transcripts and identity proofs
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                <div className="w-9 h-9 rounded-lg bg-success-soft/20 text-primary flex items-center justify-center mb-3">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-white">Track Application</h4>
                <p className="text-xs text-slate-300 mt-1 leading-snug">
                  Check verification, eligibility, and decision status
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Registration Card matching Reference */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 border border-slate-100">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 leading-tight">Create Admission Account</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Register to start your online admission application.</p>
                </div>
              </div>

              {formError && (
                <div role="alert" className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
                {/* Full Name */}
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name (as per academic records) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                  {fieldErrors.name && <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.name}</p>}
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="Enter a valid email address"
                      className="w-full pl-10 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                  {fieldErrors.email && <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.email}</p>}
                </div>

                {/* Mobile Number */}
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-phone"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      placeholder="Enter 10-digit mobile number"
                      className="w-full pl-10 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                  </div>
                  {fieldErrors.phone && <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.phone}</p>}
                </div>

                {/* Create Password */}
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1">
                    Create Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder="Create a strong password (min 8 chars)"
                      className="w-full pl-10 pr-10 py-2 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.password}</p>}
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-confirm"
                      type={showConfirmation ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.confirmation}
                      onChange={(e) => updateField('confirmation', e.target.value)}
                      placeholder="Re-enter your password"
                      className="w-full pl-10 pr-10 py-2 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmation(!showConfirmation)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showConfirmation ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmation ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirmation && <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.confirmation}</p>}
                </div>

                {/* Terms and Privacy Acceptance */}
                <div className="pt-1">
                  <label className="flex items-start gap-2 cursor-pointer text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={form.agreeTerms}
                      onChange={(e) => updateField('agreeTerms', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
                    />
                    <span>
                      I agree to the <Link to={paths.faqs} className="text-primary hover:underline">Terms and Conditions</Link> and <Link to={paths.faqs} className="text-primary hover:underline">Privacy Policy</Link>. <span className="text-red-500">*</span>
                    </span>
                  </label>
                  {fieldErrors.agreeTerms && <p className="text-[11px] text-red-600 mt-1 font-medium">{fieldErrors.agreeTerms}</p>}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-cta hover:bg-primary-hover text-white font-semibold text-xs shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Creating Account…' : 'Create Account'}</span>
                </button>
              </form>

              {/* Login Link */}
              <div className="mt-4 pt-3 border-t border-slate-100 text-center text-xs text-slate-600">
                Already have an admission account?{' '}
                <Link to={paths.admissionsLogin} className="text-primary font-bold hover:underline">
                  Login Here
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
