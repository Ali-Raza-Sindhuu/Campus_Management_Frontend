import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { toast } from 'sonner';
import { Building2, Eye, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAdminFaculties, useFacultyMutations, useAdminFaculty, useLookupRooms } from '@/features/academic/queries';
import { lookupRooms, uploadFacultyHeroImage } from '@/features/academic/api';
import { PageHeader, Button, StatusBadge, EmptyState } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { AsyncSelect } from '@/shared/ui/AsyncSelect';
import { Field, Input, Textarea, Checkbox, Select } from '@/shared/ui/Field';
import { ImageUploader } from '@/shared/ui/ImageUploader';

const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];

const facultySchema = z.object({
  code: z.string().min(2).max(20).regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
  name: z.string().min(2).max(200),
  deanName: z.string().max(200).optional().default(''),
  deanTitle: z.string().max(200).optional().default(''),
  summary: z.string().max(300).optional().default(''),
  description: z.string().max(5000).optional().default(''),
  heroImageUrl: z.string().max(500).optional().default(''),
  officeRoomId: z.number().nullable().optional().default(null),
  isPublic: z.boolean().optional().default(false),
});

function FacultyForm({ faculty, onSubmit, loading }) {
  const editing = Boolean(faculty);
  const [heroImageFiles, setHeroImageFiles] = useState([]);
  const { register, handleSubmit, setValue, watch, setError, formState: { errors } } = useForm({
    resolver: zodResolver(facultySchema),
    defaultValues: faculty ? { code: faculty.code, name: faculty.name, deanName: faculty.deanName ?? '', deanTitle: faculty.deanTitle ?? '', summary: faculty.summary ?? '', description: faculty.description ?? '', heroImageUrl: faculty.heroImageUrl ?? '', officeRoomId: faculty.officeRoomId ?? null, isPublic: faculty.isPublic ?? false } : { code: '', name: '', deanName: '', deanTitle: '', summary: '', description: '', heroImageUrl: '', officeRoomId: null, isPublic: false },
  });
  const officeRoomId = watch('officeRoomId');
  const heroImageUrl = watch('heroImageUrl');

  const submit = handleSubmit(async (values) => {
    try {
      const body = { ...values, code: values.code.toUpperCase(), deanName: values.deanName || undefined, deanTitle: values.deanTitle || undefined, summary: values.summary || undefined, description: values.description || undefined, heroImageUrl: values.heroImageUrl || (editing ? null : undefined) };
      if (heroImageFiles[0]) {
        const uploaded = await uploadFacultyHeroImage(heroImageFiles[0], faculty?.id);
        body.heroImageUrl = uploaded.heroImageUrl;
        setValue('heroImageUrl', uploaded.heroImageUrl, { shouldDirty: true });
        setHeroImageFiles([]);
      }
      if (editing) body.version = faculty.version;
      await onSubmit(body);
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast.error(error.message);
    }
  });

  return (
    <form id="faculty-form" onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Code" required error={errors.code?.message}>
          {(props) => <Input {...register('code')} disabled={editing} {...props} />}
        </Field>
        <Field label="Name" required error={errors.name?.message}>
          {(props) => <Input {...register('name')} {...props} />}
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Dean name" error={errors.deanName?.message}>
          {(props) => <Input {...register('deanName')} {...props} />}
        </Field>
        <Field label="Dean title" error={errors.deanTitle?.message}>
          {(props) => <Input {...register('deanTitle')} placeholder="e.g. Professor" {...props} />}
        </Field>
      </div>
      <Field label="Summary" helper="Max 300 characters" error={errors.summary?.message}>
        {(props) => <Textarea {...register('summary')} rows={2} maxLength={300} {...props} />}
      </Field>
      <Field label="Description" error={errors.description?.message}>
        {(props) => <Textarea {...register('description')} rows={4} {...props} />}
      </Field>
      <Field label="Office room" error={errors.officeRoomId?.message}>
        {(props) => <AsyncSelect {...props} value={officeRoomId} valueLabel={faculty?.officeRoomLabel} onChange={(id) => setValue('officeRoomId', id, { shouldDirty: true })} load={(search, signal) => lookupRooms(search, signal)} queryKey={['admin', 'lookups', 'rooms']} placeholder="Search for a room…" searchPlaceholder="Type room code or name" />}
      </Field>
      <Field label="Hero image" error={errors.heroImageUrl?.message}>
        {(props) => (
          <ImageUploader
            id={props.id}
            aria-describedby={props.describedBy}
            aria-invalid={props.invalid}
            files={heroImageFiles}
            onChange={setHeroImageFiles}
            onError={(message) => toast.error(message)}
            imageUrl={heroImageUrl}
            onClearImage={() => setValue('heroImageUrl', '', { shouldDirty: true })}
            maxFiles={1}
            maxSize={4}
            disabled={loading}
          />
        )}
      </Field>
      <Checkbox {...register('isPublic')} label="Visible on the public website" />
    </form>
  );
}

export default function FacultiesPage() {
  useDocumentTitle('Faculties — Admin');
  const navigate = useNavigate();
  const [params, update, activeFilters] = useListParams({ page: 1, pageSize: 10, search: '', sort: 'order', 'filter[status]': '' });
  const { data, isLoading, error, refetch } = useAdminFaculties(params);
  const mutations = useFacultyMutations();

  const [drawer, setDrawer] = useState({ open: false, id: null });
  const [confirm, setConfirm] = useState({ open: false, faculty: null });
  const { data: editing } = useAdminFaculty(drawer.id);

  const openCreate = () => setDrawer({ open: true, id: null });
  const openEdit = (row) => setDrawer({ open: true, id: row.id });
  const closeDrawer = () => setDrawer({ open: false, id: null });

  const handleSave = async (body) => {
    if (drawer.id) {
      const { data: updated } = await mutations.update.mutateAsync({ id: drawer.id, body });
      toast.success(`Faculty ${updated.code} updated`);
    } else {
      const { data: created } = await mutations.create.mutateAsync(body);
      toast.success(`Faculty ${created.code} created`);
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
      await mutations.remove.mutateAsync(confirm.faculty.id);
      toast.success(`${confirm.faculty.code} deleted`);
      setConfirm({ open: false, faculty: null });
    } catch (error) { toast.error(error.message); setConfirm({ open: false, faculty: null }); }
  };

  const columns = [
    { key: 'code', header: 'Code', sortKey: 'code', priority: 1, className: 'font-semibold text-ink-900 whitespace-nowrap', cell: (row) => <Link to={`/admin/academic/departments?faculty=${row.code}`} className="hover:text-brand-700 hover:underline">{row.code}</Link> },
    { key: 'name', header: 'Name', sortKey: 'name', priority: 2, className: 'font-medium text-ink-900', cell: (row) => row.name },
    { key: 'dean', header: 'Dean', cell: (row) => row.deanName || <span className="text-ink-400">—</span> },
    { key: 'departments', header: 'Departments', sortKey: 'departments', align: 'right', cell: (row) => row.departmentCount },
    { key: 'programs', header: 'Programmes', sortKey: 'programs', align: 'right', cell: (row) => row.programCount },
    { key: 'courses', header: 'Courses', align: 'right', cell: (row) => row.courseCount },
    { key: 'status', header: 'Status', priority: 3, cell: (row) => <StatusBadge status={row.status} /> },
  ];

  const rowActions = (row) => [
    { can: 'academic.faculties.update', label: 'Edit', icon: Pencil, onSelect: () => openEdit(row) },
    { label: 'View departments', icon: Eye, onSelect: () => navigate(`/admin/academic/departments?faculty=${row.code}`) },
    { can: 'academic.faculties.update', label: row.status === 'active' ? 'Deactivate' : 'Activate', icon: row.status === 'active' ? PowerOff : Power, onSelect: () => handleToggleStatus(row) },
    { can: 'academic.faculties.delete', label: 'Delete', icon: Trash2, danger: true, onSelect: () => setConfirm({ open: true, faculty: row }) },
  ];

  const chips = activeFilters.map((key) => ({
    key,
    label: key === 'search' ? `"${params.search}"` : `Status: ${params['filter[status]']}`,
    onRemove: () => update({ [key]: '' }),
  }));

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Faculties' }]}
        title="Faculties"
        actions={<Button can="academic.faculties.create" onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add faculty</Button>}
      />

      <TableCard>
        <TableToolbar chips={chips} onClearAll={() => update({ search: '', 'filter[status]': '' })}>
          <SearchInput value={params.search} onChange={(value) => update({ search: value })} placeholder="Search code, name or dean…" />
          <FilterSelect label="Status" value={params['filter[status]']} onChange={(value) => update({ 'filter[status]': value })} options={STATUS_OPTIONS} />
        </TableToolbar>
        <DataTable
          caption="Faculties" columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch}
          sort={params.sort} onSort={(sort) => update({ sort })} rowActions={rowActions} filtered={activeFilters.length > 0}
          onClearFilters={() => update({ search: '', 'filter[status]': '' })}
          empty={<EmptyState icon={Building2} title="No faculties yet" description="Create your first faculty to organise departments and programmes." action={<Button can="academic.faculties.create" onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add faculty</Button>} />}
        />
        <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
      </TableCard>

      <Drawer open={drawer.open} onOpenChange={(open) => !open && closeDrawer()} title={drawer.id ? `Edit ${editing?.code ?? 'faculty'}` : 'Add faculty'} dirty={false}
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="faculty-form" loading={mutations.create.isPending || mutations.update.isPending}>{drawer.id ? 'Save changes' : 'Create faculty'}</Button>
          </div>
        )}>
        {drawer.open && (drawer.id ? editing : true) && <FacultyForm key={drawer.id ?? 'new'} faculty={drawer.id ? editing : null} onSubmit={handleSave} loading={mutations.create.isPending || mutations.update.isPending} />}
      </Drawer>

      <ConfirmDialog open={confirm.open} onOpenChange={(open) => !open && setConfirm({ open: false, faculty: null })} title={`Delete ${confirm.faculty?.code}?`}
        description={`This will permanently remove the faculty "${confirm.faculty?.name}". Departments must be moved or deleted first.`}
        confirmLabel="Delete faculty" confirmText={confirm.faculty?.code} loading={mutations.remove.isPending} onConfirm={handleDelete} />
    </div>
  );
}
