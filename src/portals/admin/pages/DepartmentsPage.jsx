import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { GraduationCap, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAdminDepartments, useDepartmentMutations, useAdminDepartment, useLookupFaculties } from '@/features/academic/queries';
import { lookupRooms } from '@/features/academic/api';
import { PageHeader, Button, StatusBadge, EmptyState } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { AsyncSelect } from '@/shared/ui/AsyncSelect';
import { Field, Input, Textarea, Checkbox, Select } from '@/shared/ui/Field';

const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];

const departmentSchema = z.object({
  code: z.string().min(2).max(20).regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
  name: z.string().min(2).max(200),
  facultyId: z.coerce.number().int().positive('Required'),
  hodName: z.string().max(200).optional().default(''),
  email: z.string().email('Must be a valid email').optional().or(z.literal('')).default(''),
  phone: z.string().max(50).optional().default(''),
  summary: z.string().max(300).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  heroImageUrl: z.string().max(500).optional().default(''),
  officeRoomId: z.number().nullable().optional().default(null),
  isPublic: z.boolean().optional().default(false),
});

function DepartmentForm({ department, onSubmit, loading }) {
  const editing = Boolean(department);
  const { data: faculties = [] } = useLookupFaculties();
  const { register, handleSubmit, setValue, watch, setError, formState: { errors } } = useForm({
    resolver: zodResolver(departmentSchema),
    defaultValues: department ? { code: department.code, name: department.name, facultyId: department.facultyId, hodName: department.hodName ?? '', email: department.email ?? '', phone: department.phone ?? '', summary: department.summary ?? '', description: department.description ?? '', heroImageUrl: department.heroImageUrl ?? '', officeRoomId: department.officeRoomId ?? null, isPublic: department.isPublic ?? false } : { code: '', name: '', facultyId: '', hodName: '', email: '', phone: '', summary: '', description: '', heroImageUrl: '', officeRoomId: null, isPublic: false },
  });
  const officeRoomId = watch('officeRoomId');

  const submit = handleSubmit(async (values) => {
    try {
      const body = { ...values, code: values.code.toUpperCase(), hodName: values.hodName || undefined, email: values.email || undefined, phone: values.phone || undefined, summary: values.summary || undefined, description: values.description || undefined, heroImageUrl: values.heroImageUrl || undefined };
      if (editing) body.version = department.version;
      await onSubmit(body);
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast.error(error.message);
    }
  });

  return (
    <form id="department-form" onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Code" required error={errors.code?.message}>
          {(props) => <Input {...register('code')} disabled={editing} {...props} />}
        </Field>
        <Field label="Name" required error={errors.name?.message}>
          {(props) => <Input {...register('name')} {...props} />}
        </Field>
      </div>
      <Field label="Faculty" required error={errors.facultyId?.message}>
        {(props) => (
          <Select {...register('facultyId')} {...props}>
            <option value="">Select a faculty</option>
            {faculties.map((f) => <option key={f.id} value={f.id} disabled={f.status !== 'active' && f.id !== department?.facultyId}>{f.code} — {f.label}{f.status !== 'active' ? ' (inactive)' : ''}</option>)}
          </Select>
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="HOD name" error={errors.hodName?.message}>
          {(props) => <Input {...register('hodName')} {...props} />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(props) => <Input {...register('email')} type="email" {...props} />}
        </Field>
      </div>
      <Field label="Phone" error={errors.phone?.message}>
        {(props) => <Input {...register('phone')} {...props} />}
      </Field>
      <Field label="Summary" helper="Max 300 characters" error={errors.summary?.message}>
        {(props) => <Textarea {...register('summary')} rows={2} maxLength={300} {...props} />}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(props) => <Textarea {...register('description')} rows={4} {...props} />}
      </Field>
      <Field label="Office room" error={errors.officeRoomId?.message}>
        {(props) => <AsyncSelect {...props} value={officeRoomId} valueLabel={department?.officeRoomLabel} onChange={(id) => setValue('officeRoomId', id, { shouldDirty: true })} load={(search, signal) => lookupRooms(search, signal)} queryKey={['admin', 'lookups', 'rooms']} placeholder="Search for a room…" searchPlaceholder="Type room code or name" />}
      </Field>
      <Field label="Hero image URL" error={errors.heroImageUrl?.message}>
        {(props) => <Input {...register('heroImageUrl')} placeholder="https://…" {...props} />}
      </Field>
      <Checkbox {...register('isPublic')} label="Visible on the public website" />
    </form>
  );
}

export default function DepartmentsPage() {
  useDocumentTitle('Departments — Admin');
  const navigate = useNavigate();
  const [params, update, activeFilters] = useListParams({ page: 1, pageSize: 10, search: '', sort: 'faculty', 'filter[status]': '', 'filter[faculty]': '' });
  const { data, isLoading, error, refetch } = useAdminDepartments(params);
  const mutations = useDepartmentMutations();
  const { data: faculties = [] } = useLookupFaculties();

  const [drawer, setDrawer] = useState({ open: false, id: null });
  const [confirm, setConfirm] = useState({ open: false, dept: null });
  const { data: editing } = useAdminDepartment(drawer.id);

  const openCreate = () => setDrawer({ open: true, id: null });
  const openEdit = (row) => setDrawer({ open: true, id: row.id });
  const closeDrawer = () => setDrawer({ open: false, id: null });

  const handleSave = async (body) => {
    if (drawer.id) {
      const { data: updated } = await mutations.update.mutateAsync({ id: drawer.id, body });
      toast.success(`Department ${updated.code} updated`);
    } else {
      const { data: created } = await mutations.create.mutateAsync(body);
      toast.success(`Department ${created.code} created`);
    }
    closeDrawer();
  };

  const handleToggleStatus = async (row) => {
    try {
      if (row.status === 'active') {
        await mutations.deactivate.mutateAsync(row.id);
        toast.success(`${row.code} deactivated`);
      } else {
        await mutations.activate.mutateAsync(row.id);
        toast.success(`${row.code} activated`);
      }
    } catch (error) { toast.error(error.message); }
  };

  const handleDelete = async () => {
    try {
      await mutations.remove.mutateAsync(confirm.dept.id);
      toast.success(`${confirm.dept.code} deleted`);
      setConfirm({ open: false, dept: null });
    } catch (error) { toast.error(error.message); setConfirm({ open: false, dept: null }); }
  };

  const facultyOptions = faculties.map((f) => ({ value: f.code, label: `${f.code} — ${f.label}` }));

  const columns = [
    { key: 'code', header: 'Code', sortKey: 'code', priority: 1, className: 'font-semibold text-ink-900 whitespace-nowrap', cell: (row) => <Link to={`/admin/academic/departments/${row.code}`} className="hover:text-brand-700 hover:underline">{row.code}</Link> },
    { key: 'name', header: 'Name', sortKey: 'name', priority: 2, className: 'font-medium text-ink-900', cell: (row) => row.name },
    { key: 'faculty', header: 'Faculty', sortKey: 'faculty', priority: 3, cell: (row) => row.facultyCode },
    { key: 'hod', header: 'HOD', cell: (row) => row.hodName || <span className="text-ink-400">—</span> },
    { key: 'programs', header: 'Programmes', align: 'right', cell: (row) => row.programCount },
    { key: 'courses', header: 'Courses', align: 'right', cell: (row) => row.courseCount },
    { key: 'rooms', header: 'Rooms', align: 'right', cell: (row) => row.roomCount },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => [
    { can: 'academic.departments.update', label: 'Edit', icon: Pencil, onSelect: () => openEdit(row) },
    { can: 'academic.departments.update', label: row.status === 'active' ? 'Deactivate' : 'Activate', icon: row.status === 'active' ? PowerOff : Power, onSelect: () => handleToggleStatus(row) },
    { can: 'academic.departments.delete', label: 'Delete', icon: Trash2, danger: true, onSelect: () => setConfirm({ open: true, dept: row }) },
  ];

  const chips = activeFilters.map((key) => ({
    key,
    label: key === 'search' ? `"${params.search}"` : key === 'filter[status]' ? `Status: ${params['filter[status]']}` : `Faculty: ${params['filter[faculty]']}`,
    onRemove: () => update({ [key]: '' }),
  }));

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Departments' }]}
        title="Departments"
        actions={<Button can="academic.departments.create" onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add department</Button>}
      />

      <TableCard>
        <TableToolbar chips={chips} onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[faculty]': '' })}>
          <SearchInput value={params.search} onChange={(value) => update({ search: value })} placeholder="Search code, name or HOD…" />
          <FilterSelect label="Faculty" value={params['filter[faculty]']} onChange={(value) => update({ 'filter[faculty]': value })} options={facultyOptions} />
          <FilterSelect label="Status" value={params['filter[status]']} onChange={(value) => update({ 'filter[status]': value })} options={STATUS_OPTIONS} />
        </TableToolbar>
        <DataTable
          caption="Departments" columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch}
          sort={params.sort} onSort={(sort) => update({ sort })} rowActions={rowActions} filtered={activeFilters.length > 0}
          onClearFilters={() => update({ search: '', 'filter[status]': '', 'filter[faculty]': '' })}
          onRowClick={(row) => navigate(`/admin/academic/departments/${row.code}`)}
          empty={<EmptyState icon={GraduationCap} title="No departments yet" description="Create a faculty first, then add departments." action={<Button can="academic.departments.create" onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add department</Button>} />}
        />
        <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
      </TableCard>

      <Drawer open={drawer.open} onOpenChange={(open) => !open && closeDrawer()} title={drawer.id ? `Edit ${editing?.code ?? 'department'}` : 'Add department'} dirty={false}
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="department-form" loading={mutations.create.isPending || mutations.update.isPending}>{drawer.id ? 'Save changes' : 'Create department'}</Button>
          </div>
        )}>
        {drawer.open && (drawer.id ? editing : true) && <DepartmentForm key={drawer.id ?? 'new'} department={drawer.id ? editing : null} onSubmit={handleSave} loading={mutations.create.isPending || mutations.update.isPending} />}
      </Drawer>

      <ConfirmDialog open={confirm.open} onOpenChange={(open) => !open && setConfirm({ open: false, dept: null })} title={`Delete ${confirm.dept?.code}?`}
        description={`This will permanently remove the department "${confirm.dept?.name}". Programmes, courses and owned rooms must be moved first.`}
        confirmLabel="Delete department" confirmText={confirm.dept?.code} loading={mutations.remove.isPending} onConfirm={handleDelete} />
    </div>
  );
}
