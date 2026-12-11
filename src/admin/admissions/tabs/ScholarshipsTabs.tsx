import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, LayoutList } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { EmptyState } from '@/components/ui/empty-state';
import { ApplicationsPanel, SchemesPanel } from '@/admin/admissions/AdminScholarshipsPage';
import { AdmissionLiveTab } from './AdmissionLiveTab';
import type { AdmissionTabProps } from '@/admin/admissions/components/TabbedPage';

function StatePreviewGuard({ title, children }: { title: string; children: React.ReactNode }) {
  const [searchParams] = useSearchParams();
  const previewState = searchParams.get('state');

  if (previewState === 'loading') {
    return (
      <Card className="academic-card">
        <CardContent className="academic-card-content">
          <p role="status" className="academic-muted py-8 text-sm">Loading {title.toLowerCase()}…</p>
        </CardContent>
      </Card>
    );
  }
  if (previewState === 'error') {
    return (
      <Card className="academic-card">
        <CardContent className="academic-card-content">
          <div role="alert" className="academic-widget-error">
            <AlertTriangle className="size-4" />
            <span>Preview error state for {title}.</span>
          </div>
        </CardContent>
      </Card>
    );
  }
  if (previewState === 'empty') {
    return (
      <Card className="academic-card">
        <CardContent className="academic-card-content">
          <EmptyState icon={LayoutList} title={`No ${title.toLowerCase()} records`} description={`Preview empty state for ${title}.`} className="py-10" />
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}

export function ScholarshipsSchemesTab(_props: AdmissionTabProps) {
  return (
    <StatePreviewGuard title="Scholarship schemes">
      <SchemesPanel />
    </StatePreviewGuard>
  );
}

export function ScholarshipsApplicationsTab(_props: AdmissionTabProps) {
  return (
    <StatePreviewGuard title="Scholarship applications">
      <ApplicationsPanel />
    </StatePreviewGuard>
  );
}

export function ScholarshipsAwardsTab({ cycleId }: AdmissionTabProps) {
  return (
    <AdmissionLiveTab
      cycleId={cycleId}
      config={{
        title: 'Scholarship Awards',
        columns: ['Award', 'Applicant', 'Scheme', 'Benefit', 'Status'],
      }}
    />
  );
}
