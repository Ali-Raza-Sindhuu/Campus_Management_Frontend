import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function AboutPage() {
  return (
    <ModuleNotConnectedPage
      title="University profile"
      description="Approved university profile content is not connected to a public backend endpoint."
      plannedContent={['Institution history and mission', 'Leadership profiles', 'Campus facilities and approved statistics']}
    />
  );
}
