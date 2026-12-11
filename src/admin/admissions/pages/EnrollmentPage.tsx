import { AdmissionPageShell } from '@/admin/admissions/components/AdmissionPageShell';
import { useAdmissionCycle } from '@/admin/admissions/components/cycleContext';
import { EnrollmentTab } from '@/admin/admissions/tabs/SingleViewTabs';

export function EnrollmentPage() {
  const { cycleId } = useAdmissionCycle();

  return (
    <AdmissionPageShell
      title="Enrollment"
      description="Move eligible applicants into enrolled student records."
      actions={<button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-white">Enroll all ready</button>}
    >
      <EnrollmentTab cycleId={cycleId} />
    </AdmissionPageShell>
  );
}
