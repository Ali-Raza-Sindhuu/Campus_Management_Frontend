import { AdmissionLiveTab } from './AdmissionLiveTab';
import { PendingDesignTab } from '@/admin/admissions/components/PendingDesignTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function CyclesDetailsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Admission Cycles',
        columns: ['Cycle', 'Intake term', 'Application window', 'Status', 'Readiness'],
        endpoint: 'cycles',
      }}
    />
  );
}

export function CyclesSeatsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Program Seats and Quotas',
        columns: ['Programme', 'Total seats', 'Open merit', 'Self finance', 'Unallocated'],
        kind: 'split',
      }}
    />
  );
}

export function CyclesEligibilityTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Eligibility Rules',
        columns: ['Rule', 'Programme', 'Type', 'Mode', 'State'],
        kind: 'split',
      }}
    />
  );
}

export function CyclesMeritFormulaTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Merit Formulas',
        columns: ['Component', 'Weight', 'Threshold', 'Applies to', 'State'],
        kind: 'split',
      }}
    />
  );
}

export function CyclesDocumentsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Document Checklists',
        columns: ['Document', 'Requirement', 'Allowed types', 'Size limit', 'Order'],
        kind: 'split',
      }}
    />
  );
}

export function CyclesFeesTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Application Fee Setup',
        columns: ['Programme', 'Application fee', 'Late fee', 'Seat confirmation', 'Readiness'],
        kind: 'split',
      }}
    />
  );
}

export function CyclesReadinessTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Cycle Readiness"
      description="Pre-launch readiness checks across seats, eligibility rules, merit formulas, documents, and fee setup will appear here."
    />
  );
}
