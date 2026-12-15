import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { GraduationCap, Pencil, Plus, Power, PowerOff, Trash2, Eye, PauseCircle, XCircle } from 'lucide-react';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAdminPrograms, useProgramMutations, useAdminProgram, useLookupFaculties, useLookupDepartments, useLookupDegreeLevels, useAdminDegreeLevels } from '@/features/academic/queries';
import { Badge, PageHeader, Button, StatusBadge, EmptyState } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Textarea, Select, Checkbox } from '@/shared/ui/Field';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'discontinued', label: 'Discontinued' },
];
const MODE_OPTIONS = [{ value: 'morning', label: 'Morning' }, { value: 'evening', label: 'Evening' }, { value: 'weekend', label: 'Weekend' }];

const programSchema = z.object({
  code: z.string().min(2).max(20).regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
  name: z.string().min(3).max(190),
  shortName: z.string().min(1).max(40),
  departmentId: z.coerce.number({ message: 'Choose a department' }).positive('Choose a department'),
  degreeLevelId: z.coerce.number({ message: 'Choose a degree level' }).positive('Choose a degree level'),
  durationYears: z.coerce.number().min(0.5).max(10),
  totalSemesters: z.coerce.number().int().min(1).max(20),
  totalCreditHours: z.coerce.number().int().min(1).max(999),
  minCgpaGraduation: z.coerce.number().min(0).max(4).optional().default(2.0),
  mode: z.enum(['morning', 'evening', 'weekend']).optional().default('morning'),
  summary: z.string().max(300).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  isPublic: z.boolean().optional().default(true),
  plos: z.array(z.object({ code: z.string().min(1).max(10), statement: z.string().min(1).max(500) })).optional().default([]),
});

const defaults = { code: '', name: '', shortName: '', departmentId: '', degreeLevelId: '', durationYears: 4, totalSemesters: 8, totalCreditHours: 130, minCgpaGraduation: 2.0, mode: 'morning', summary: '', description: '', isPublic: true, plos: [] };

function ProgramForm({ program, onSubmit, loading }) {
  const editing = Boolean(program);
  const { data: departments } = useLookupDepartments();
  const { data: levels } = useLookupDegreeLevels();
  const { register, handleSubmit, control, setError, formState: { errors } } = useForm({
    resolver: zodResolver(programSchema),
    defaultValues: program ? { code: program.code, name: program.name, shortName: program.shortName ?? '', departmentId: program.departmentId, degreeLevelId: program.degreeLevelId, durationYears: program.durationYears, totalSemesters: program.totalSemesters, totalCreditHours: program.totalCreditHours, minCgpaGraduation: program.minCgpaGraduation ?? 2.0, mode: program.mode, summary: program.summary ?? '', description: program.description ?? '', isPublic: program.isPublic ?? true, plos: program.plos ?? [] } : defaults,
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'plos' });

  const submit = handleSubmit(async (values) => {
    try {
      const body = { ...values, code: values.code.toUpperCase(), summary: values.summary || undefined, description: values.description || undefined, plos: values.plos.length ? values.plos : undefined };
      if (editing) body.version = program.version;
      await onSubmit(body);
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast.error(error.message);
    }
  });

  return (
    <form id="program-form" onSubmit={submit} className="space-y-5">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">Basics</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Code" required error={errors.code?.message}>
          {(props) => <Input {...register('code')} disabled={editing} placeholder="e.g. BSCS" {...props} />}
        </Field>
        <Field label="Short name" required error={errors.shortName?.message}>
          {(props) => <Input {...register('shortName')} placeholder="e.g. CS" {...props} />}
        </Field>
      </div>
      <Field label="Name" required error={errors.name?.message}>
        {(props) => <Input {...register('name')} placeholder="e.g. BS Computer Science" {...props} />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Department" required error={errors.departmentId?.message}>
          {(props) => (
            <Select {...register('departmentId')} {...props}>
              <option value="">Select department…</option>
              {departments?.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Degree level" required error={errors.degreeLevelId?.message}>
          {(props) => (
            <Select {...register('degreeLevelId')} {...props}>
              <option value="">Select level…</option>
              {levels?.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </Select>
          )}
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Mode" error={errors.mode?.message}>
          {(props) => (
            <Select {...register('mode')} {...props}>
              {MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          )}
        </Field>
      </div>

      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 pt-3">Structure</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Duration (years)" required error={errors.durationYears?.message}>
          {(props) => <Input type="number" step="0.5" {...register('durationYears')} {...props} />}
        </Field>
        <Field label="Total semesters" required error={errors.totalSemesters?.message}>
          {(props) => <Input type="number" {...register('totalSemesters')} {...props} />}
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Total credit hours" required error={errors.totalCreditHours?.message}>
          {(props) => <Input type="number" {...register('totalCreditHours')} {...props} />}
        </Field>
        <Field label="Min CGPA for graduation" error={errors.minCgpaGraduation?.message}>
          {(props) => <Input type="number" step="0.01" {...register('minCgpaGraduation')} {...props} />}
        </Field>
      </div>

      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 pt-3">Programme Learning Outcomes (PLOs)</p>
      {fields.map((field, index) => (
        <div key={field.id} className="flex gap-3 items-start">
          <div className="w-20 shrink-0">
            <Input {...register(`plos.${index}.code`)} placeholder="PLO1" />
          </div>
          <div className="flex-1">
            <Input {...register(`plos.${index}.statement`)} placeholder="Statement…" />
          </div>
          <button type="button" onClick={() => remove(index)} className="mt-2 text-ink-400 hover:text-danger-700"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={() => append({ code: `PLO${fields.length + 1}`, statement: '' })}><Plus className="size-3.5" />Add PLO</Button>

      <p className="text-xs font-semibold uppercase tracking-wider text-ink-500 pt-3">Website</p>
      <Field label="Summary" helper="Max 300 characters" error={errors.summary?.message}>
        {(props) => <Textarea {...register('summary')} rows={2} maxLength={300} {...props} />}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(props) => <Textarea {...register('description')} rows={4} {...props} />}
      </Field>
      <Checkbox {...register('isPublic')} label="Visible on the public website" />
    </form>
  );
}

export default function ProgrammesPage() {
  useDocumentTitle('Programmes — Admin');
  const navigate = useNavigate();
  const { data: faculties } = useLookupFaculties();
  const { data: departments } = useLookupDepartments();
  const { data: degreeLevels = [] } = useAdminDegreeLevels();

  const facultyOptions = (faculties ?? []).map((f) => ({ value: f.code, label: f.label ?? f.name }));
  const departmentOptions = (departments ?? []).map((d) => ({ value: d.code, label: d.label }));

  const [params, update, activeFilters] = useListParams({ page: 1, pageSize: 10, search: '', sort: 'name', 'filter[status]': '', 'filter[faculty]': '', 'filter[department]': '', 'filter[level]': '' });
  const { data, isLoading, error, refetch } = useAdminPrograms(params);
  const mutations = useProgramMutations();

  const [drawer, setDrawer] = useState({ open: false, id: null });
  const [confirm, setConfirm] = useState({ open: false, program: null });
  const { data: editing } = useAdminProgram(drawer.id);

  const openCreate = () => setDrawer({ open: true, id: null });
  const openEdit = (row) => setDrawer({ open: true, id: row.id });
  const closeDrawer = () => setDrawer({ open: false, id: null });

  const handleSave = async (body) => {
    if (drawer.id) {
      const { data: updated } = await mutations.update.mutateAsync({ id: drawer.id, body });
      toast.success(`Programme ${updated.code} updated`);
    } else {
      const { data: created } = await mutations.create.mutateAsync(body);
      toast.success(`Programme ${created.code} created`);
    }
    closeDrawer();
  };

  const handleStatus = async (row, action) => {
    try {
      const fn = action === 'activate' ? mutations.activate : action === 'suspend' ? mutations.suspend : mutations.discontinue;
      await fn.mutateAsync(row.id);
      toast.success(`${row.code} ${action}d`);
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    try {
      await mutations.remove.mutateAsync(confirm.program.id);
      toast.success(`${confirm.program.code} deleted`);
      setConfirm({ open: false, program: null });
    } catch (err) { toast.error(err.message); setConfirm({ open: false, program: null }); }
  };

  const columns = [
    {
      key: 'code',
      header: 'Code',
      sortKey: 'code',
      priority: 1,
      className: 'whitespace-nowrap',
      cell: (row) => (
        <span className="inline-flex items-center rounded-md bg-ink-100 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-ink-800">
          {row.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Programme',
      sortKey: 'name',
      priority: 2,
      cell: (row) => (
        <div className="min-w-0">
          <Link
            to={`/admin/academic/programs/${row.id}`}
            className="font-medium text-ink-900 hover:text-brand-700 hover:underline"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-500">
            {row.levelName} · {row.mode.charAt(0).toUpperCase() + row.mode.slice(1)}
          </p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortKey: 'department',
      cell: (row) => <span className="text-ink-700">{row.departmentName}</span>,
    },
    {
      key: 'duration',
      header: 'Duration & credits',
      sortKey: 'duration',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (row) => `${row.durationYears} yrs · ${row.totalCreditHours} cr`,
    },
    {
      key: 'admission',
      header: 'Admission',
      className: 'whitespace-nowrap',
      cell: (row) => (
        <Badge intent={row.admissionOpen ? 'success' : 'neutral'} dot>
          {row.admissionOpen ? 'Open' : 'Closed'}
        </Badge>
      ),
    },
    { key: 'status', header: 'Status', priority: 3, cell: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => [
    { label: 'View', icon: Eye, onSelect: () => navigate(`/admin/academic/programs/${row.id}`) },
    { label: 'Edit', icon: Pencil, onSelect: () => openEdit(row) },
    ...(row.status !== 'active' ? [{ label: 'Activate', icon: Power, onSelect: () => handleStatus(row, 'activate') }] : []),
    ...(row.status === 'active' ? [{ label: 'Suspend', icon: PauseCircle, onSelect: () => handleStatus(row, 'suspend') }] : []),
    ...(row.status !== 'discontinued' ? [{ label: 'Discontinue', icon: XCircle, onSelect: () => handleStatus(row, 'discontinue') }] : []),
    { label: 'Delete', icon: Trash2, danger: true, onSelect: () => setConfirm({ open: true, program: row }) },
  ];

  const filterLabel = (key) => {
    if (key === 'search') return `"${params.search}"`;
    const map = { 'filter[status]': 'Status', 'filter[faculty]': 'Faculty', 'filter[department]': 'Dept', 'filter[level]': 'Level' };
    return `${map[key] ?? key}: ${params[key]}`;
  };
  const chips = activeFilters.map((key) => ({ key, label: filterLabel(key), onRemove: () => update({ [key]: '' }) }));

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Programmes' }]}
        title="Programmes"
        description="Degree programmes with level, duration, credit hours, mode and learning outcomes."
        actions={<Button onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add programme</Button>}
      />

      <nav aria-label="Degree level" className="mt-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-ink-200 [scrollbar-width:none]">
        {[{ code: '', label: 'All programmes', count: degreeLevels.reduce((sum, level) => sum + level.programCount, 0) }, ...degreeLevels.filter((level) => level.programCount > 0).map((level) => ({ code: level.code, label: level.code, title: level.name, count: level.programCount }))].map((tab) => {
          const active = (params['filter[level]'] ?? '') === tab.code;
          return (
            <button
              key={tab.code || 'all'}
              type="button"
              title={tab.title}
              aria-current={active ? 'page' : undefined}
              onClick={() => update({ 'filter[level]': tab.code, page: 1 })}
              className={`-mb-px inline-flex h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-[13.5px] font-medium transition ${active ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-600 hover:text-ink-900'}`}
            >
              {tab.label}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${active ? 'bg-brand-50 text-brand-700' : 'bg-ink-100 text-ink-600'}`}>{tab.count}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-4 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
        <TableToolbar chips={chips.filter((chip) => chip.key !== 'filter[level]')} onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[faculty]': '', 'filter[department]': '', 'filter[level]': '' })}>
          <SearchInput value={params.search} onChange={(v) => update({ search: v })} placeholder="Search code, name…" />
          <FilterSelect label="Faculty" value={params['filter[faculty]']} onChange={(v) => update({ 'filter[faculty]': v })} options={facultyOptions} />
          <FilterSelect label="Department" value={params['filter[department]']} onChange={(v) => update({ 'filter[department]': v })} options={departmentOptions} />
          <FilterSelect label="Status" value={params['filter[status]']} onChange={(v) => update({ 'filter[status]': v })} options={STATUS_OPTIONS} />
        </TableToolbar>
        <DataTable
          caption="Programmes" columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch}
          sort={params.sort} onSort={(sort) => update({ sort })} rowActions={rowActions} filtered={activeFilters.length > 0}
          onClearFilters={() => update({ search: '', 'filter[status]': '', 'filter[faculty]': '', 'filter[department]': '', 'filter[level]': '' })}
          empty={<EmptyState icon={GraduationCap} title="No programmes yet" description="Create your first degree programme." action={<Button onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add programme</Button>} />}
        />
        <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
      </div>

      <Drawer open={drawer.open} onOpenChange={(open) => !open && closeDrawer()} title={drawer.id ? `Edit ${editing?.code ?? 'programme'}` : 'Add programme'} dirty={false} width="preview"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="program-form" loading={mutations.create.isPending || mutations.update.isPending}>{drawer.id ? 'Save changes' : 'Create programme'}</Button>
          </div>
        )}>
        {drawer.open && (drawer.id ? editing : true) && <ProgramForm key={drawer.id ?? 'new'} program={drawer.id ? editing : null} onSubmit={handleSave} loading={mutations.create.isPending || mutations.update.isPending} />}
      </Drawer>

      <ConfirmDialog open={confirm.open} onOpenChange={(open) => !open && setConfirm({ open: false, program: null })} title={`Delete ${confirm.program?.code}?`}
        description={`This will permanently remove the programme "${confirm.program?.name}". Curricula and batches must be removed first.`}
        confirmLabel="Delete programme" confirmText={confirm.program?.code} loading={mutations.remove.isPending} onConfirm={handleDelete} />
    </div>
  );
}
