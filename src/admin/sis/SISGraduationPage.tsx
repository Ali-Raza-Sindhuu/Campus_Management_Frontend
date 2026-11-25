import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function SISGraduationPage() {
  return (
    <ModuleNotConnectedPage
      title="SIS graduation and clearance"
      description="Graduation eligibility and clearance are not connected to backend SIS endpoints."
      plannedContent={['Configure programme graduation requirements', 'Manage student clearances', 'Assess and record graduation eligibility']}
    />
  );
}
