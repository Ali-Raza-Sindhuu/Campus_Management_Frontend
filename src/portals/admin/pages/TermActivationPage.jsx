import { plural } from '@/shared/lib/format';
import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarCheck2, UserX } from 'lucide-react';
import { activateTerm } from '@/features/students/api';
import { useActivationPreview, useStudentLookups, useStudentMutation } from '@/features/students/queries';
import { Section, StudentCell } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, FilterSelect, PageHeader } from '@/shared/ui';
import { DataTable } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A-412 Term activation — docs/13 §8.0 ST6: preview eligible / skipped with reasons → activate. Registration requires it. */
export default function TermActivationPage() {
  useDocumentTitle('Term activation');
  const { data: me } = useMe();
  const lookups = useStudentLookups();
  const [filters, setFilters] = useState({ termId: '', programId: '', batchId: '' });
  const params = filters.termId ? Object.fromEntries(Object.entries(filters).filter(([, value]) => value).map(([name, value]) => [name, Number(value)])) : null;
  const preview = useActivationPreview(params);
  const activate = useStudentMutation(activateTerm);
  const batches = (lookups.data?.batches ?? []).filter((batch) => !filters.programId || String(batch.programId) === filters.programId);
  const eligible = preview.data?.eligible ?? [];
  const skipped = preview.data?.skipped ?? [];
  const run = () => activate.mutate(params, { onSuccess: (result) => toast.success(`${plural(result.activated, 'student')} activated for ${preview.data.term.code}`), onError: (error) => toast.error(error.message) });

  return (
    <div>
      <PageHeader title="Term activation" description="Activate continuing students for a term before registration opens. Each activation sets the semester number; frozen terms do not count. Students on leave, suspended, with a dismissal recommendation or past the maximum duration are skipped."
        actions={hasPermission(me, 'students.term-activation.create') && <Button loading={activate.isPending} disabled={!eligible.length} onClick={run}><CalendarCheck2 className="size-4" />Activate {eligible.length || ''} student{eligible.length === 1 ? '' : 's'}</Button>} />
      <div className="mt-6 flex flex-wrap gap-2">
        <FilterSelect label="Term" value={filters.termId} onChange={(termId) => setFilters({ ...filters, termId })} options={(lookups.data?.terms ?? []).map((term) => ({ value: String(term.id), label: `${term.code} · ${term.name}` }))} allLabel="Choose…" />
        <FilterSelect label="Programme" value={filters.programId} onChange={(programId) => setFilters({ ...filters, programId, batchId: '' })} options={(lookups.data?.programs ?? []).map((program) => ({ value: String(program.id), label: program.code }))} allLabel="All" />
        <FilterSelect label="Batch" value={filters.batchId} onChange={(batchId) => setFilters({ ...filters, batchId })} options={batches.map((batch) => ({ value: String(batch.id), label: batch.code }))} allLabel="All" />
      </div>
      {!filters.termId ? <EmptyState className="mt-8" icon={CalendarCheck2} title="Choose a term" description="Then narrow by programme or batch to preview who will be activated." /> : (
        <div className="mt-6 grid gap-5 xl:grid-cols-2">
          <Section title={`Will be activated (${eligible.length})`} description="Semester number shown is the one they will be in" bodyClassName="p-0">
            <DataTable caption="Eligible" rows={eligible.map((row) => ({ ...row, id: row.studentId }))} loading={preview.isLoading} paginate columns={[
              { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
              { key: 'programCode', header: 'Programme' },
              { key: 'semesterNo', header: 'Semester', align: 'right', cell: (row) => <span className="font-semibold tabular-nums">{row.semesterNo}</span> },
            ]} empty={<EmptyState icon={CalendarCheck2} title="Nobody to activate" description="Everyone matching is already activated or skipped." />} />
          </Section>
          <Section title={`Skipped (${skipped.length})`} description="Fix the reason, then preview again" bodyClassName="p-0">
            <DataTable caption="Skipped" rows={skipped.map((row) => ({ ...row, id: row.studentId }))} loading={preview.isLoading} paginate columns={[
              { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
              { key: 'skip', header: 'Reason', cell: (row) => <span className="text-[12.5px] text-ink-600">{row.skip}</span> },
            ]} empty={<EmptyState icon={UserX} title="No one skipped" />} />
          </Section>
        </div>
      )}
    </div>
  );
}
