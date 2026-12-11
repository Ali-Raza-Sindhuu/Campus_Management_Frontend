import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const SupportGrievancesTab = lazy(() => import('@/admin/admissions/tabs/SupportTabs').then((m) => ({ default: m.SupportGrievancesTab })));
const SupportReportsTab = lazy(() => import('@/admin/admissions/tabs/SupportTabs').then((m) => ({ default: m.SupportReportsTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function GrievancesReportsPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'grievances', label: 'Grievances', permission: 'admission.grievance.view', permissionPath: paths.admin.admission.grievances, count: ADMISSION_TAB_COUNTS['support:grievances'], action: <HeaderButton label="Review selected" />, component: SupportGrievancesTab },
    { id: 'reports', label: 'Reports', permission: 'admission.report.view', permissionPath: paths.admin.admission.reports, action: <HeaderButton label="Export report" />, component: SupportReportsTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Grievances and Reports"
      description="Track SLA-bound applicant concerns and generate admission reports."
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
