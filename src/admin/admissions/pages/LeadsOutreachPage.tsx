import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const LeadsInquiriesTab = lazy(() => import('@/admin/admissions/tabs/LeadsTabs').then((m) => ({ default: m.LeadsInquiriesTab })));
const LeadsPartnersTab = lazy(() => import('@/admin/admissions/tabs/LeadsTabs').then((m) => ({ default: m.LeadsPartnersTab })));
const LeadsAppointmentsTab = lazy(() => import('@/admin/admissions/tabs/LeadsTabs').then((m) => ({ default: m.LeadsAppointmentsTab })));
const LeadsCommunicationsTab = lazy(() => import('@/admin/admissions/tabs/LeadsTabs').then((m) => ({ default: m.LeadsCommunicationsTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function LeadsOutreachPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'leads', label: 'Leads', permission: 'admission.lead.view', permissionPath: paths.admin.admission.leads, count: ADMISSION_TAB_COUNTS['leads:leads'], action: <HeaderButton label="Add inquiry" />, component: LeadsInquiriesTab },
    { id: 'partners', label: 'Partners', permission: 'admission.lead.view', permissionPath: paths.admin.admission.leads, component: LeadsPartnersTab },
    { id: 'appointments', label: 'Appointments', permission: 'admission.lead.view', permissionPath: paths.admin.admission.leads, component: LeadsAppointmentsTab },
    { id: 'communications', label: 'Communications', permission: 'admission.lead.view', permissionPath: paths.admin.admission.leads, action: <HeaderButton label="New campaign" />, component: LeadsCommunicationsTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Leads and Outreach"
      description="Move prospective applicants through the admissions pipeline and manage outreach communications."
      tabLabel={activeTab?.label}
      actions={activeTab?.action}
    >
      <TabbedPage
        tabs={tabs}
        allowedTabs={allowedTabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cycleId={cycleId}
      />
    </AdmissionPageShell>
  );
}
