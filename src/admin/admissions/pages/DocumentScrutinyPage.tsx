import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { ScrutinyTab } from '@/admin/admissions/tabs/SingleViewTabs';

export function DocumentScrutinyPage() {
  const { cycleId } = useAdmissionCycle();

  return (
    <AdmissionPageShell
      title="Document Scrutiny"
      description="Work the verification queue with reviewer assignment and decisions."
      actions={<button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">Assign reviewer</button>}
    >
      <ScrutinyTab cycleId={cycleId} />
    </AdmissionPageShell>
  );
}
