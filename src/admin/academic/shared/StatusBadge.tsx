import { StatusBadge as DataStatusBadge } from '@/components/ui/data-table/StatusBadge';

export type AcademicStatus =
  | 'draft'
  | 'active'
  | 'pending'
  | 'approved'
  | 'published'
  | 'closed'
  | 'archived'
  | 'rejected';

const statusTones: Record<AcademicStatus, 'neutral' | 'success' | 'warning' | 'info' | 'danger' | 'primary'> = {
  draft: 'neutral',
  active: 'success',
  pending: 'warning',
  approved: 'success',
  published: 'info',
  closed: 'danger',
  archived: 'neutral',
  rejected: 'danger',
};

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase() as AcademicStatus;
  const tone = key in statusTones ? statusTones[key] : 'neutral';
  return <span data-academic-status={key}><DataStatusBadge label={status} tone={tone} variant="pill" /></span>;
}
