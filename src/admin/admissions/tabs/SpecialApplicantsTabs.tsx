import { AdmissionLiveTab } from './AdmissionLiveTab';
import { PendingDesignTab } from '@/admin/admissions/components/PendingDesignTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function TransferCreditsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Transfer Credits',
        columns: ['Application', 'Applicant', 'Prior institution', 'Credits', 'Status'],
        kind: 'split',
      }}
    />
  );
}

export function InternationalApplicantsTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="International Applicants"
      description="Passport verification, equivalency, and visa sponsorship workflows for international applicants will appear here."
    />
  );
}

export function SpecialClaimsTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Special Claims"
      description="Reserved quota, disability, sports, and special category claim verification will appear here."
    />
  );
}
