import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { CycleStrip } from '@/admin/admissions/components/CycleStrip';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const CyclesDetailsTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesDetailsTab })));
const CyclesSeatsTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesSeatsTab })));
const CyclesEligibilityTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesEligibilityTab })));
const CyclesMeritFormulaTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesMeritFormulaTab })));
const CyclesDocumentsTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesDocumentsTab })));
const CyclesFeesTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesFeesTab })));
const CyclesReadinessTab = lazy(() => import('@/admin/admissions/tabs/CyclesTabs').then((m) => ({ default: m.CyclesReadinessTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function AdmissionCyclesPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'details', label: 'Details', permission: 'admission.cycle.view', permissionPath: paths.admin.admission.cycles, action: <HeaderButton label="New cycle" />, component: CyclesDetailsTab },
    { id: 'seats', label: 'Program Seats', permission: 'admission.program_seat.view', permissionPath: paths.admin.admission.programSeats, count: ADMISSION_TAB_COUNTS['cycles:seats'], action: <HeaderButton label="Add programme" />, component: CyclesSeatsTab },
    { id: 'eligibility', label: 'Eligibility Rules', permission: 'admission.eligibility.view', permissionPath: paths.admin.admission.eligibilityRules, count: ADMISSION_TAB_COUNTS['cycles:eligibility'], action: <HeaderButton label="New rule" />, component: CyclesEligibilityTab },
    { id: 'merit-formula', label: 'Merit Formula', permission: 'admission.merit_formula.view', permissionPath: paths.admin.admission.meritFormulas, action: <HeaderButton label="New formula" />, component: CyclesMeritFormulaTab },
    { id: 'documents', label: 'Document Checklists', permission: 'admission.document_checklist.view', permissionPath: paths.admin.admission.documentChecklists, count: ADMISSION_TAB_COUNTS['cycles:documents'], action: <HeaderButton label="Add document" />, component: CyclesDocumentsTab },
    { id: 'fees', label: 'Fee Setup', permission: 'admission.fee_setup.view', permissionPath: paths.admin.admission.feeSetup, action: <HeaderButton label="Save fee setup" />, component: CyclesFeesTab },
    { id: 'readiness', label: 'Readiness', permission: 'admission.cycle.view', permissionPath: paths.admin.admission.cycles, component: CyclesReadinessTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Admission Cycles"
      description="Define intake windows, seats, eligibility rules, merit formulas, documents, fees, and launch readiness."
      tabLabel={activeTab?.label}
      actions={activeTab?.action}
      aboveBody={<CycleStrip />}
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
