import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Users } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminBatch, useBatchMutations } from '@/features/academic/queries';
import { useStudents } from '@/features/students/queries';
import { Button, PageHeader, StatusBadge, Tabs, EmptyState } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { DataTable } from '@/shared/ui/DataTable';
import { Field, Input, Select } from '@/shared/ui/Field';

function SectionForm({ onSave }) {
  return (
    <form
      id="batch-section-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        const body = { code: data.code, capacity: Number(data.capacity), shift: data.shift || null };
        try {
          await onSave(body);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Section code" required>
        {(props) => <Input {...props} name="code" required placeholder="A" />}
      </Field>
      <Field label="Capacity" required>
        {(props) => <Input {...props} name="capacity" type="number" min="1" required defaultValue="40" />}
      </Field>
      <Field label="Shift">
        {(props) => (
          <Select {...props} name="shift" defaultValue="">
            <option value="">Not set</option>
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
            <option value="weekend">Weekend</option>
          </Select>
        )}
      </Field>
    </form>
  );
}
export default function BatchDetailPage() {
  useDocumentTitle('Batch detail — Admin');
  const { id } = useParams();
  const { data: batch, isLoading, error } = useAdminBatch(id);
  const mutations = useBatchMutations();
  const studentQuery = useStudents({ page: 1, pageSize: 100, 'filter[batchId]': id });
  const [open, setOpen] = useState(false);
  const save = async (body) => {
    await mutations.addSection.mutateAsync({ id, body });
    toast.success('Batch section created');
    setOpen(false);
  };
  if (isLoading) return <p className="p-8 text-sm text-ink-500">Loading batch…</p>;
  if (error || !batch)
    return (
      <p role="alert" className="rounded-lg bg-danger-50 p-5 text-danger-700">
        {error?.message ?? 'Batch not found'}
      </p>
    );
  const sections = (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setOpen(true)}>
          <Plus className="size-4" />
          Add section
        </Button>
      </div>
      <DataTable
        caption="Batch sections"
        columns={[
          { key: 'code', header: 'Section', className: 'font-mono font-semibold' },
          { key: 'capacity', header: 'Capacity', align: 'right' },
          { key: 'shift', header: 'Shift', cell: (row) => row.shift ?? '—' },
          { key: 'students', header: 'Students', align: 'right', cell: () => '—' },
          { key: 'advisor', header: 'Advisor', cell: (row) => row.advisorEmployeeId ?? 'Unassigned' },
        ]}
        rows={batch.sections}
        empty={
          <EmptyState
            icon={Users}
            title="No sections yet"
            description="Add a section for this intake batch."
            action={
              <Button onClick={() => setOpen(true)}>
                <Plus className="size-4" />
                Add section
              </Button>
            }
          />
        }
      />
    </div>
  );
  const plan = (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {batch.semesterPlan.length ? (
        batch.semesterPlan.map((item) => (
          <article key={item.semesterNumber} className="rounded-lg border border-ink-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-ink-500">Semester {item.semesterNumber}</p>
            <p className="mt-2 text-xl font-semibold">{item.creditHours} credits</p>
            <p className="text-sm text-ink-500">{item.courseCount} courses</p>
          </article>
        ))
      ) : (
        <p className="text-sm text-ink-500">No curriculum plan is attached yet.</p>
      )}
    </div>
  );
  const students = (
    <DataTable
      caption="Students in this academic batch"
      loading={studentQuery.isLoading}
      error={studentQuery.error}
      onRetry={studentQuery.refetch}
      columns={[
        { key: 'registrationNo', header: 'Registration no.', className: 'font-mono font-semibold' },
        { key: 'fullName', header: 'Student' },
        { key: 'programCode', header: 'Programme' },
        { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
        { key: 'cgpa', header: 'CGPA', align: 'right' },
      ]}
      rows={studentQuery.data?.items ?? []}
      empty={
        <EmptyState
          icon={Users}
          title="No enrolled students yet"
          description="Students appear here when Admissions confirms enrollment into this intake batch."
        />
      }
    />
  );
  return (
    <div>
      <PageHeader
        breadcrumbs={[
          { label: 'Academic', to: '/admin/academic' },
          { label: 'Batches', to: '/admin/academic/batches' },
          { label: batch.code },
        ]}
        title={batch.name}
        description={`${batch.programCode} · ${batch.curriculumCode} · Intake ${batch.intakeTermCode}`}
        badge={<StatusBadge status={batch.status} />}
        actions={
          <Link to="/admin/academic/batches">
            <Button variant="secondary">
              <ArrowLeft className="size-4" />
              All batches
            </Button>
          </Link>
        }
      />
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          ['Programme', batch.programName],
          ['Curriculum', batch.curriculumName],
          ['Intake term', batch.intakeTermName],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-ink-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-ink-500">{label}</p>
            <p className="mt-1 font-medium">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Tabs
          label="Batch details"
          tabs={[
            { value: 'sections', label: 'Sections', count: batch.sections.length, content: sections },
            { value: 'students', label: 'Students', content: students },
            { value: 'plan', label: 'Semester plan', content: plan },
          ]}
        />
      </div>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Add batch section"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="batch-section-form" loading={mutations.addSection.isPending}>
              Add section
            </Button>
          </div>
        )}
      >
        {open && <SectionForm onSave={save} />}
      </Drawer>
    </div>
  );
}
