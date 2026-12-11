import { AdmissionLiveTab } from './AdmissionLiveTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function ApplicationsListTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Applications',
        columns: ['Application', 'Applicant', 'Programme', 'Stage', 'Status'],
        endpoint: 'applications',
      }}
    />
  );
}

export function ApplicantsListTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Applicants',
        columns: ['Application', 'Applicant', 'Programme', 'Status', 'Submitted'],
        endpoint: 'applications',
      }}
    />
  );
}
