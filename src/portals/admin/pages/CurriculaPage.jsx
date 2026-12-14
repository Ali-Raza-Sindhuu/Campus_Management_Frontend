import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { toast } from 'sonner';
import { ClipboardList, Eye, Plus, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAdminCurricula, useCurriculumPrograms, useCurriculumMutations } from '@/features/academic/queries';
import { PageHeader, Button, StatusBadge, EmptyState } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';

const schema = z.object({ code: z.string().trim().min(2).max(30).regex(/^[A-Za-z0-9-]+$/), name: z.string().trim().min(3).max(190), programId: z.coerce.number().positive(), effectiveFromBatchYear: z.coerce.number().int().min(2000).max(2200), totalCreditHours: z.coerce.number().int().min(1).max(999) });
function CurriculumForm({ onSubmit, programs }) {
  const { register, handleSubmit, setError, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { code: '', name: '', programId: '', effectiveFromBatchYear: new Date().getFullYear(), totalCreditHours: 130 } });
  return <form id="curriculum-form" onSubmit={handleSubmit(async (value) => { try { await onSubmit(value); } catch (error) { if (!applyServerErrors(error, setError)) toast.error(error.message); } })} className="space-y-4">
    <Field label="Code" required error={errors.code?.message}>{(props) => <Input {...register('code')} placeholder="BSCS-2027" {...props} />}</Field>
    <Field label="Name" required error={errors.name?.message}>{(props) => <Input {...register('name')} placeholder="BSCS 2027 Scheme" {...props} />}</Field>
    <Field label="Programme" required error={errors.programId?.message}>{(props) => <Select {...register('programId')} {...props}><option value="">Select programme…</option>{programs.map((p) => <option value={p.id} key={p.id}>{p.code} · {p.name}</option>)}</Select>}</Field>
    <div className="grid grid-cols-2 gap-4"><Field label="Effective batch year" required>{(props) => <Input type="number" {...register('effectiveFromBatchYear')} {...props} />}</Field><Field label="Required credits" required>{(props) => <Input type="number" {...register('totalCreditHours')} {...props} />}</Field></div>
  </form>;
}

export default function CurriculaPage() {
  useDocumentTitle('Curricula — Admin');
  const navigate = useNavigate();
  const { data: programs = [] } = useCurriculumPrograms();
  const [params, update, activeFilters] = useListParams({ page: 1, pageSize: 10, search: '', sort: 'program', 'filter[status]': '', 'filter[program]': '' });
  const { data, isLoading, error, refetch } = useAdminCurricula(params);
  const mutations = useCurriculumMutations();
  const [drawer, setDrawer] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const save = async (body) => { const { data: result } = await mutations.create.mutateAsync(body); toast.success(`${result.code} created`); setDrawer(false); navigate(`/admin/academic/curricula/${result.id}`); };
  const remove = async () => { try { await mutations.remove.mutateAsync(deleting.id); toast.success(`${deleting.code} deleted`); } catch (err) { toast.error(err.message); } finally { setDeleting(null); } };
  const columns = [
    {
      key: 'code',
      header: 'Code',
      sortKey: 'code',
      className: 'whitespace-nowrap',
      cell: (row) => (
        <span className="inline-flex items-center rounded-md bg-ink-100 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-ink-800">
          {row.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Curriculum',
      sortKey: 'name',
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink-900">{row.name}</p>
          <p className="text-xs text-ink-500">
            {row.programCode} · {row.programName}
            {row.approvedByName ? ` · Approved by ${row.approvedByName}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Effective batch',
      sortKey: 'batchYear',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (row) => row.effectiveFromBatchYear,
    },
    {
      key: 'credits',
      header: 'Credits',
      sortKey: 'credits',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (row) => (
        <span
          className={
            row.plannedCreditHours !== row.totalCreditHours || row.totalCreditHours !== row.requiredCreditHours
              ? 'font-semibold text-danger-700'
              : 'text-ink-700'
          }
        >
          {row.plannedCreditHours} / {row.totalCreditHours} cr
        </span>
      ),
    },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const actions = (row) => [
    { label: 'Open builder', icon: Eye, onSelect: () => navigate(`/admin/academic/curricula/${row.id}`) },
    ...(row.status === 'draft' ? [{ label: 'Delete draft', icon: Trash2, danger: true, onSelect: () => setDeleting(row) }] : []),
  ];
  return <div>
    <PageHeader breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Curriculum' }, { label: 'Curricula' }]} title="Curricula" description="Manage versioned schemes of study and track their planned credit totals." actions={<Button onClick={() => setDrawer(true)}><Plus className="size-4" />New curriculum</Button>} />
    <div className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
      <TableToolbar chips={activeFilters.map((key) => ({ key, label: key === 'search' ? `“${params.search}”` : `${key.match(/\[(.+)\]/)?.[1]}: ${params[key]}`, onRemove: () => update({ [key]: '' }) }))} onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[program]': '' })}>
        <SearchInput value={params.search} onChange={(value) => update({ search: value })} placeholder="Search curriculum, programme…" />
        <FilterSelect label="Programme" value={params['filter[program]']} onChange={(value) => update({ 'filter[program]': value })} options={programs.map((p) => ({ value: p.code, label: p.code }))} />
        <FilterSelect label="Status" value={params['filter[status]']} onChange={(value) => update({ 'filter[status]': value })} options={['draft','submitted','approved','active','retired'].map((status) => ({ value: status, label: status }))} />
      </TableToolbar>
      <DataTable caption="Curricula" columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={params.sort} onSort={(sort) => update({ sort })} rowActions={actions} filtered={activeFilters.length > 0} empty={<EmptyState icon={ClipboardList} title="No curricula yet" description="Create the first programme scheme of study." action={<Button onClick={() => setDrawer(true)}><Plus className="size-4" />New curriculum</Button>} />} />
      <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
    </div>
    <Drawer open={drawer} onOpenChange={setDrawer} title="New curriculum" footer={({ requestClose }) => <div className="flex justify-end gap-2"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="curriculum-form" loading={mutations.create.isPending}>Create curriculum</Button></div>}>
      {drawer && <CurriculumForm programs={programs} onSubmit={save} />}
    </Drawer>
    <ConfirmDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)} title={`Delete ${deleting?.code}?`} description="This removes the draft curriculum and its course plan." confirmLabel="Delete curriculum" confirmText={deleting?.code} loading={mutations.remove.isPending} onConfirm={remove} />
  </div>;
}
