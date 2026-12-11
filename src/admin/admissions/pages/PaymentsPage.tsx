import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const PaymentsListTab = lazy(() => import('@/admin/admissions/tabs/PaymentsTabs').then((m) => ({ default: m.PaymentsListTab })));
const PaymentsChallansTab = lazy(() => import('@/admin/admissions/tabs/PaymentsTabs').then((m) => ({ default: m.PaymentsChallansTab })));
const PaymentsReconciliationTab = lazy(() => import('@/admin/admissions/tabs/PaymentsTabs').then((m) => ({ default: m.PaymentsReconciliationTab })));
const PaymentsRefundsTab = lazy(() => import('@/admin/admissions/tabs/PaymentsTabs').then((m) => ({ default: m.PaymentsRefundsTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function PaymentsPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'payments', label: 'Payments', permission: 'admission.payment.view', permissionPath: paths.admin.admission.payments, count: ADMISSION_TAB_COUNTS['payments:payments'], action: <HeaderButton label="Import bank file" />, component: PaymentsListTab },
    { id: 'challans', label: 'Challans', permission: 'admission.challan.view', permissionPath: paths.admin.admission.challans, count: ADMISSION_TAB_COUNTS['payments:challans'], action: <HeaderButton label="Generate challan" />, component: PaymentsChallansTab },
    { id: 'reconciliation', label: 'Reconciliation', permission: 'admission.payment.view', permissionPath: paths.admin.admission.payments, component: PaymentsReconciliationTab },
    { id: 'refunds', label: 'Refunds', permission: 'admission.payment.view', permissionPath: paths.admin.admission.payments, component: PaymentsRefundsTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Payments"
      description="Reconcile application fees, generate challans, and track refunds."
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
