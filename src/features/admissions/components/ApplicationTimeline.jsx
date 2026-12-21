import { Building2, Globe2, AlertTriangle } from 'lucide-react';
import { StageTracker, admissionStages } from './StageTracker';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatTime } from '@/shared/lib/format';

/**
 * Application journey — docs/12 P-04 tracking and docs/13 A-304 detail. One milestone track for both channels
 * (online / walk-in) followed by the dated event log. Applicants only ever receive public events from the API.
 */
const LABEL = {
  submitted: 'Submitted', under_scrutiny: 'Under scrutiny', correction_requested: 'Correction requested', eligible: 'Eligible',
  ineligible: 'Not eligible', offered: 'Offer issued', offer_accepted: 'Offer accepted', offer_declined: 'Offer declined', offer_expired: 'Offer expired', accepted: 'Offer accepted', confirmed: 'Seat confirmed', enrolled: 'Enrolled', withdrawn: 'Withdrawn',
};
export const applicationStatusLabel = (status) => LABEL[status] ?? String(status ?? '').replaceAll('_', ' ');

export function ApplicationTimeline({ status, channel, feeStatus, events = [], stageData, hideTrack = false, compact = false, className }) {
  const problem = status === 'ineligible' || status === 'correction_requested';
  const ChannelIcon = channel === 'walk_in' ? Building2 : Globe2;
  const lastChange = [...events].reverse().find((event) => event.toStatus)?.createdAt;
  return (
    <div className={className}>
      <div className="mb-5 flex items-center gap-2 text-[13px] text-ink-500">
        <ChannelIcon className="size-4 text-brand-600" aria-hidden="true" />
        {channel === 'walk_in' ? 'Walk-in application — entered at the admissions office' : 'Online application'}
      </div>

      {!hideTrack && <StageTracker compact={compact} stages={admissionStages({ status, feeStatus, ...stageData })} since={lastChange} />}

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
