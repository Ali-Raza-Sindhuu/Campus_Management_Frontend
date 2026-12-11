import { AdmissionLiveTab } from './AdmissionLiveTab';
import { PendingDesignTab } from '@/admin/admissions/components/PendingDesignTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function PaymentsListTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Application Payments',
        columns: ['Application', 'Applicant', 'Programme', 'Payment', 'Status'],
        endpoint: 'applications',
      }}
    />
  );
}

export function PaymentsChallansTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Fee Challans',
        columns: ['Challan', 'Applicant', 'Amount', 'Due date', 'Status'],
      }}
    />
  );
}

export function PaymentsReconciliationTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Payment Reconciliation"
      description="Bank statement matching, manual slip verification, and settlement batches will appear here."
    />
  );
}

export function PaymentsRefundsTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Refunds"
      description="Withdrawal refund calculations, approvals, and disbursement tracking will appear here."
    />
  );
}
