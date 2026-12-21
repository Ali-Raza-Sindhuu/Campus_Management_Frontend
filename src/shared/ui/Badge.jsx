import { cn } from '@/shared/lib/cn';
import { humanize } from '@/shared/lib/format';

const intents = {
  success: 'bg-success-50 text-success-700 ring-success-200',
  info: 'bg-info-50 text-info-700 ring-info-200',
  warning: 'bg-warning-50 text-warning-700 ring-warning-200',
  danger: 'bg-danger-50 text-danger-700 ring-danger-200',
  neutral: 'bg-ink-100 text-ink-700 ring-ink-200',
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  gold: 'bg-gold-100 text-gold-700 ring-gold-300',
};

const dots = { success: 'bg-success-700', info: 'bg-info-700', warning: 'bg-warning-700', danger: 'bg-danger-700', neutral: 'bg-ink-500', brand: 'bg-brand-600', gold: 'bg-gold-500' };

/** Status → intent map (single list for the whole app) — docs/10 §6. */
const STATUS_INTENT = {
  success: ['active', 'approved', 'published', 'paid', 'verified', 'enrolled', 'open', 'available', 'confirmed', 'completed', 'present', 'passed', 'cleared', 'hired', 'posted', 'accepted', 'resolved', 'eligible', 'offer_accepted', 'fee_paid', 'results_published'],
  info: ['submitted', 'under_scrutiny', 'in_progress', 'registration', 'scheduled', 'issued', 'offered', 'offer', 'current', 'reserved', 'on_loan', 'contacted', 'interested', 'applied'],
  warning: ['draft', 'pending', 'pending_verification', 'partially_paid', 'on_leave', 'probation', 'planned', 'under_construction', 'under_maintenance', 'under_renovation', 'waitlisted', 'correction_requested', 'late', 'new', 'unpaid', 'waitlist'],
  danger: ['rejected', 'overdue', 'suspended', 'dismissed', 'absent', 'failed', 'cancelled', 'revoked', 'expired', 'lost', 'terminated', 'locked', 'ineligible', 'offer_declined', 'offer_expired'],
  neutral: ['archived', 'retired', 'closed', 'graduated', 'inactive', 'withdrawn', 'vacated', 'void'],
};
export const intentForStatus = (status) => Object.keys(STATUS_INTENT).find((intent) => STATUS_INTENT[intent].includes(status)) ?? 'neutral';

export function Badge({ intent = 'neutral', dot = false, className, children }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', intents[intent], className)}>
      {dot && <span className={cn('size-1.5 rounded-full', dots[intent])} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }) {
  return <Badge intent={intentForStatus(status)} dot>{label ?? humanize(status)}</Badge>;
}
