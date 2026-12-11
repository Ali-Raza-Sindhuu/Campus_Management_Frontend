import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const TransferCreditsTab = lazy(() => import('@/admin/admissions/tabs/SpecialApplicantsTabs').then((m) => ({ default: m.TransferCreditsTab })));
const InternationalApplicantsTab = lazy(() => import('@/admin/admissions/tabs/SpecialApplicantsTabs').then((m) => ({ default: m.InternationalApplicantsTab })));
const SpecialClaimsTab = lazy(() => import('@/admin/admissions/tabs/SpecialApplicantsTabs').then((m) => ({ default: m.SpecialClaimsTab })));

export function SpecialApplicantsPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'transfer', label: 'Transfer Credits', permission: 'admission.application.view', permissionPath: paths.admin.admission.applications, count: ADMISSION_TAB_COUNTS['special-applicants:transfer'], action: <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">Evaluate credit</button>, component: TransferCreditsTab },
    { id: 'international', label: 'International', permission: 'admission.application.view', permissionPath: paths.admin.admission.applications, component: InternationalApplicantsTab },
    { id: 'claims', label: 'Special Claims', permission: 'admission.application.view', permissionPath: paths.admin.admission.applications, component: SpecialClaimsTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Special Applicants"
      description="Manage credit transfers, international applicant checks, and reserved quota claims."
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
