/** The four password rules, ticked while typing. */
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
