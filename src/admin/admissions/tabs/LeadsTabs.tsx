import { AdmissionLiveTab } from './AdmissionLiveTab';
import { PendingDesignTab } from '@/admin/admissions/components/PendingDesignTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

export function LeadsInquiriesTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Inquiries and Leads',
        columns: ['Lead', 'Contact', 'Interest', 'Next follow-up', 'Pipeline'],
        endpoint: 'leads',
      }}
    />
  );
}

export function LeadsPartnersTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Outreach Partners"
      description="School counselors, feeder institutions, and recruitment partner tracking will appear here."
    />
  );
}

export function LeadsAppointmentsTab(_props: AdmissionTabProps) {
  return (
    <PendingDesignTab
      title="Counseling Appointments"
      description="Campus visit and admissions counseling appointment scheduling will appear here."
    />
  );
}

export function LeadsCommunicationsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Communications',
        columns: ['Campaign', 'Audience', 'Channel', 'Sent', 'Status'],
      }}
    />
  );
}
