import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';

export function SISReportsSettingsPage() {
  return (
    <ModuleNotConnectedPage
      title="SIS reports and settings"
      description="SIS reports and policy snapshots are not connected to backend reporting endpoints."
      plannedContent={['Student and registration reports', 'Academic records and attendance reports', 'Data quality checks and export controls']}
    />
  );
}
