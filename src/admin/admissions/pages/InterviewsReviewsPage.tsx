import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const InterviewsListTab = lazy(() => import('@/admin/admissions/tabs/InterviewsTabs').then((m) => ({ default: m.InterviewsListTab })));
const InterviewsCommitteeTab = lazy(() => import('@/admin/admissions/tabs/InterviewsTabs').then((m) => ({ default: m.InterviewsCommitteeTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function InterviewsReviewsPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'interviews', label: 'Interviews', permission: 'admission.interview.view', permissionPath: paths.admin.admission.interviews, count: ADMISSION_TAB_COUNTS['interviews:interviews'], action: <HeaderButton label="Generate slots" />, component: InterviewsListTab },
    { id: 'committee', label: 'Committee Reviews', permission: 'admission.interview.view', permissionPath: paths.admin.admission.interviews, count: ADMISSION_TAB_COUNTS['interviews:committee'], action: <HeaderButton label="Record review" />, component: InterviewsCommitteeTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Interviews and Reviews"
      description="Schedule interview panels, score candidates, and consolidate committee recommendations."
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
