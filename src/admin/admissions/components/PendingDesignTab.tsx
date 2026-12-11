import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, LayoutList } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { EmptyState } from '@/components/ui/empty-state';

export function PendingDesignTab({
  title,
  description = 'This workflow tab is registered in the Admission module structure and will be enabled in a follow-up slice.',
}: {
  title: string;
  description?: string;
}) {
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
            <span>Unable to load {title.toLowerCase()} right now.</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="academic-card">
      <CardContent className="academic-card-content">
        <EmptyState
          icon={LayoutList}
          title={previewState === 'empty' ? `No ${title.toLowerCase()} records` : 'Design pending'}
          description={description}
          className="py-12"
        />
      </CardContent>
    </Card>
  );
}
