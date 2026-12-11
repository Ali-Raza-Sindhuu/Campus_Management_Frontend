import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const ScholarshipsSchemesTab = lazy(() => import('@/admin/admissions/tabs/ScholarshipsTabs').then((m) => ({ default: m.ScholarshipsSchemesTab })));
const ScholarshipsApplicationsTab = lazy(() => import('@/admin/admissions/tabs/ScholarshipsTabs').then((m) => ({ default: m.ScholarshipsApplicationsTab })));
const ScholarshipsAwardsTab = lazy(() => import('@/admin/admissions/tabs/ScholarshipsTabs').then((m) => ({ default: m.ScholarshipsAwardsTab })));

export function ScholarshipsAidPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'schemes', label: 'Schemes', permission: 'admission.scholarship.view', permissionPath: paths.admin.admission.scholarships, component: ScholarshipsSchemesTab },
    { id: 'applications', label: 'Applications', permission: 'admission.scholarship.view', permissionPath: paths.admin.admission.scholarships, count: ADMISSION_TAB_COUNTS['scholarships:applications'], component: ScholarshipsApplicationsTab },
    { id: 'awards', label: 'Awards', permission: 'admission.scholarship.view', permissionPath: paths.admin.admission.scholarships, component: ScholarshipsAwardsTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Scholarships and Aid"
      description="Manage scholarship schemes, merit bands, applicant reviews, and financial aid awards."
      tabLabel={activeTab?.label}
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
