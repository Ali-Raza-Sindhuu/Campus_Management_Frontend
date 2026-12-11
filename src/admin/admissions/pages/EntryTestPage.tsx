import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const TestsSessionsTab = lazy(() => import('@/admin/admissions/tabs/TestsTabs').then((m) => ({ default: m.TestsSessionsTab })));
const TestsSlipsTab = lazy(() => import('@/admin/admissions/tabs/TestsTabs').then((m) => ({ default: m.TestsSlipsTab })));
const TestsMarksTab = lazy(() => import('@/admin/admissions/tabs/TestsTabs').then((m) => ({ default: m.TestsMarksTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function EntryTestPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'sessions', label: 'Test Sessions', permission: 'admission.test.view', permissionPath: paths.admin.admission.tests, count: ADMISSION_TAB_COUNTS['tests:sessions'], action: <HeaderButton label="New test session" />, component: TestsSessionsTab },
    { id: 'slips', label: 'Roll No. Slips', permission: 'admission.test.view', permissionPath: paths.admin.admission.rollSlips, count: ADMISSION_TAB_COUNTS['tests:slips'], action: <HeaderButton label="Generate slips" />, component: TestsSlipsTab },
    { id: 'marks', label: 'Test Marks', permission: 'admission.test_marks.view', permissionPath: paths.admin.admission.testMarks, action: <HeaderButton label="Import marks" />, component: TestsMarksTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Entry Test"
      description="Set up test sessions and venues, publish roll number slips, and record test marks."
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
