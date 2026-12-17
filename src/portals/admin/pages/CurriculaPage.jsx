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
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';

const schema = z.object({ code: z.string().trim().min(2).max(30).regex(/^[A-Za-z0-9-]+$/), name: z.string().trim().min(3).max(190), programId: z.coerce.number().positive(), effectiveFromBatchYear: z.coerce.number().int().min(2000).max(2200), totalCreditHours: z.coerce.number().int().min(1).max(999) });
function CurriculumForm({ onSubmit, programs }) {
  const year = new Date().getFullYear();
  const { register, handleSubmit, setError, setValue, getValues, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { code: '', name: '', programId: '', effectiveFromBatchYear: year, totalCreditHours: '' } });
  // Choosing a programme fills its credit requirement and a suggested code/name (C3: the scheme defaults to the programme total).
  const pickProgram = (event) => {
    const program = programs.find((item) => item.id === Number(event.target.value));
    if (!program) return;
    const intake = getValues('effectiveFromBatchYear') || year;
    setValue('totalCreditHours', program.totalCreditHours, { shouldValidate: true });
    if (!getValues('code')) setValue('code', `${program.code}-${intake}`);
    if (!getValues('name')) setValue('name', `${program.code} Scheme of Studies ${intake}`);
  };
  const programField = register('programId');
  return <form id="curriculum-form" onSubmit={handleSubmit(async (value) => { try { await onSubmit(value); } catch (error) { if (!applyServerErrors(error, setError)) toast.error(error.message); } })} className="space-y-5">
    <Field label="Programme" required error={errors.programId?.message} helper="Discontinued programmes are not listed">{(props) => <Select {...programField} onChange={(event) => { programField.onChange(event); pickProgram(event); }} {...props}><option value="">Select programme…</option>{programs.map((p) => <option value={p.id} key={p.id}>{p.code} · {p.name}</option>)}</Select>}</Field>
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Code" required error={errors.code?.message} helper="e.g. BSCS-2027 — permanent">{(props) => <Input {...register('code')} className="uppercase" {...props} />}</Field>
      <Field label="First intake year" required error={errors.effectiveFromBatchYear?.message} helper="Batches from this year study under it">{(props) => <Input type="number" {...register('effectiveFromBatchYear')} {...props} />}</Field>
    </div>
    <Field label="Name" required error={errors.name?.message}>{(props) => <Input {...register('name')} placeholder="BSCS Scheme of Studies 2027" {...props} />}</Field>
    <Field label="Credit hours to plan" required error={errors.totalCreditHours?.message} helper="Filled from the programme; at least the degree level minimum">{(props) => <Input type="number" {...register('totalCreditHours')} {...props} />}</Field>
    <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-600">Next you place courses into semesters in the builder, then submit it for approval. Someone other than you approves it.</p>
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
        { key: 'batches', header: 'Batches', align: 'right', cell: (row) => row.batchCount || <span className="text-ink-400">—</span> },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const actions = (row) => [
    { label: 'Open builder', icon: Eye, onSelect: () => navigate(`/admin/academic/curricula/${row.id}`) },
    ...(row.status === 'draft' ? [{ label: 'Delete draft', icon: Trash2, danger: true, onSelect: () => setDeleting(row) }] : []),
  ];
  return <div>
    <PageHeader breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Curriculum' }, { label: 'Curricula' }]} title="Curricula" description="Manage versioned schemes of study and track their planned credit totals." actions={<Button onClick={() => setDrawer(true)}><Plus className="size-4" />New curriculum</Button>} />
    <TableCard className="mt-5">
      <TableToolbar chips={activeFilters.map((key) => ({ key, label: key === 'search' ? `“${params.search}”` : `${key.match(/\[(.+)\]/)?.[1]}: ${params[key]}`, onRemove: () => update({ [key]: '' }) }))} onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[program]': '' })}>
        <SearchInput value={params.search} onChange={(value) => update({ search: value })} placeholder="Search curriculum, programme…" />
        <FilterSelect label="Programme" value={params['filter[program]']} onChange={(value) => update({ 'filter[program]': value })} options={programs.map((p) => ({ value: p.code, label: p.code }))} />
        <FilterSelect label="Status" value={params['filter[status]']} onChange={(value) => update({ 'filter[status]': value })} options={['draft','submitted','approved','active','retired'].map((status) => ({ value: status, label: status }))} />
      </TableToolbar>
      <DataTable caption="Curricula" columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={params.sort} onSort={(sort) => update({ sort })} rowActions={actions} filtered={activeFilters.length > 0} empty={<EmptyState icon={ClipboardList} title="No curricula yet" description="Create the first programme scheme of study." action={<Button onClick={() => setDrawer(true)}><Plus className="size-4" />New curriculum</Button>} />} />
      <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
    </TableCard>
    <Drawer open={drawer} onOpenChange={setDrawer} title="New curriculum" description="A scheme of studies: which courses a batch takes in each semester." formTitle="Scheme of studies" footer={({ requestClose }) => <div className="flex justify-end gap-2"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="curriculum-form" loading={mutations.create.isPending}>Create curriculum</Button></div>}>
      {drawer && <CurriculumForm programs={programs} onSubmit={save} />}
    </Drawer>
    <ConfirmDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)} title={`Delete ${deleting?.code}?`} description="This removes the draft curriculum and its course plan." confirmLabel="Delete curriculum" confirmText={deleting?.code} loading={mutations.remove.isPending} onConfirm={remove} />
  </div>;
}
