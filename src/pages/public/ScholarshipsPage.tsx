import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function ScholarshipsPage() {
  return (
    <ModuleNotConnectedPage
      title="Scholarships"
      description="Public scholarship listings are not available from the backend yet."
      plannedContent={['Published scholarship opportunities', 'Eligibility and required documents', 'Application instructions and deadlines']}
    />
  );
}
