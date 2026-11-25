import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function InternationalApplicationPage() {
  return (
    <ModuleNotConnectedPage
      title="International student application"
      description="The backend does not currently provide international student application endpoints."
      plannedContent={['International applicant profile', 'Programme selection and document submission', 'Application status and review history']}
    />
  );
}
