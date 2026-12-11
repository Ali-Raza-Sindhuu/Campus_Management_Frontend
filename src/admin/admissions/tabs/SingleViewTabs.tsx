import { AdmissionLiveTab } from './AdmissionLiveTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function ScrutinyTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Document Scrutiny',
        columns: ['Application', 'Applicant', 'Programme', 'Payment', 'Status'],
        kind: 'split',
        endpoint: 'applications',
      }}
    />
  );
}

export function MeritListsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Merit Lists',
        columns: ['Rank', 'Applicant', 'Merit score', 'Quota', 'Outcome'],
      }}
    />
  );
}

export function EnrollmentTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Enrollment',
        columns: ['Application', 'Enrollment', 'State', 'Student number', 'Activation'],
        endpoint: 'enrollment',
      }}
    />
  );
}
