import { AdmissionLiveTab } from './AdmissionLiveTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function SupportGrievancesTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Applicant Grievances',
        columns: ['Grievance', 'Applicant', 'Type', 'SLA due', 'Status'],
      }}
    />
  );
}

export function SupportReportsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Admission Reports',
        columns: ['Report', 'Last generated', 'Rows', 'Owner', 'Availability'],
        kind: 'split',
      }}
    />
  );
}
