import { pastTense } from '@/shared/lib/format';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { GraduationCap, Pencil, Plus, Power, Trash2, Eye, PauseCircle, XCircle } from 'lucide-react';
import { ProgramForm } from '@/features/academic/components/ProgramForm';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAdminPrograms, useProgramMutations, useAdminProgram, useLookupFaculties, useLookupDepartments, useAdminDegreeLevels } from '@/features/academic/queries';
import { Badge, PageHeader, Button, StatusBadge, EmptyState } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'discontinued', label: 'Discontinued' },
];
/** Lifecycle moves allowed by the API (structure rule R7, docs/13 §4.0). Discontinued is final. */
export const PROGRAM_TRANSITIONS = { draft: ['activate'], active: ['suspend', 'discontinue'], suspended: ['activate', 'discontinue'], discontinued: [] };
const ACTION_META = {
  activate: { label: 'Activate', icon: Power },
  suspend: { label: 'Suspend', icon: PauseCircle },
  discontinue: { label: 'Discontinue', icon: XCircle },
};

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
  const [statusConfirm, setStatusConfirm] = useState(null);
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

  const runStatus = async (row, action) => {
    try {
      const fn = action === 'activate' ? mutations.activate : action === 'suspend' ? mutations.suspend : mutations.discontinue;
      await fn.mutateAsync(row.id);
      toast.success(`${row.code} ${pastTense(action)}`);
    } catch (err) { toast.error(err.message); }
  };
  // Activate runs at once (the API checks readiness); suspend and discontinue stop admissions, so they ask first.
  const handleStatus = (row, action) => (action === 'activate' ? runStatus(row, action) : setStatusConfirm({ row, action }));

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
        <span className="inline-flex items-center rounded-md bg-ink-100 px-2.5 py-0.5 text-xs font-semibold text-ink-800">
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
    { can: 'academic.programs.update', label: 'Edit', icon: Pencil, onSelect: () => openEdit(row) },
    ...(PROGRAM_TRANSITIONS[row.status] ?? []).map((action) => ({ ...ACTION_META[action], onSelect: () => handleStatus(row, action) })),
    ...(row.status === 'draft' ? [{ can: 'academic.programs.delete', label: 'Delete', icon: Trash2, danger: true, onSelect: () => setConfirm({ open: true, program: row }) }] : []),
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
        actions={<Button can="academic.programs.create" onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add programme</Button>}
      />

      <nav aria-label="Degree level" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-ink-200 [scrollbar-width:none]">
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

      <TableCard className="mt-4">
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
          empty={<EmptyState icon={GraduationCap} title="No programmes yet" description="Create your first degree programme." action={<Button can="academic.programs.create" onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add programme</Button>} />}
        />
        <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
      </TableCard>

      <Drawer open={drawer.open} onOpenChange={(open) => !open && closeDrawer()} title={drawer.id ? `Edit ${editing?.code ?? 'programme'}` : 'Add programme'} description={drawer.id ? editing?.name : 'New programmes start as a draft and go live with Activate.'} formTitle="Programme" size="preview"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={requestClose}>Cancel</Button>
            <Button type="submit" form="program-form" loading={mutations.create.isPending || mutations.update.isPending}>{drawer.id ? 'Save changes' : 'Create programme'}</Button>
          </div>
        )}>
        {drawer.open && (drawer.id ? editing : true) && <ProgramForm key={drawer.id ?? 'new'} program={drawer.id ? editing : null} onSubmit={handleSave} />}
      </Drawer>

      <ConfirmDialog open={confirm.open} onOpenChange={(open) => !open && setConfirm({ open: false, program: null })} title={`Delete ${confirm.program?.code}?`}
        description={`Only draft programmes can be deleted. "${confirm.program?.name}" must have no curricula, batches, students, admission seats or fee structures.`}
        confirmLabel="Delete programme" confirmText={confirm.program?.code} loading={mutations.remove.isPending} onConfirm={handleDelete} />

      <ConfirmDialog open={Boolean(statusConfirm)} onOpenChange={(open) => !open && setStatusConfirm(null)}
        title={statusConfirm?.action === 'discontinue' ? `Discontinue ${statusConfirm?.row.code}?` : `Suspend ${statusConfirm?.row.code}?`}
        description={statusConfirm?.action === 'discontinue'
          ? 'No new intakes, ever. Current students finish (teach-out). This cannot be undone — to offer it again you create a new programme.'
          : 'New admissions stop until you activate it again. Current students are not affected.'}
        confirmLabel={statusConfirm?.action === 'discontinue' ? 'Discontinue programme' : 'Suspend programme'}
        confirmText={statusConfirm?.action === 'discontinue' ? statusConfirm?.row.code : undefined}
        onConfirm={async () => { await runStatus(statusConfirm.row, statusConfirm.action); setStatusConfirm(null); }} />
    </div>
  );
}
