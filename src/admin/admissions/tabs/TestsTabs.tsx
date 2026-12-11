import { AdmissionLiveTab } from './AdmissionLiveTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function TestsSessionsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Test Sessions and Venues',
        columns: ['Session', 'Date', 'Shift', 'Candidates', 'Allocation'],
        kind: 'split',
      }}
    />
  );
}

export function TestsSlipsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Roll No. Slips',
        columns: ['Candidate', 'Roll number', 'Venue', 'Session', 'Slip status'],
      }}
    />
  );
}

export function TestsMarksTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Test Marks Entry',
        columns: ['Roll number', 'Candidate', 'Marks', 'Absent', 'Verification'],
      }}
    />
  );
}
