import { Building2, Check, Globe2, AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatTime } from '@/shared/lib/format';

/**
 * Application journey — docs/12 P-04 tracking and docs/13 A-304 detail. One milestone track for both channels
 * (online / walk-in) followed by the dated event log. Applicants only ever receive public events from the API.
 */
const MILESTONES = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'fee', label: 'Fee received' },
  { key: 'under_scrutiny', label: 'Scrutiny' },
  { key: 'eligible', label: 'Eligible' },
  { key: 'offered', label: 'Offer' },
  { key: 'enrolled', label: 'Enrolled' },
];
const RANK = { draft: -1, submitted: 0, correction_requested: 2, under_scrutiny: 2, ineligible: 2, eligible: 3, offered: 4, accepted: 4, confirmed: 4, enrolled: 5 };
const LABEL = {
  submitted: 'Submitted', under_scrutiny: 'Under scrutiny', correction_requested: 'Correction requested', eligible: 'Eligible',
  ineligible: 'Not eligible', offered: 'Offer issued', accepted: 'Offer accepted', confirmed: 'Seat confirmed', enrolled: 'Enrolled', withdrawn: 'Withdrawn',
};
export const applicationStatusLabel = (status) => LABEL[status] ?? String(status ?? '').replaceAll('_', ' ');

export function ApplicationTimeline({ status, channel, feeStatus, events = [], className }) {
  const reached = RANK[status] ?? 0;
  const problem = status === 'ineligible' || status === 'correction_requested';
  const done = (milestone, index) => (milestone.key === 'fee' ? feeStatus === 'paid' : index === 0 ? reached >= 0 : reached >= index);
  const ChannelIcon = channel === 'walk_in' ? Building2 : Globe2;
  return (
    <div className={className}>
      <div className="mb-5 flex items-center gap-2 text-[13px] text-ink-500">
        <ChannelIcon className="size-4 text-brand-600" aria-hidden="true" />
        {channel === 'walk_in' ? 'Walk-in application — entered at the admissions office' : 'Online application'}
      </div>

      <ol className="grid grid-cols-6 gap-1" aria-label="Application progress">
        {MILESTONES.map((milestone, index) => {
          const complete = done(milestone, index);
          const current = !complete && index === Math.max(...MILESTONES.map((m, i) => (done(m, i) ? i : -1))) + 1;
          return (
            <li key={milestone.key} className="flex flex-col gap-2">
              <span className={cn('h-1.5 rounded-full transition-colors', complete ? 'bg-brand-600' : current ? (problem ? 'bg-warning-700' : 'bg-brand-200') : 'bg-ink-100')} />
              <span className={cn('flex items-center gap-1 text-[12px] font-medium', complete ? 'text-ink-900' : 'text-ink-400')}>
                {complete && <Check className="size-3 text-brand-600" aria-hidden="true" />}{milestone.label}
              </span>
            </li>
          );
        })}
      </ol>

      {problem && (
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-warning-50 px-3 py-2.5 text-[13px] text-warning-700">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {status === 'ineligible' ? 'This application did not meet the eligibility criteria.' : 'The admissions office asked for a correction — see the latest update below.'}
        </p>
      )}

      {events.length > 0 && (
        <ol className="relative mt-7 space-y-5 border-l border-ink-200 pl-6">
          {[...events].reverse().map((event, index) => (
            <li key={event.id ?? index} className="relative">
              <span className={cn('absolute -left-[29px] top-1 size-2.5 rounded-full ring-4 ring-white', index === 0 ? 'bg-brand-600' : 'bg-ink-300')} aria-hidden="true" />
              <p className="text-sm font-medium text-ink-900">{applicationStatusLabel(event.toStatus) || 'Update'}</p>
              {event.note && <p className="mt-0.5 text-[13px] text-ink-600">{event.note}</p>}
              <p className="mt-0.5 text-xs text-ink-400">{formatDate(event.createdAt)} · {formatTime(event.createdAt)}{event.actorName ? ` · ${event.actorName}` : ''}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
