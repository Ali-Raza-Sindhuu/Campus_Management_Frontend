import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getResultApprovalQueue, transitionAcademicResult } from '../api/assessmentAdminApi';

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function ResultApprovalPage() {
  const queryClient = useQueryClient();
  const queueQuery = useQuery({
    queryKey: ['academic-result-approval-queue'],
    queryFn: getResultApprovalQueue,
    retry: false,
  });
  const transitionMutation = useMutation({
    mutationFn: ({ resultId, status }: { resultId: number; status: 'APPROVED' | 'PUBLISHED' }) =>
      transitionAcademicResult(resultId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['academic-result-approval-queue'] }),
  });

  return (
    <div className="academic-page-body academic-stack">
      {queueQuery.isError && <div role="alert" className="academic-error-banner">
        {getApiErrorMessage(queueQuery.error, 'Unable to load submitted results.')}
        <Button size="xs" variant="outline" onClick={() => void queueQuery.refetch()}>Retry</Button>
      </div>}
      {transitionMutation.isError && <p role="alert" className="academic-inline-error">
        {getApiErrorMessage(transitionMutation.error, 'Unable to update this result.')}
      </p>}
      {transitionMutation.isSuccess && <p role="status" className="academic-success-banner">Result status updated.</p>}
      {queueQuery.isPending && <p role="status" className="academic-muted">Loading submitted results…</p>}
      <div className="academic-table-scroll">
        <table className="academic-table">
          <thead><tr>
            <th>Section</th><th>Student</th><th>Term</th><th>Total</th><th>Grade</th><th>Submitted</th><th>Status</th><th>Actions</th>
          </tr></thead>
          <tbody>
            {(queueQuery.data ?? []).map((result) => <tr key={result.resultId}>
              <td>{result.sectionName}{result.courseCode ? ` · ${result.courseCode}` : ''}</td>
              <td>{result.studentName}</td>
              <td>{result.termName || '—'}</td>
              <td>{result.totalMarks ?? '—'}</td>
              <td>{result.letterGrade ?? '—'}</td>
              <td>{formatDate(result.submittedAt)}</td>
              <td>{result.status}</td>
              <td>
                {result.status === 'SUBMITTED'
                  ? <Button size="xs" disabled={transitionMutation.isPending} onClick={() => transitionMutation.mutate({ resultId: result.resultId, status: 'APPROVED' })}>Approve</Button>
                  : <Button size="xs" disabled={transitionMutation.isPending} onClick={() => transitionMutation.mutate({ resultId: result.resultId, status: 'PUBLISHED' })}>Publish</Button>}
              </td>
            </tr>)}
            {!queueQuery.isPending && queueQuery.data?.length === 0 && <tr><td className="academic-empty-cell" colSpan={8}>No submitted or approved results are waiting for action.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
