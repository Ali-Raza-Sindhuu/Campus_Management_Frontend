import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BookMarked, CheckCheck, Flag, Pencil, Plus, XCircle } from 'lucide-react';
import { moveProject, saveProject } from '@/features/students/api';
import { useProjectSupervisors, useProjects, useStudentMutation } from '@/features/students/queries';
import { ActionDialog, StudentCell, StudentPicker } from '@/features/students/components/StudentUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, EmptyState, Field, Input, PageHeader, SearchInput, Select, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { humanize } from '@/shared/lib/format';

const STATUSES = ['proposed', 'active', 'completed', 'cancelled'];
const DONE = { approve: 'Project approved', complete: 'Project completed', cancel: 'Project cancelled' };

/** A-413 Final projects — docs/13 §8.0 ST20: one running project for each student, with its supervisors. */
export default function StudentProjectsPage() {
  useDocumentTitle('Final projects');
  const { data: me } = useMe();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const status = params.get('status') ?? '';
  const projects = useProjects({ status: status || undefined, search: useDebouncedValue(search, 250) || undefined });
  const move = useStudentMutation(moveProject);
  const [editing, setEditing] = useState(null);
  const canUpdate = hasPermission(me, 'students.projects.update');
  const act = (row, action) => move.mutate({ id: row.id, action }, { onSuccess: () => toast.success(DONE[action]), onError: (error) => toast.error(error.message) });
  return (
    <div>
      <PageHeader title="Final projects" actions={hasPermission(me, 'students.projects.create') && <Button onClick={() => setEditing({})}><Plus className="size-4" />New project</Button>} />
      <TableCard>
        <TableToolbar>
          <SearchInput value={search} onChange={setSearch} placeholder="Student, title or supervisor" className="w-full sm:w-72" />
          <FilterSelect label="Status" value={status} onChange={(value) => setParams(value ? { status: value } : {}, { replace: true })} options={STATUSES.map((value) => ({ value, label: humanize(value) }))} />
        </TableToolbar>
        <DataTable caption="Final projects" rows={projects.data ?? []} loading={projects.isLoading} error={projects.error} onRetry={projects.refetch} paginate defaultPageSize={15}
          columns={[
            { key: 'title', header: 'Project', cell: (row) => <span className="line-clamp-2 max-w-96 font-medium text-ink-900">{row.title}</span> },
            { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode ?? row.programCode} /> },
            { key: 'supervisorName', header: 'Supervisor', cell: (row) => <span>{row.supervisorName}{row.coSupervisorName && <span className="block text-[12px] text-ink-500">with {row.coSupervisorName}</span>}</span> },
            { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
          ]}
          rowActions={(row) => canUpdate && ['proposed', 'active'].includes(row.status) && [
            row.status === 'proposed' ? { label: 'Approve', icon: CheckCheck, onSelect: () => act(row, 'approve') } : { label: 'Mark completed', icon: Flag, onSelect: () => act(row, 'complete') },
            { label: 'Edit', icon: Pencil, onSelect: () => setEditing(row) },
            { label: 'Cancel project', icon: XCircle, onSelect: () => act(row, 'cancel') },
          ]}
          empty={<EmptyState icon={BookMarked} title={search || status ? 'No project matches' : 'No projects yet'} />} />
      </TableCard>
      <ProjectDialog value={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function ProjectDialog({ value, onClose }) {
  const supervisors = useProjectSupervisors(Boolean(value));
  const save = useStudentMutation(saveProject);
  const [form, setForm] = useState({ student: null, title: '', supervisorId: '', coSupervisorId: '' });
  const [errors, setErrors] = useState({});
  useEffect(() => { if (value) { setErrors({}); setForm({ student: null, title: value.title ?? '', supervisorId: value.supervisorId ? String(value.supervisorId) : '', coSupervisorId: value.coSupervisorId ? String(value.coSupervisorId) : '' }); } }, [value]);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const people = supervisors.data ?? [];
  const submit = () => save.mutate({ id: value.id, studentId: form.student ? Number(form.student.id) : undefined, title: form.title.trim(), supervisorId: Number(form.supervisorId), coSupervisorId: form.coSupervisorId ? Number(form.coSupervisorId) : null }, {
    onSuccess: () => { toast.success('Project saved'); onClose(); },
    onError: (error) => { setErrors(Object.fromEntries((error.errors ?? []).map((item) => [item.path, item.message]))); if (!error.errors?.length || error.errors[0].path === 'studentId') toast.error(error.errors?.[0]?.message ?? error.message); },
  });
  return (
    <ActionDialog open={Boolean(value)} onOpenChange={(open) => !open && onClose()} title={value?.id ? 'Edit project' : 'New project'} description={value?.id ? `${value.fullName}, ${value.registrationNo}` : undefined}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={save.isPending} disabled={(!value?.id && !form.student) || form.title.trim().length < 5 || !form.supervisorId} onClick={submit}>Save</Button></>}>
      <div className="space-y-4">
        {!value?.id && <StudentPicker value={form.student} onChange={(student) => setForm({ ...form, student })} />}
        <Field label="Title" required error={errors.title}>{(field) => <Input id={field.id} value={form.title} onChange={set('title')} maxLength={240} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supervisor" required error={errors.supervisorId}>{(field) => <Select id={field.id} value={form.supervisorId} onChange={set('supervisorId')}><option value="">Choose</option>{people.map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.departmentCode}{row.running ? ` · ${row.running} running` : ''}</option>)}</Select>}</Field>
          <Field label="Second supervisor" error={errors.coSupervisorId}>{(field) => <Select id={field.id} value={form.coSupervisorId} onChange={set('coSupervisorId')}><option value="">None</option>{people.filter((row) => String(row.id) !== form.supervisorId).map((row) => <option key={row.id} value={String(row.id)}>{row.fullName} · {row.departmentCode}</option>)}</Select>}</Field>
        </div>
      </div>
    </ActionDialog>
  );
}
