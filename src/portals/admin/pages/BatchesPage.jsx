import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Layers3, Plus, Trash2, Eye } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import {
  useAdminBatches,
  useCurriculumPrograms,
  useCurriculumLookup,
  useTermLookup,
  useBatchMutations,
} from '@/features/academic/queries';
import { Button, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';
import { filterChipLabel } from '@/shared/lib/format';
const statusOptions = [{ value: 'active', label: 'Active' }];

function BatchForm({ programs, terms, onSave }) {
  const [programId, setProgramId] = useState('');
  const { data: curricula = [] } = useCurriculumLookup(programId);
  return (
    <form
      id="batch-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = Object.fromEntries(new FormData(event.currentTarget));
        const body = {
          ...form,
          programId: Number(form.programId),
          curriculumId: Number(form.curriculumId),
          intakeTermId: Number(form.intakeTermId),
          expectedGraduationTermId: form.expectedGraduationTermId ? Number(form.expectedGraduationTermId) : null,
        };
        try {
          await onSave(body);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Batch code" required>
        {(props) => <Input {...props} name="code" required placeholder="BSCS-F27" />}
      </Field>
      <Field label="Batch name" required>
        {(props) => <Input {...props} name="name" required placeholder="Fall 2027 intake" />}
      </Field>
      <Field label="Programme" required>
        {(props) => (
          <Select {...props} name="programId" required value={programId} onChange={(event) => setProgramId(event.target.value)}>
            <option value="">Select programme…</option>
            {programs.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} · {item.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Curriculum" required>
        {(props) => (
          <Select {...props} name="curriculumId" required disabled={!programId}>
            <option value="">Select approved curriculum…</option>
            {curricula.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} · {item.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Intake term" required>
        {(props) => (
          <Select {...props} name="intakeTermId" required>
            <option value="">Select intake term…</option>
            {terms.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} · {item.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Expected graduation term">
        {(props) => (
          <Select {...props} name="expectedGraduationTermId">
            <option value="">Not set</option>
            {terms.map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} · {item.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </form>
  );
}

export default function BatchesPage() {
  useDocumentTitle('Batches — Admin');
  const navigate = useNavigate();
  const [params, update, activeFilters] = useListParams({
    page: 1,
    pageSize: 10,
    search: '',
    sort: 'intake',
    'filter[program]': '',
    'filter[status]': '',
  });
  const batches = useAdminBatches(params);
  const { data: programs = [] } = useCurriculumPrograms();
  const { data: terms = [] } = useTermLookup();
  const chipDisplays = { 'filter[intakeTermId]': terms.find((term) => String(term.id) === String(params['filter[intakeTermId]']))?.code };
  const mutations = useBatchMutations();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const save = async (body) => {
    const { data } = await mutations.create.mutateAsync(body);
    toast.success(`${data.code} created`);
    setOpen(false);
  };
  const remove = async () => {
    try {
      await mutations.remove.mutateAsync(deleting.id);
      toast.success(`${deleting.code} deleted`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeleting(null);
    }
  };
  const columns = [
    { key: 'code', header: 'Code', sortKey: 'code', className: 'font-semibold tracking-wide text-ink-900 whitespace-nowrap' },
    { key: 'program', header: 'Programme', sortKey: 'program', cell: (row) => `${row.programCode} · ${row.programName}` },
    { key: 'curriculum', header: 'Curriculum', cell: (row) => row.curriculumCode },
    { key: 'intake', header: 'Intake term', sortKey: 'intake', cell: (row) => row.intakeTermCode },
    { key: 'sections', header: 'Sections', align: 'right', cell: (row) => row.sectionCount },
    { key: 'students', header: 'Students', align: 'right', cell: () => '—' },
    { key: 'semester', header: 'Current semester', cell: () => '—' },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const rowActions = (row) => [
    { label: 'Open batch', icon: Eye, onSelect: () => navigate(`/admin/academic/batches/${row.id}`) },
    { label: 'Delete batch', icon: Trash2, danger: true, onSelect: () => setDeleting(row) },
  ];
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Term planning' }, { label: 'Batches' }]}
        title="Batches"
        description="Create intake cohorts linked to an approved curriculum and term."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Add batch
          </Button>
        }
      />
      <div className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
        <TableToolbar
          chips={activeFilters.map((key) => ({ key, label: filterChipLabel(key, params[key], chipDisplays), onRemove: () => update({ [key]: '' }) }))}
          onClearAll={() => update({ search: '', 'filter[program]': '', 'filter[status]': '' })}
        >
          <SearchInput
            value={params.search}
            onChange={(search) => update({ search })}
            placeholder="Search code, name, programme…"
          />
          <FilterSelect
            label="Programme"
            value={params['filter[program]']}
            onChange={(value) => update({ 'filter[program]': value })}
            options={programs.map((item) => ({ value: item.code, label: item.code }))}
          />
          <FilterSelect
            label="Status"
            value={params['filter[status]']}
            onChange={(value) => update({ 'filter[status]': value })}
            options={statusOptions}
          />
        </TableToolbar>
        <DataTable
          caption="Academic batches"
          columns={columns}
          rows={batches.data?.items}
          loading={batches.isLoading}
          error={batches.error}
          onRetry={batches.refetch}
          sort={params.sort}
          onSort={(sort) => update({ sort })}
          rowActions={rowActions}
          empty={
            <div className="p-8 text-center">
              <Layers3 className="mx-auto size-8 text-ink-300" />
              <p className="mt-2 font-medium">No batches yet</p>
            </div>
          }
        />
        <TablePagination
          meta={batches.data?.meta}
          onPageChange={(page) => update({ page })}
          onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })}
        />
      </div>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Add batch"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="batch-form" loading={mutations.create.isPending}>
              Create batch
            </Button>
          </div>
        )}
      >
        {open && <BatchForm programs={programs} terms={terms} onSave={save} />}
      </Drawer>
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(isOpen) => !isOpen && setDeleting(null)}
        title={`Delete ${deleting?.code}?`}
        description="Batches with sections cannot be deleted."
        confirmLabel="Delete batch"
        confirmText={deleting?.code}
        loading={mutations.remove.isPending}
        onConfirm={remove}
      />
    </div>
  );
}
