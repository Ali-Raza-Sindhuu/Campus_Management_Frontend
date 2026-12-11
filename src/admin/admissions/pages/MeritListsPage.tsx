import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { MeritListsTab } from '@/admin/admissions/tabs/SingleViewTabs';

export function MeritListsPage() {
  const { cycleId } = useAdmissionCycle();

  return (
    <AdmissionPageShell
      title="Merit Lists"
      description="Run, compare, approve, and publish merit decisions."
      actions={<button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">Generate draft</button>}
    >
      <MeritListsTab cycleId={cycleId} />
    </AdmissionPageShell>
  );
}
