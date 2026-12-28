import { plural } from '@/shared/lib/format';
import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2, Users } from 'lucide-react';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminBatch, useBatchMutations } from '@/features/academic/queries';
import { useStudents } from '@/features/students/queries';
import { Button, PageHeader, StatusBadge, Tabs, EmptyState } from '@/shared/ui';
import { Drawer } from '@/shared/ui/Drawer';
import { DataTable } from '@/shared/ui/DataTable';
import { Field, Input, Select } from '@/shared/ui/Field';

function SectionForm({ section, onSave }) {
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
          toast.error(error.errors?.[0]?.message ?? error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Section code" required>
        {(props) => <Input {...props} name="code" required placeholder="A" defaultValue={section?.code ?? ''} />}
      </Field>
      <Field label="Capacity" required>
        {(props) => <Input {...props} name="capacity" type="number" min={section?.studentCount || 1} required defaultValue={section?.capacity ?? 40} />}
      </Field>
      <Field label="Shift">
        {(props) => (
          <Select {...props} name="shift" defaultValue={section?.shift ?? ''}>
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
  
  const { id } = useParams();
  const { data: batch, isLoading, error } = useAdminBatch(id);
  useDocumentTitle(batch ? `${batch.code} — Batches` : 'Batch detail — Admin');
  const mutations = useBatchMutations();
  const studentQuery = useStudents({ page: 1, pageSize: 100, batchId: id });
  const [open, setOpen] = useState(false); // false | true (new) | section (edit)
  const [deleting, setDeleting] = useState(null);
  const editingSection = open && open !== true ? open : null;
  const save = async (body) => {
    if (editingSection) await mutations.updateSection.mutateAsync({ id, sectionId: editingSection.id, body });
    else await mutations.addSection.mutateAsync({ id, body });
    toast.success(editingSection ? `Section ${body.code.toUpperCase()} saved` : 'Batch section created');
    setOpen(false);
  };
  const removeSection = async () => {
    try { await mutations.removeSection.mutateAsync({ id, sectionId: deleting.id }); toast.success(`Section ${deleting.code} deleted`); } catch (err) { toast.error(err.message); }
    setDeleting(null);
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
        <Button can="academic.batches.update" onClick={() => setOpen(true)}>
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
          { key: 'students', header: 'Students', align: 'right', cell: (row) => `${row.studentCount} / ${row.capacity}` },
          { key: 'advisor', header: 'Advisor', cell: (row) => row.advisorEmployeeId ?? <span className="text-ink-400">Arrives with HR</span> },
          { key: 'actions', header: '', cell: (row) => (
            <div className="flex justify-end gap-1">
              <Button can="academic.batches.update" size="sm" variant="secondary" onClick={() => setOpen(row)}>Edit</Button>
              <Button can="academic.batches.update" size="sm" variant="ghost" aria-label={`Delete section ${row.code}`} disabled={row.studentCount > 0} title={row.studentCount ? 'Has students' : undefined} onClick={() => setDeleting(row)}><Trash2 className="size-4 text-danger-700" /></Button>
            </div>
          ) },
        ]}
        rows={batch.sections}
        empty={
          <EmptyState
            icon={Users}
            title="No sections yet"
            description="Add a section for this intake batch."
            action={
              <Button can="academic.batches.update" onClick={() => setOpen(true)}>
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
          <article key={item.semesterNumber} className={`rounded-xl border bg-white p-4 ${item.semesterNumber === batch.currentSemester ? 'border-brand-600 ring-1 ring-brand-600' : 'border-ink-200'}`}>
            <p className="text-xs font-semibold text-ink-500">Semester {item.semesterNumber}{item.semesterNumber === batch.currentSemester ? ' · now' : item.semesterNumber < batch.currentSemester ? ' · done' : ''}</p>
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
          description="Students appear here once they are enrolled."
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
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ['Programme', batch.programName, null],
          ['Scheme of studies', `${batch.curriculumCode} · ${batch.totalCreditHours} cr`, `/admin/academic/curricula/${batch.curriculumId}`],
          ['Intake term', batch.intakeTermName, `/admin/academic/terms/${batch.intakeTermId}`],
          ['Semester', batch.currentSemester ? `${batch.currentSemester} of ${batch.totalSemesters}` : `Not started · ${batch.totalSemesters} semesters`, null],
          ['Expected to finish', batch.expectedGraduationLabel ?? '—', null],
        ].map(([label, value, to]) => (
          <div key={label} className="rounded-xl border border-ink-200 bg-white p-4">
            <dt className="text-xs font-medium text-ink-500">{label}</dt>
            <dd className="mt-1 font-medium text-ink-900">{to ? <Link to={to} className="hover:text-brand-700 hover:underline">{value}</Link> : value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-ink-500">{batch.studentCount} student{batch.studentCount === 1 ? '' : 's'} · {batch.sectionCapacity} seats in {batch.sections.length} section{batch.sections.length === 1 ? '' : 's'}{batch.studentCount ? ' · scheme and intake term are fixed now that students have joined' : ''}</p>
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
        title={editingSection ? `Edit section ${editingSection.code}` : 'Add batch section'}
        description={editingSection ? `${plural(editingSection.studentCount, 'student')} assigned — capacity cannot go below that.` : 'Sections split the intake for teaching, e.g. A and B, or morning and evening.'}
        formTitle="Section"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="batch-section-form" loading={mutations.addSection.isPending || mutations.updateSection.isPending}>
              {editingSection ? 'Save section' : 'Add section'}
            </Button>
          </div>
        )}
      >
        {open && <SectionForm key={editingSection?.id ?? 'new'} section={editingSection} onSave={save} />}
      </Drawer>
      <ConfirmDialog open={Boolean(deleting)} onOpenChange={(value) => !value && setDeleting(null)} title={`Delete section ${deleting?.code}?`}
        description="Only an empty section that no class section uses can be deleted." confirmLabel="Delete section" onConfirm={removeSection} />
    </div>
  );
}
