import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { listPublishingQueue, transitionPublishingQueueItem } from '../api/publishingQueueApi';

export function PublishingQueuePage() {
  const queryClient = useQueryClient();
  const queueQuery = useQuery({
    queryKey: ['academic-program-offerings-publishing-queue'],
    queryFn: listPublishingQueue,
    retry: false,
  });
  const transitionMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'MARKETING_REVIEW' | 'PUBLISHED' }) =>
      transitionPublishingQueueItem(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['academic-program-offerings-publishing-queue'] }),
  });

  return (
    <div className="space-y-5">
      {queueQuery.isError && <div role="alert" className="academic-error-banner">
        {getApiErrorMessage(queueQuery.error, 'Unable to load program offerings for review.')}
        <Button size="xs" variant="outline" onClick={() => void queueQuery.refetch()}>Retry</Button>
      </div>}
      {transitionMutation.isError && <p role="alert" className="academic-inline-error">
        {getApiErrorMessage(transitionMutation.error, 'Unable to advance this program offering.')}
      </p>}
      {transitionMutation.isSuccess && <p role="status" className="academic-success-banner">Program offering advanced.</p>}
      {queueQuery.isPending && <p role="status" className="academic-muted">Loading publishing queue…</p>}
      <div className="academic-table-scroll">
        <table className="academic-table">
          <thead><tr>
            <th>Offering</th><th>Program ID</th><th>Intake term ID</th><th>Seats</th><th>Application period</th><th>Status</th><th>Action</th>
          </tr></thead>
          <tbody>
            {(queueQuery.data ?? []).map((item) => <tr key={item.id}>
              <td>Offering #{item.id}</td>
              <td>{item.programId}</td>
              <td>{item.intakeSemesterId}</td>
              <td>{item.seats}</td>
              <td>{item.applicationOpenDate || '—'} – {item.applicationCloseDate || '—'}</td>
              <td>{item.status.replaceAll('_', ' ')}</td>
              <td>
                <Button
                  size="xs"
                  disabled={transitionMutation.isPending}
                  onClick={() => transitionMutation.mutate({
                    id: item.id,
                    status: item.status === 'ACADEMIC_REVIEW' ? 'MARKETING_REVIEW' : 'PUBLISHED',
                  })}
                >
                  {item.status === 'ACADEMIC_REVIEW' ? 'Send to marketing' : 'Publish'}
                </Button>
              </td>
            </tr>)}
            {!queueQuery.isPending && queueQuery.data?.length === 0 && <tr><td className="academic-empty-cell" colSpan={7}>No program offerings are awaiting review.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
