import { AdmissionLiveTab } from './AdmissionLiveTab';
import { PendingDesignTab } from '@/admin/admissions/components/PendingDesignTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function OffersListTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Offers and Letters',
        columns: ['Offer', 'Application', 'Status', 'Expires', 'Reference'],
        endpoint: 'offers',
      }}
    />
  );
}

export function OffersConditionsTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Offer Conditions"
      description="Conditional admission requirements, pending result deadlines, and condition clearance tracking will appear here."
    />
  );
}

export function OffersWaitlistTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Waitlist and Seat Movement',
        columns: ['Rank', 'Applicant', 'Quota', 'Seat state', 'Next action'],
        kind: 'split',
      }}
    />
  );
}

export function OffersSeatLedgerTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Seat Ledger"
      description="Real-time programme seat consumption, quota releases, and movement audit ledger will appear here."
    />
  );
}

export function OffersLettersTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Offer Letters"
      description="Offer letter templates, batch generation, and dispatch tracking will appear here."
    />
  );
}
