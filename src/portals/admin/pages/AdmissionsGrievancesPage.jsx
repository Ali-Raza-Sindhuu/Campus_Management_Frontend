import { useState } from 'react';
import { toast } from 'sonner';
import { MessageSquareText } from 'lucide-react';
import { useAdmissionsOperations, useGrievances } from '@/features/admissions/queries';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { Textarea } from '@/shared/ui/Field';
import { formatDate } from '@/shared/lib/format';

/** A-312 Applicant grievance review with versioned response and resolution. */
export default function AdmissionsGrievancesPage() {
  useDocumentTitle('Admission grievances');
  const [status, setStatus] = useState('open');
  const query = useGrievances(status ? { status } : {});
  const ops = useAdmissionsOperations();
  const [drafts, setDrafts] = useState({});
  const update = (id, key, value) => setDrafts((current) => ({ ...current, [id]: { ...current[id], [key]: value } }));
  const save = async (row, resolve) => {
    const draft = drafts[row.id] ?? {};
    try {
      await ops.respondGrievance.mutateAsync({
        id: row.id,
        body: {
          response: draft.response ?? row.response ?? '',
          internalNote: draft.internalNote ?? '',
          resolve,
          version: row.version,
        },
      });
      toast.success(resolve ? 'Grievance resolved' : 'Response saved');
    } catch (e) {
      toast.error(e.message);
    }
  };
  const rows = query.data ?? [];
  return (
    <div>
      <PageHeader
        title="Applicant grievances"
        description="Review applicant concerns, record internal notes, respond, and resolve with an auditable status."
      />
      <div className="mt-5 flex items-center gap-3">
        <label htmlFor="grievance-status" className="text-sm font-semibold">
          Status
        </label>
        <Select id="grievance-status" className="w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option>
          <option value="in_review">In review</option>
          <option value="resolved">Resolved</option>
          <option value="">All statuses</option>
        </Select>
      </div>
      <div className="mt-4 space-y-4">
        {rows.map((row) => (
          <article key={row.id} className="rounded-xl border border-ink-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {row.applicantName} · {row.applicationNo}
                </p>
                <p className="mt-1 text-sm text-ink-500">
                  {row.category} · submitted {formatDate(row.createdAt)}
                </p>
              </div>
              <StatusBadge status={row.status} />
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm">{row.description}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold">
                Applicant response
                <Textarea
                  className="mt-1"
                  rows={3}
                  value={drafts[row.id]?.response ?? row.response ?? ''}
                  onChange={(e) => update(row.id, 'response', e.target.value)}
                  placeholder="Write a clear response visible to the applicant"
                />
              </label>
              <label className="text-sm font-semibold">
                Internal note
                <Textarea
                  className="mt-1"
                  rows={3}
                  value={drafts[row.id]?.internalNote ?? row.internalNote ?? ''}
                  onChange={(e) => update(row.id, 'internalNote', e.target.value)}
                  placeholder="Admissions staff only"
                />
              </label>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => save(row, false)} loading={ops.respondGrievance.isPending}>
                Save response
              </Button>
              {row.status !== 'resolved' && (
                <Button size="sm" onClick={() => save(row, true)} loading={ops.respondGrievance.isPending}>
                  <MessageSquareText className="size-4" />
                  Resolve grievance
                </Button>
              )}
            </div>
          </article>
        ))}
        {query.isLoading && <p className="p-8 text-center">Loading grievances…</p>}
        {!query.isLoading && !rows.length && (
          <EmptyState title="No grievances" description="Applicant submissions will appear here for review." />
        )}
      </div>
    </div>
  );
}
