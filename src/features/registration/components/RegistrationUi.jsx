import { CheckCircle2, CircleAlert, Clock3, XCircle } from 'lucide-react';
import { Badge, Select } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';

/** Shared Registration UI — docs/13 §6.0 (RG1–RG16). */

export const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** "1:08:00-09:20,3:08:00-09:20" → "Mon, Wed 08:00–09:20". The portals pass their 12-hour `clock`: "Mon, Wed 8:00 AM to 9:20 AM". */
export function formatSchedule(schedule, clock) {
  if (!schedule) return 'No timetable yet';
  const slots = String(schedule).split(',').map((part) => { const at = part.indexOf(':'); return { day: Number(part.slice(0, at)), range: clock ? part.slice(at + 1).split('-').map(clock).join(' to ') : part.slice(at + 1).replace('-', '–') }; });
  const byRange = new Map();
  for (const slot of slots) byRange.set(slot.range, [...(byRange.get(slot.range) ?? []), DAYS[slot.day]]);
  return [...byRange.entries()].map(([range, days]) => `${days.join(', ')} ${range}`).join(' · ');
}

const TYPE_INTENT = { regular: 'neutral', repeat: 'danger', improvement: 'warning', audit: 'info' };
export const TypeBadge = ({ type }) => <Badge intent={TYPE_INTENT[type] ?? 'neutral'}>{type === 'regular' ? 'Regular' : type === 'repeat' ? 'Repeat (F)' : type === 'improvement' ? 'Improvement' : 'Audit'}</Badge>;

const ELIGIBILITY = { eligible: ['success', 'Eligible'], condonable: ['warning', 'Condonable'], short: ['danger', 'Short attendance (SA)'], condoned: ['info', 'Condoned'] };
export const EligibilityBadge = ({ value }) => { const [intent, label] = ELIGIBILITY[value] ?? ['neutral', value]; return <Badge intent={intent} dot>{label}</Badge>; };

/** The same results in the student's words: no rule numbers, and what to do about a failed one (S-04). */
const STUDENT_WORDS = {
  NOT_ACTIVE: () => 'Only active students can register. Ask the Registrar about your status.',
  NOT_ACTIVATED: () => 'The Registrar has not opened this semester for you yet.',
  HOLD_BLOCKS: (item) => `A hold blocks registration: ${(item.holds ?? []).map((hold) => hold.reason).join('; ') || 'ask the Registrar'}`,
  STANDING_BLOCK: () => 'The Registrar must decide about your academic standing first.',
  PREREQUISITE_MISSING: (item) => item.message.replace(/^Missing: /, 'Pass first: '),
};
export const studentWords = (item) => ((!item.ok && STUDENT_WORDS[item.code]?.(item)) || item.message.replace(/ \((normal|overload|probation)\)/, ''));

/** One line per rule result from the API (RG2–RG9). */
export function RuleChecks({ checks = [], compact = false, forStudent = false }) {
  return (
    <ul className={cn('space-y-1', compact ? 'text-[12px]' : 'text-[13px]')}>
      {checks.map((item, index) => {
        const Icon = !item.ok ? XCircle : item.provisional || item.waived ? Clock3 : CheckCircle2;
        return (
          <li key={`${item.rule}-${index}`} className="flex items-start gap-1.5">
            <Icon className={cn('mt-0.5 size-3.5 shrink-0', !item.ok ? 'text-danger-700' : item.provisional || item.waived ? 'text-warning-700' : 'text-success-700')} aria-hidden="true" />
            <span className={cn(!item.ok ? 'text-danger-700' : 'text-ink-700')}>{forStudent ? studentWords(item) : <><span className="font-mono text-[11px] text-ink-500">{item.rule}</span> {item.message}</>}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** RG7 — credits registered + selected against the allowed maximum. */
export function CreditMeter({ load, selected = 0, owner = 'your' }) {
  if (!load) return null;
  const total = Number(load.registered) + Number(selected);
  const max = Number(load.max) || 18;
  const over = total > max;
  const under = total > 0 && total < Number(load.min);
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-medium text-ink-800">Credit load</span>
        <span className={cn('tabular-nums font-semibold', over ? 'text-danger-700' : 'text-ink-900')}>{total} / {max}</span>
      </div>
      <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-ink-100" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={total} aria-label="Credit load">
        <div className={cn('h-full rounded-full', over ? 'bg-danger-700' : under ? 'bg-warning-700' : 'bg-brand-600')} style={{ width: `${Math.min(100, (total / max) * 100)}%` }} />
        <span className="absolute inset-y-0 w-px bg-ink-400" style={{ left: `${(Number(load.min) / max) * 100}%` }} aria-hidden="true" />
      </div>
      <p className="mt-1.5 text-[12px] text-ink-500">
        {load.registered} registered{selected ? ` + ${selected} selected` : ''} · minimum {load.min} ·{' '}
        {load.basis === 'probation' ? 'probation limit' : load.basis === 'overload' ? 'overload allowed (CGPA ≥ 3.50)' : 'normal limit'}
      </p>
      {over && <p className="mt-1 flex items-center gap-1 text-[12.5px] text-danger-700"><CircleAlert className="size-3.5" aria-hidden="true" />Above {owner} limit of {max} credits.</p>}
    </div>
  );
}

/** Term chooser fed by the Students lookups (terms newest first). */
export function TermSelect({ terms = [], value, onChange, label = 'Term' }) {
  return (
    <label className="inline-flex items-center gap-2 text-[13px] text-ink-600">
      {label}
      <Select aria-label={label} className="h-9 w-auto min-w-40" value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
        {terms.map((term) => <option key={term.id} value={String(term.id)}>{term.code} · {term.name}</option>)}
      </Select>
    </label>
  );
}

/** The term to open by default: one in progress or in exams, else the next planned one, else the newest. */
export function defaultTerm(terms = [], prefer = 'current') {
  // A student's own activated term wins over another open term (e.g. a planned term they are not activated for).
  const by = (statuses) => terms.find((term) => statuses.includes(term.status) && term.activation) ?? terms.find((term) => statuses.includes(term.status));
  const pick = prefer === 'next' ? by(['registration', 'planned']) ?? by(['in_progress', 'exams']) : by(['in_progress', 'exams']) ?? by(['registration', 'planned']);
  return String((pick ?? terms[0])?.id ?? '');
}
