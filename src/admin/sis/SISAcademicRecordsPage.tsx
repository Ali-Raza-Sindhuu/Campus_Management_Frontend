import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function SISAcademicRecordsPage() {
  return (
    <ModuleNotConnectedPage
      title="SIS academic records"
      description="Gradebook and transcript records are not connected to a backend SIS endpoint."
      plannedContent={['Record and publish course results', 'Generate official transcripts', 'Review academic history and GPA']}
    />
  );
}
