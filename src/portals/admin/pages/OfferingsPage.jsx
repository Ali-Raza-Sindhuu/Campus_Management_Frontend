import { defaultTerm } from '@/features/registration/components/RegistrationUi';
import { LockNote } from '@/features/academic/components/LockNote';
import { canPlanOfferings } from '@/features/academic/termStage';
import { useState } from 'react';
import { toast } from 'sonner';
import { Ban, DoorClosed, DoorOpen, Plus, Trash2, Users, WandSparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import {
  useAdminOfferings,
  useAdminBatches,
  useCourseLookup,
  useOfferingMutations,
  useTermLookup,
} from '@/features/academic/queries';
import { AsyncSelect, Button, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';
import { filterChipLabel, humanize, plural, pastTense, shortDepartment } from '@/shared/lib/format';

function OfferingForm({ termId, onSave }) {
  const [courseId, setCourseId] = useState('');
  const [courseLabel, setCourseLabel] = useState('');
  const [batchId, setBatchId] = useState('');
  const batches = useAdminBatches({ page: 1, pageSize: 100, sort: 'code' });
  return (
    <form
      id="offering-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!courseId) return toast.error('Choose a course');
        try {
          await onSave({
            termId: Number(termId),
            courseId: Number(courseId),
            offeredForBatchId: batchId ? Number(batchId) : null,
          });
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Course" required>
        {(props) => (
          <AsyncSelect
            id="offering-course"
            value={courseId}
            valueLabel={courseLabel}
            onChange={(value, option) => {
              setCourseId(value ?? '');
              setCourseLabel(option?.label ?? '');
            }}
            load={useCourseLookup}
            queryKey={['admin', 'lookups', 'courses']}
            placeholder="Choose course…"
            {...props}
          />
        )}
      </Field>
      <Field label="For batch">
        {(props) => (
          <Select {...props} value={batchId} onChange={(event) => setBatchId(event.target.value)}>
            <option value="">All eligible batches</option>
            {batches.data?.items?.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.code}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </form>
  );
}
/*
 * A-224 generate wizard (docs/13 §5.1 S2/S3): pick batches; each batch's semester in this term is worked out from its
 * intake; the preview lists the scheme courses (elective options tagged); optionally one class section per batch
 * section is created with the batch section's seats and the default grading scheme.
 */
function GeneratePanel({ termId, batches, onGenerate, loading }) {
  const [selected, setSelected] = useState([]);
  const [override, setOverride] = useState('');
  const [createSections, setCreateSections] = useState(true);
  const [preview, setPreview] = useState(null);
  const [pending, setPending] = useState(false);
  const params = { termId: Number(termId), batchIds: selected.map(Number), createSections, ...(override ? { semesterNumber: Number(override) } : {}) };
  const toggle = (id, on) => { setSelected((items) => (on ? [...items, id] : items.filter((item) => item !== id))); setPreview(null); };
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[13px] font-medium text-ink-700">Batches</p>
        <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-ink-200 p-2">
          {batches.map((batch) => (
            <label key={batch.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-ink-50">
              <input type="checkbox" className="size-4 accent-brand-600" checked={selected.includes(String(batch.id))} onChange={(event) => toggle(String(batch.id), event.target.checked)} />
              <b>{batch.code}</b><span className="text-ink-500">{batch.programCode} · intake {batch.intakeTermCode}</span>
            </label>
          ))}
          {!batches.length && <p className="px-2 py-3 text-sm text-ink-500">No batches yet.</p>}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Semester" helper="Leave empty: each batch's semester in this term is worked out from its intake">
          {(props) => <Input {...props} type="number" min="1" max="20" placeholder="Automatic" value={override} onChange={(event) => { setOverride(event.target.value); setPreview(null); }} />}
        </Field>
        <label className="flex items-start gap-2 pt-7 text-[13.5px] text-ink-800">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={createSections} onChange={(event) => setCreateSections(event.target.checked)} />
          <span>Also create class sections<span className="block text-xs text-ink-500">One per batch section (A, B …) with its seats and the default grading scheme</span></span>
        </label>
      </div>
      {!preview ? (
        <Button variant="secondary" loading={pending} onClick={async () => {
          if (!selected.length) { toast.error('Choose at least one batch'); return; }
          try { setPending(true); const { data } = await onGenerate.preview.mutateAsync(params); setPreview(data); } catch (error) { toast.error(error.message); } finally { setPending(false); }
        }}>Preview offerings</Button>
      ) : (
        <div className="space-y-3 rounded-xl bg-ink-50 p-4">
          <p className="text-[13.5px] text-ink-800">
            {preview.batches.map((item) => `${item.batchCode}: ${item.semesterNumber ? `semester ${item.semesterNumber}` : 'no semester in this term'}`).join(' · ')}
          </p>
          <p className="text-sm font-semibold text-ink-900">{preview.candidates.length} new offering{preview.candidates.length === 1 ? '' : 's'} · {preview.skipped.length} already exist{preview.inactive.length ? ` · ${plural(preview.inactive.length, 'inactive course')} left out` : ''}</p>
          <ul className="max-h-52 space-y-1 overflow-y-auto text-[13px] text-ink-700">
            {preview.candidates.map((item) => (
              <li key={`${item.batchId}-${item.courseId}`} className="flex items-center gap-2">
                <b>{item.courseCode}</b> {item.courseTitle} · {item.creditHours} cr · {item.batchCode}
                {item.elective && <span className="rounded bg-brand-50 px-1.5 text-[11px] text-brand-700">elective option</span>}
              </li>
            ))}
          </ul>
          <Button disabled={!preview.candidates.length} loading={loading} onClick={async () => { await onGenerate.generateNow(params); setPreview(null); }}>
            Create {preview.candidates.length} offering{preview.candidates.length === 1 ? '' : 's'}{createSections ? ' and their sections' : ''}
          </Button>
        </div>
      )}
    </div>
  );
}
export default function OfferingsPage() {
  useDocumentTitle('Course offerings — Admin');
  const [params, update, activeFilters] = useListParams({
    page: 1,
    pageSize: 10,
    search: '',
    sort: 'course',
    'filter[termId]': '',
    'filter[status]': '',
    'filter[department]': '',
  });
  const { data: terms = [] } = useTermLookup();
  // Opens on the current term; picking another one is kept in the URL.
  const navigate = useNavigate();
  const termId = params['filter[termId]'] || defaultTerm(terms);
  const term = terms.find((item) => String(item.id) === String(termId));
  const offerings = useAdminOfferings({ ...params, 'filter[termId]': termId });
  const chipDisplays = { 'filter[termId]': terms.find((term) => String(term.id) === String(params['filter[termId]']))?.code };
  const { data: batchesData } = useAdminBatches({ page: 1, pageSize: 100, sort: 'code' });
  const mutations = useOfferingMutations();
  const [drawer, setDrawer] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const save = async (body) => {
    await mutations.create.mutateAsync(body);
    toast.success('Offering created');
    setDrawer(null);
  };
  const generate = async (body) => {
    const { data } = await mutations.generate.mutateAsync(body);
    toast.success(`${data.created} offering${data.created === 1 ? '' : 's'} created${data.sections ? ` with ${data.sections} class sections` : ''}${data.skipped ? ` · ${data.skipped} already existed` : ''}`);
    setDrawer(null);
  };
  const transition = async (row, action) => {
    try {
      await mutations.transition.mutateAsync({ id: row.id, action });
      toast.success(`Offering ${pastTense(action)}`);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const columns = [
    { key: 'code', header: 'Course', sortKey: 'course', cell: (row) => <span className="block"><span className="font-medium text-ink-900">{row.courseTitle}</span><span className="block text-xs text-ink-500">{row.courseCode}</span></span> },
    { key: 'department', header: 'Department', sortKey: 'department', cell: (row) => shortDepartment(row.departmentName) },
    { key: 'batch', header: 'For batch', sortKey: 'batch', cell: (row) => row.batchCode ?? 'All batches' },
    { key: 'sections', header: 'Sections', cell: (row) => (
      <span className="block">{row.sectionCount}
        {row.sectionCount > 0 && row.unstaffedCount > 0 && <span className="block text-xs text-warning-700">{row.unstaffedCount} without a teacher</span>}
        {row.sectionCount > 0 && row.unscheduledCount > 0 && <span className="block text-xs text-warning-700">{row.unscheduledCount} not scheduled</span>}
      </span>
    ) },
    { key: 'seats', header: 'Seats', align: 'right', cell: (row) => `${row.enrolledCount} / ${row.maxSeats}` },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const remove = async (row) => {
    try { await mutations.remove.mutateAsync(row.id); toast.success(`${row.courseCode} removed`); } catch (error) { toast.error(error.message); }
  };
  // S6: opening needs a section, so without one the way forward is to add it.
  const rowActions = (row) => row.status !== 'cancelled' && [
    row.status !== 'open' && row.sectionCount > 0 && { can: 'academic.course-offerings.update', label: 'Open for registration', icon: DoorOpen, onSelect: () => transition(row, 'open') },
    { label: 'See the sections', icon: Users, onSelect: () => navigate(`/admin/academic/sections?${new URLSearchParams({ 'filter[termId]': termId, search: row.courseCode })}`) },
    row.status === 'open' && { can: 'academic.course-offerings.update', label: 'Close registration', icon: DoorClosed, onSelect: () => transition(row, 'close') },
    { can: 'academic.course-offerings.update', label: 'Cancel the offering', icon: Ban, danger: true, onSelect: () => setConfirmCancel(row) },
    row.status === 'planned' && !row.sectionCount && { can: 'academic.course-offerings.delete', label: 'Delete', icon: Trash2, danger: true, onSelect: () => remove(row) },
  ].filter(Boolean);
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Scheduling' }, { label: 'Course offerings' }]}
        title="Course offerings"
        actions={!canPlanOfferings(term) ? <LockNote term={term} /> :
          <>
            <Button variant="secondary" onClick={() => setDrawer({ kind: 'generate' })}>
              <WandSparkles className="size-4" />
              Generate from curricula
            </Button>
            <Button onClick={() => setDrawer({ kind: 'manual' })}>
              <Plus className="size-4" />
              Add offering
            </Button>
          </>
        }
      />
      <section className="overflow-hidden rounded-2xl border border-ink-200 bg-white">
        <TableToolbar
          chips={activeFilters
            .filter((key) => key !== 'filter[termId]')
            .map((key) => ({ key, label: filterChipLabel(key, params[key], chipDisplays), onRemove: () => update({ [key]: '' }) }))}
          onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[department]': '' })}
        >
          <FilterSelect
            label="Term"
            value={termId}
            onChange={(value) => update({ 'filter[termId]': value, page: 1 })}
            options={terms.map((term) => ({ value: String(term.id), label: term.code }))}
            required
          />
          <SearchInput
            value={params.search}
            onChange={(search) => update({ search })}
            placeholder="Search course, title, batch…"
          />
          <FilterSelect
            label="Status"
            value={params['filter[status]']}
            onChange={(value) => update({ 'filter[status]': value })}
            options={['planned', 'open', 'closed', 'cancelled'].map((value) => ({ value, label: humanize(value) }))}
          />
        </TableToolbar>
        {!termId ? (
          <p className="p-8 text-center text-sm text-ink-500">Select a term to view or create its course offerings.</p>
        ) : (
          <>
            <DataTable
              caption="Course offerings"
              columns={columns}
              rows={offerings.data?.items}
              loading={offerings.isLoading}
              error={offerings.error}
              onRetry={offerings.refetch}
              sort={params.sort}
              onSort={(sort) => update({ sort })}
              rowActions={rowActions}
            />
            <TablePagination
              meta={offerings.data?.meta}
              onPageChange={(page) => update({ page })}
              onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })}
            />
          </>
        )}
      </section>
      <Drawer
        open={Boolean(drawer)}
        onOpenChange={(open) => !open && setDrawer(null)}
        title={drawer?.kind === 'generate' ? 'Generate offerings from curricula' : 'Add course offering'}
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            {drawer?.kind === 'manual' && (
              <Button type="submit" form="offering-form" loading={mutations.create.isPending}>
                Create offering
              </Button>
            )}
          </div>
        )}
      >
        {drawer?.kind === 'manual' ? (
          <OfferingForm termId={termId} onSave={save} />
        ) : (
          drawer?.kind === 'generate' && (
            <GeneratePanel
              termId={termId}
              batches={batchesData?.items ?? []}
              onGenerate={{ preview: mutations.preview, generateNow: generate }}
              loading={mutations.generate.isPending}
            />
          )
        )}
      </Drawer>
      <ConfirmDialog open={Boolean(confirmCancel)} onOpenChange={(open) => !open && setConfirmCancel(null)} title={`Cancel ${confirmCancel?.courseCode}?`}
        description="Its class sections are cancelled too. This cannot be undone."
        confirmLabel="Cancel offering" onConfirm={async () => { await transition(confirmCancel, 'cancel'); setConfirmCancel(null); }} />
    </div>
  );
}
