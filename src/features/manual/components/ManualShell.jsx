import { FileDown, Printer } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { QueryState, Skeleton } from '@/shared/ui/States';
import { useManual } from '../api';
import { useManualUrl } from '../useManualUrl';
import { ShowMe } from './ShowMe';
import '@/styles/manual.css';

/** What the four manual pages share: title, print buttons, "Show me" (`?form=`) and the printed footer. */
export function ManualShell({ slug, title, tools, children }) {
  const query = useManual(slug);
  const { params, go } = useManualUrl();
  return (
    <div className="user-manual">
      <PageHeader
        title={title}
        className="mb-4"
        actions={(
          <div className="manual-screen-only flex items-center gap-2">
            {query.data && tools?.(query.data)}
            <Button variant="secondary" size="icon-md" aria-label="Print" title="Print" disabled={!query.data} onClick={() => window.print()}><Printer aria-hidden="true" /></Button>
            <Button variant="secondary" size="icon-md" aria-label="PDF" title="PDF: choose Save as PDF in the print window" disabled={!query.data} onClick={() => window.print()}><FileDown aria-hidden="true" /></Button>
          </div>
        )}
      />
      <QueryState query={query} loading={<Skeleton className="manual-stage" />}>
        {(data) => (
          <>
            {children(data)}
            <p className="manual-print-only manual-footer">Northbridge University, user manual, {title}, {data.revision}</p>
          </>
        )}
      </QueryState>
      <ShowMe id={params.get('form')} onClose={() => go({ form: null })} />
    </div>
  );
}
