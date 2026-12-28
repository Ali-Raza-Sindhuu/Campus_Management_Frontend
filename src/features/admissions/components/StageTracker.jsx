import { Check, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/**
 * Admission stage tracker — docs/13 §7.0 (design ref 01, chevron stages with "N days" on the current step).
 * Used by A-305 Application detail and the public tracker P-04 /apply/track, so staff and applicants see the same journey.
 */
const AFTER_ELIGIBLE = ['eligible', 'offered', 'offer_accepted', 'offer_declined', 'offer_expired', 'enrolled'];
const AFTER_OFFER = ['offered', 'offer_accepted', 'offer_declined', 'offer_expired', 'enrolled'];
const STOPPED = { ineligible: 'Not eligible', withdrawn: 'Withdrawn', offer_declined: 'Declined', offer_expired: 'Expired' };

/** Derives the eight stages from an application record (admin detail or public tracking payload — extra fields optional). */
export function admissionStages({ status, feeStatus, tests = [], interviews = [], merit = [], offers = [] }) {
  const is = (list) => list.includes(status);
  const assessed = tests.some((test) => test.status === 'results_published') || interviews.some((interview) => interview.status === 'scored') || is(AFTER_OFFER);
  const offerAccepted = status === 'enrolled' || status === 'offer_accepted' || offers.some((offer) => ['accepted', 'fee_paid', 'enrolled'].includes(offer.status));
  const stages = [
    { key: 'applied', label: 'Applied', done: status !== 'draft' },
    { key: 'fee', label: 'Fee paid', done: feeStatus === 'paid' },
    { key: 'scrutiny', label: 'Scrutiny', done: is([...AFTER_ELIGIBLE, 'ineligible']) },
    { key: 'eligible', label: 'Eligible', done: is(AFTER_ELIGIBLE), stopped: status === 'ineligible' },
    { key: 'assessment', label: 'Assessment', done: assessed },
    { key: 'merit', label: 'Merit list', done: merit.some((entry) => entry.runStatus === 'published') || is(AFTER_OFFER) },
    { key: 'offer', label: 'Offer', done: offerAccepted, stopped: status === 'offer_declined' || status === 'offer_expired' },
    { key: 'enrolled', label: 'Enrolled', done: status === 'enrolled' },
  ];
  const currentIndex = stages.findIndex((stage) => !stage.done || stage.stopped);
  return stages.map((stage, index) => {
    if (stage.stopped) return { ...stage, state: 'stopped', note: STOPPED[status] };
    if (stage.done) return { ...stage, state: 'done' };
    if (index === currentIndex) return status === 'withdrawn' ? { ...stage, state: 'stopped', note: STOPPED.withdrawn } : { ...stage, state: 'current' };
    return { ...stage, state: 'upcoming' };
  });
}

const daysSince = (value) => (value ? Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000)) : null);

export function StageTracker({ stages, since, compact = false, className }) {
  const days = daysSince(since);
  return (
    <ol className={cn(compact ? 'grid grid-cols-2 gap-1.5 sm:grid-cols-4' : 'relative flex min-w-0 overflow-x-auto pb-1', className)} aria-label="Admission stages">
      {stages.map((stage, index) => {
        const first = index === 0;
        const last = index === stages.length - 1;
        return (
          <li key={stage.key} aria-current={stage.state === 'current' ? 'step' : undefined}
            className={cn(
              'relative flex h-9 items-center justify-center gap-1.5 whitespace-nowrap text-[12.5px] font-medium',
              compact ? 'rounded-md px-2' : 'min-w-[118px] flex-auto shrink-0 px-5',
              !compact && !first && '-ml-2.5',
              stage.state === 'done' && 'bg-brand-50 text-brand-700',
              stage.state === 'current' && 'bg-brand-600 text-night-0',
              stage.state === 'upcoming' && 'bg-ink-100 text-ink-500',
              stage.state === 'stopped' && 'bg-warning-50 text-warning-700',
            )}
            style={compact ? undefined : { clipPath: first ? 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%)' : last ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 12px 50%)' : 'polygon(0 0, calc(100% - 12px) 0, 100% 50%, calc(100% - 12px) 100%, 0 100%, 12px 50%)', borderRadius: first ? '8px 0 0 8px' : last ? '0 8px 8px 0' : undefined }}>
            {stage.state === 'done' && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
            {stage.state === 'stopped' && <X className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
            <span>{stage.label}</span>
            {stage.state === 'current' && days !== null && <span className="font-normal text-white/80">· {days === 0 ? 'today' : `${days} ${days === 1 ? 'day' : 'days'}`}</span>}
            {stage.state === 'stopped' && stage.note && <span className="font-normal">· {stage.note}</span>}
            <span className="sr-only">{stage.state === 'done' ? '(complete)' : stage.state === 'current' ? '(current stage)' : stage.state === 'stopped' ? '(stopped)' : '(upcoming)'}</span>
          </li>
        );
      })}
    </ol>
  );
}
