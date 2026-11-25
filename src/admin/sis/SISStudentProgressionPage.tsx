import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function SISStudentProgressionPage() {
  return (
    <ModuleNotConnectedPage
      title="SIS student progression"
      description="Student progression decisions are not connected to backend academic records and policy endpoints."
      plannedContent={['Review term progression', 'Apply published academic standing rules', 'Record progression history']}
    />
  );
}
