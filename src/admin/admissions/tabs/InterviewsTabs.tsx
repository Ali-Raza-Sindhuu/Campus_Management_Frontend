import { AdmissionLiveTab } from './AdmissionLiveTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function InterviewsListTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Interviews',
        columns: ['Candidate', 'Panel', 'Slot', 'Score', 'Status'],
        kind: 'split',
      }}
    />
  );
}

export function InterviewsCommitteeTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Committee Reviews',
        columns: ['Candidate', 'Committee', 'Reviewer', 'Recommendation', 'Status'],
        kind: 'split',
      }}
    />
  );
}
