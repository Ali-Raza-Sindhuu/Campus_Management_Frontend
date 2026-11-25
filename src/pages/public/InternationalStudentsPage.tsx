import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function InternationalStudentsPage() {
  return (
    <ModuleNotConnectedPage
      title="International admissions"
      description="International admissions guidance and applications are not connected to a backend module."
      plannedContent={['Published international programme requirements', 'International application workflow', 'Credential equivalence and visa guidance']}
    />
  );
}
