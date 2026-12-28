import { cn } from '@/shared/lib/cn';
import { humanize } from '@/shared/lib/format';

/* One neutral fill; only the words and the dot carry the meaning (docs/10 §12.1). */
const intents = {
  success: 'text-success-700', info: 'text-ink-700', warning: 'text-warning-700', danger: 'text-danger-700',
  neutral: 'text-ink-700', brand: 'text-brand-700', gold: 'text-ink-700',
};

const dots = { success: 'bg-success-700', info: 'bg-ink-800', warning: 'bg-warning-700', danger: 'bg-danger-700', neutral: 'bg-ink-300', brand: 'bg-brand-600', gold: 'bg-ink-500' };

/** Status → intent map (single list for the whole app) — docs/10 §6. */
const STATUS_INTENT = {
  success: ['active', 'approved', 'published', 'paid', 'verified', 'enrolled', 'open', 'available', 'confirmed', 'completed', 'present', 'passed', 'cleared', 'hired', 'posted', 'accepted', 'received', 'resolved', 'eligible', 'offer_accepted', 'fee_paid', 'results_published'],
  info: ['submitted', 'under_scrutiny', 'in_progress', 'registration', 'scheduled', 'issued', 'offered', 'offer', 'current', 'reserved', 'on_loan', 'contacted', 'interested', 'applied'],
  warning: ['draft', 'pending', 'pending_verification', 'partially_paid', 'partly_received', 'on_leave', 'probation', 'planned', 'under_construction', 'under_maintenance', 'under_renovation', 'waitlisted', 'correction_requested', 'late', 'new', 'unpaid', 'waitlist'],
  danger: ['rejected', 'overdue', 'suspended', 'dismissed', 'absent', 'failed', 'cancelled', 'revoked', 'expired', 'lost', 'terminated', 'locked', 'ineligible', 'offer_declined', 'offer_expired'],
  neutral: ['archived', 'retired', 'closed', 'graduated', 'inactive', 'withdrawn', 'vacated', 'void'],
};
export const intentForStatus = (status) => Object.keys(STATUS_INTENT).find((intent) => STATUS_INTENT[intent].includes(status)) ?? 'neutral';

/** A label on a neutral fill. With `dot` it says a state, so it looks like StatusBadge. */
export function Badge({ intent = 'neutral', dot = false, className, children }) {
  if (dot) return <State intent={intent} className={className}>{children}</State>;
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium', intents[intent], className)}>
      {children}
    </span>
  );
}

/** A status is a coloured dot with plain words, so a table of them stays calm. */
export function StatusBadge({ status, label }) {
  return <State intent={intentForStatus(status)}>{label ?? humanize(status)}</State>;
}

const State = ({ intent, className, children }) => (
  <span className={cn('inline-flex items-center gap-2 whitespace-nowrap text-[13px] font-medium', intent === 'danger' ? 'text-danger-700' : 'text-ink-800', className)}><span className={cn('size-2 shrink-0 rounded-full', dots[intent])} aria-hidden="true" />{children}</span>
);
