import { lazy, useMemo } from 'react';
import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { TabbedPage, useResolvedTab, type TabDefinition } from '@/admin/admissions/components/TabbedPage';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ADMISSION_TAB_COUNTS } from '@/admin/admissions/components/admissionConstants';
import { paths } from '@/routes/paths';

const OffersListTab = lazy(() => import('@/admin/admissions/tabs/OffersTabs').then((m) => ({ default: m.OffersListTab })));
const OffersConditionsTab = lazy(() => import('@/admin/admissions/tabs/OffersTabs').then((m) => ({ default: m.OffersConditionsTab })));
const OffersWaitlistTab = lazy(() => import('@/admin/admissions/tabs/OffersTabs').then((m) => ({ default: m.OffersWaitlistTab })));
const OffersSeatLedgerTab = lazy(() => import('@/admin/admissions/tabs/OffersTabs').then((m) => ({ default: m.OffersSeatLedgerTab })));
const OffersLettersTab = lazy(() => import('@/admin/admissions/tabs/OffersTabs').then((m) => ({ default: m.OffersLettersTab })));

function HeaderButton({ label }: { label: string }) {
  return <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">{label}</button>;
}

export function OffersWaitlistPage() {
  const { cycleId } = useAdmissionCycle();

  const tabs = useMemo<TabDefinition[]>(() => [
    { id: 'offers', label: 'Offers', permission: 'admission.offer.view', permissionPath: paths.admin.admission.offers, count: ADMISSION_TAB_COUNTS['offers:offers'], action: <HeaderButton label="Generate offers" />, component: OffersListTab },
    { id: 'conditions', label: 'Conditions', permission: 'admission.offer.view', permissionPath: paths.admin.admission.offers, component: OffersConditionsTab },
    { id: 'waitlist', label: 'Waitlist', permission: 'admission.waitlist.view', permissionPath: paths.admin.admission.waitlist, count: ADMISSION_TAB_COUNTS['offers:waitlist'], action: <HeaderButton label="Run dry run" />, component: OffersWaitlistTab },
    { id: 'seat-ledger', label: 'Seat Ledger', permission: 'admission.waitlist.view', permissionPath: paths.admin.admission.waitlist, component: OffersSeatLedgerTab },
    { id: 'letters', label: 'Letters', permission: 'admission.offer.view', permissionPath: paths.admin.admission.offers, component: OffersLettersTab },
  ], []);

  const { allowedTabs, activeTab, setActiveTab } = useResolvedTab(tabs);

  return (
    <AdmissionPageShell
      title="Offers and Waitlist"
      description="Issue and monitor admission offers, conditions, waitlist promotions, seat ledger, and offer letters."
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
