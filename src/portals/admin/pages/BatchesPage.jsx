import { useEffect, useState } from 'react';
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
import { Button, FormSection, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';
import { filterChipLabel } from '@/shared/lib/format';
const statusOptions = [{ value: 'active', label: 'Active' }];

const SEASON = { fall: 'Fall', spring: 'Spring' };
/** B6 preview, same rule as the API: count regular semesters from the intake. */
const graduationLabel = (type, year, semesters) => {
  if (!SEASON[type] || !semesters) return null;
  let season = type; let at = year;
  for (let index = 1; index < semesters; index++) { if (season === 'fall') { season = 'spring'; at += 1; } else season = 'fall'; }
  return `${SEASON[season]} ${at}`;
};

/*
 * A-223 batch form (docs/13 §5.0, rules B1–B6): programme (active only) → intake term (fall/spring, not closed) →
 * scheme (approved/active, first intake year not after this intake; newest chosen for you). Code and name follow.
 */
function BatchForm({ programs, terms, onSave }) {
  const [values, setValues] = useState({ programId: '', intakeTermId: '', curriculumId: '', code: '', name: '' });
  const [errors, setErrors] = useState({});
  const program = programs.find((item) => item.id === Number(values.programId));
  const term = terms.find((item) => item.id === Number(values.intakeTermId));
  const intakeYear = term ? Number(term.startsOn.slice(0, 4)) : undefined;
  const { data: schemes = [], isFetching } = useCurriculumLookup(values.programId ? Number(values.programId) : null, intakeYear);
  const set = (patch) => { setValues((current) => ({ ...current, ...patch })); setErrors({}); };
  useEffect(() => {
    if (!program || !term) return;
    const pick = schemes[0];
    const short = `${term.termType === 'fall' ? 'F' : 'S'}${term.startsOn.slice(2, 4)}`;
    setValues((current) => ({
      ...current,
      curriculumId: schemes.some((item) => item.id === Number(current.curriculumId)) ? current.curriculumId : (pick ? String(pick.id) : ''),
      code: `${program.code}-${short}`,
      name: `${program.code} ${term.name} intake`,
    }));
  }, [program, term, schemes]);
  const submit = async (event) => {
    event.preventDefault();
    try {
      await onSave({ code: values.code.toUpperCase(), name: values.name, programId: Number(values.programId), intakeTermId: Number(values.intakeTermId), curriculumId: Number(values.curriculumId) });
    } catch (error) {
      const map = Object.fromEntries((error.errors ?? []).map((item) => [item.path, item.message]));
      setErrors(map);
      if (!Object.keys(map).length) toast.error(error.message);
    }
  };
  const graduation = program && term ? graduationLabel(term.termType, intakeYear, program.totalSemesters) : null;
  return (
    <form id="batch-form" onSubmit={submit} noValidate>
      <FormSection title="Intake" description="One batch per programme per intake term. Morning and evening groups are sections of the same batch.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Programme" required error={errors.programId} helper="Active programmes only">
            {(props) => <Select {...props} value={values.programId} onChange={(event) => set({ programId: event.target.value, curriculumId: '' })}><option value="">Select programme…</option>{programs.filter((item) => item.status === 'active').map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</Select>}
          </Field>
          <Field label="Intake term" required error={errors.intakeTermId} helper="Fall or spring, not closed">
            {(props) => <Select {...props} value={values.intakeTermId} onChange={(event) => set({ intakeTermId: event.target.value })}><option value="">Select term…</option>{terms.filter((item) => item.termType !== 'summer' && item.status !== 'closed').map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name} · {item.status.replace('_', ' ')}</option>)}</Select>}
          </Field>
        </div>
      </FormSection>
      <FormSection title="Scheme of studies" description="Approved or active schemes whose first intake year is not after this intake. The newest is chosen for you.">
        <Field label="Scheme" required error={errors.curriculumId}>
          {(props) => <Select {...props} disabled={!program || !term} value={values.curriculumId} onChange={(event) => set({ curriculumId: event.target.value })}><option value="">{!program || !term ? 'Choose programme and term first' : isFetching ? 'Loading…' : schemes.length ? 'Select scheme…' : 'No approved scheme applies'}</option>{schemes.map((item) => <option key={item.id} value={item.id}>{item.code} · from {item.effectiveFromBatchYear} intakes · {item.status} · {item.totalCreditHours} cr</option>)}</Select>}
        </Field>
        {program && term && !isFetching && !schemes.length && <p className="text-[13px] text-danger-700">{program.code} has no approved scheme for {intakeYear} intakes. Approve one under Curricula first.</p>}
      </FormSection>
      <FormSection title="Name" description="Filled from the programme and term; change if your office uses another convention.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Batch code" required error={errors.code} helper="Permanent, e.g. BSCS-F27">{(props) => <Input {...props} className="uppercase" value={values.code} onChange={(event) => set({ code: event.target.value })} />}</Field>
          <Field label="Batch name" required error={errors.name}>{(props) => <Input {...props} value={values.name} onChange={(event) => set({ name: event.target.value })} />}</Field>
        </div>
        {graduation && <p className="rounded-xl bg-ink-50 px-4 py-3 text-[13px] text-ink-700">{program.totalSemesters} semesters from {term.name}: expected to finish in <b>{graduation}</b>.</p>}
      </FormSection>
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
    { key: 'sections', header: 'Sections', align: 'right', cell: (row) => `${row.sectionCount} · ${row.sectionCapacity} seats` },
    { key: 'students', header: 'Students', align: 'right', cell: (row) => row.studentCount },
    { key: 'semester', header: 'Semester', cell: (row) => (row.currentSemester ? `${row.currentSemester} of ${row.totalSemesters}` : 'Not started') },
    { key: 'graduation', header: 'Finishes', cell: (row) => row.expectedGraduationLabel ?? '—' },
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
      <TableCard className="mt-5">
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
      </TableCard>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Add batch"
        description="One intake of one programme, studying under one approved scheme."
        formTitle="Batch"
        size="preview"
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
