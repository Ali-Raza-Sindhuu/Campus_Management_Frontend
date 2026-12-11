import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const ApplicationsListTab = lazy(() => import('@/admin/admissions/tabs/ApplicationsTabs').then((m) => ({ default: m.ApplicationsListTab })));
const ApplicantsListTab = lazy(() => import('@/admin/admissions/tabs/ApplicationsTabs').then((m) => ({ default: m.ApplicantsListTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function AdmissionApplicationsPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'applications', label: 'Applications', permission: 'admission.application.view', permissionPath: paths.admin.admission.applications, count: ADMISSION_TAB_COUNTS['applications:applications'], action: <HeaderButton label="Bulk actions" />, component: ApplicationsListTab },
    { id: 'applicants', label: 'Applicants', permission: 'admission.applicant.view', permissionPath: paths.admin.admission.applicants, count: ADMISSION_TAB_COUNTS['applications:applicants'], action: <HeaderButton label="Export list" />, component: ApplicantsListTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Applications"
      description="Process applications through scrutiny, verification, and decision, and review applicant identities."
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
