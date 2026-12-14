import { BarChart3, Fingerprint, ShieldCheck } from 'lucide-react';
import { BrandMark } from './Brand';

const points = [
  [ShieldCheck, 'Role-based access', 'Every page and action follows your role and scope.'],
  [BarChart3, 'Live university data', 'Admissions, academics, finance and HR in one place.'],
  [Fingerprint, 'Fully audited', 'Sign-ins and changes are recorded for accountability.'],
];

/** Auth page template — docs/10 §7.3: 55 % photo panel, 45 % form panel; photo becomes a header on mobile. */
export function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[55fr_45fr]">
      <div className="relative isolate flex min-h-40 flex-col overflow-hidden bg-brand-900 lg:min-h-screen">
        <img src="/images/login-admin.jpg" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgb(79_7_22/0.92)_0%,rgb(79_7_22/0.78)_45%,rgb(17_24_39/0.55)_100%)]" aria-hidden="true" />
        <div className="flex items-center gap-3 p-6 lg:p-10">
          <BrandMark className="size-10" />
          <span className="leading-tight"><span className="block font-display text-lg font-extrabold text-white">Northbridge University</span><span className="block text-xs font-medium uppercase tracking-[0.18em] text-white/60">Administration</span></span>
        </div>
        <div className="mt-auto hidden p-10 pb-14 lg:block xl:p-14">
          <h2 className="max-w-lg text-balance text-[42px] font-extrabold leading-[1.1] text-white">Run the whole university from one place.</h2>
          <ul className="mt-10 grid max-w-xl gap-5">
            {points.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gold-300 ring-1 ring-white/15 backdrop-blur"><Icon className="size-5" aria-hidden="true" /></span>
                <span><span className="block font-semibold text-white">{title}</span><span className="block text-sm text-white/70">{text}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-col px-6 py-10 sm:px-12">
        <div className="m-auto w-full max-w-[400px]">{children}</div>
        <p className="mt-10 flex items-center justify-center gap-2 text-center text-xs text-ink-500"><ShieldCheck className="size-4 text-ink-400" aria-hidden="true" />Authorised staff only. Sign-ins are recorded.</p>
      </div>
    </div>
  );
}

export function PasswordStrength({ value }) {
  const rules = [[/.{10,}/, '10+ characters'], [/[A-Z]/, 'Uppercase letter'], [/[a-z]/, 'Lowercase letter'], [/\d/, 'Number']];
  const passed = rules.filter(([rule]) => rule.test(value)).length;
  const colours = ['bg-ink-200', 'bg-danger-700', 'bg-warning-700', 'bg-warning-700', 'bg-success-700'];
  return (
    <div aria-live="polite">
      <div className="flex gap-1.5" aria-hidden="true">{rules.map((rule, index) => <span key={rule[1]} className={`h-1.5 flex-1 rounded-full transition-colors ${index < passed ? colours[passed] : 'bg-ink-200'}`} />)}</div>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        {rules.map(([rule, label]) => <li key={label} className={rule.test(value) ? 'text-success-700' : 'text-ink-500'}>{rule.test(value) ? '✓' : '○'} {label}</li>)}
      </ul>
    </div>
  );
}
