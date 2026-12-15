import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, WandSparkles } from 'lucide-react';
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
import { Field, Input, Select } from '@/shared/ui/Field';
import { filterChipLabel } from '@/shared/lib/format';

function OfferingForm({ termId, onSave }) {
  const [courseId, setCourseId] = useState('');
  const [courseLabel, setCourseLabel] = useState('');
  const [batchId, setBatchId] = useState('');
  const { data: batches = [] } = useAdminBatches({ page: 1, pageSize: 100, sort: 'code' });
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
function GeneratePanel({ termId, batches, onGenerate, loading }) {
  const [selected, setSelected] = useState([]);
  const [semesterNumber, setSemesterNumber] = useState(1);
  const [preview, setPreview] = useState(null);
  const [pending, setPending] = useState(false);
  const params = { termId: Number(termId), batchIds: selected.map(Number), semesterNumber };
  return (
    <div className="space-y-4">
      <Field label="Semester in curriculum" required>
        {(props) => (
          <Input
            {...props}
            type="number"
            min="1"
            max="20"
            value={semesterNumber}
            onChange={(event) => setSemesterNumber(Number(event.target.value))}
          />
        )}
      </Field>
      <div>
        <p className="mb-2 text-sm font-medium">Select batches</p>
        <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border border-ink-200 p-2">
          {batches.map((batch) => (
            <label key={batch.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-ink-50">
              <input
                type="checkbox"
                checked={selected.includes(String(batch.id))}
                onChange={(event) =>
                  setSelected((items) =>
                    event.target.checked ? [...items, String(batch.id)] : items.filter((id) => id !== String(batch.id)),
                  )
                }
              />
              {batch.code} · {batch.programCode}
            </label>
          ))}
        </div>
      </div>
      {!preview ? (
        <Button
          variant="secondary"
          onClick={async () => {
            if (!selected.length) return toast.error('Choose at least one batch');
            try {
              setPending(true);
              const { data } = await onGenerate.preview.mutateAsync(params);
              setPreview(data);
            } catch (error) {
              toast.error(error.message);
            } finally {
              setPending(false);
            }
          }}
          loading={pending}
        >
          Preview offerings
        </Button>
      ) : (
        <div className="space-y-3 rounded-lg bg-ink-50 p-3">
          <p className="text-sm font-semibold">
            {preview.candidates.length} new offerings · {preview.skipped.length} already exist
          </p>
          <ul className="max-h-52 space-y-1 overflow-y-auto text-xs text-ink-600">
            {preview.candidates.map((item) => (
              <li key={`${item.batchId}-${item.courseId}`}>
                {item.batchCode} · {item.courseCode} — {item.courseTitle} · {item.creditHours} credits
              </li>
            ))}
          </ul>
          <Button
            disabled={!preview.candidates.length}
            loading={loading}
            onClick={async () => {
              await onGenerate.generateNow(params);
              setPreview(null);
            }}
          >
            Create offerings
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
  const offerings = useAdminOfferings(params);
  const { data: terms = [] } = useTermLookup();
  const chipDisplays = { 'filter[termId]': terms.find((term) => String(term.id) === String(params['filter[termId]']))?.code };
  const { data: batchesData } = useAdminBatches({ page: 1, pageSize: 100, sort: 'code' });
  const mutations = useOfferingMutations();
  const [drawer, setDrawer] = useState(null);
  const termId = params['filter[termId]'];
  const save = async (body) => {
    await mutations.create.mutateAsync(body);
    toast.success('Offering created');
    setDrawer(null);
  };
  const generate = async (body) => {
    await mutations.generate.mutateAsync(body);
    toast.success('Curriculum offerings generated');
  };
  const transition = async (row, action) => {
    try {
      await mutations.transition.mutateAsync({ id: row.id, action });
      toast.success(`Offering ${action}d`);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const columns = [
    { key: 'code', header: 'Course', sortKey: 'course', className: 'font-mono font-semibold', cell: (row) => row.courseCode },
    { key: 'courseTitle', header: 'Title', sortKey: 'title', className: 'font-medium' },
    { key: 'department', header: 'Department', sortKey: 'department', cell: (row) => row.departmentName },
    { key: 'batch', header: 'For batch', sortKey: 'batch', cell: (row) => row.batchCode ?? 'All batches' },
    { key: 'sections', header: 'Sections', align: 'right', cell: (row) => row.sectionCount },
    { key: 'seats', header: 'Seats (enrolled / max)', align: 'right', cell: (row) => `${row.enrolledCount} / ${row.maxSeats}` },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex gap-1">
          {row.status === 'planned' && (
            <Button size="sm" variant="secondary" onClick={() => transition(row, 'open')}>
              Open
            </Button>
          )}
          {row.status === 'open' && (
            <Button size="sm" variant="secondary" onClick={() => transition(row, 'close')}>
              Close
            </Button>
          )}
          {row.status !== 'cancelled' && (
            <Button size="sm" variant="ghost" onClick={() => transition(row, 'cancel')}>
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Scheduling' }, { label: 'Course offerings' }]}
        title="Course offerings"
        description="Choose courses to run in a term, or generate offerings from each batch’s curriculum."
        actions={
          <>
            <Button variant="secondary" disabled={!termId} onClick={() => setDrawer({ kind: 'generate' })}>
              <WandSparkles className="size-4" />
              Generate from curricula
            </Button>
            <Button disabled={!termId} onClick={() => setDrawer({ kind: 'manual' })}>
              <Plus className="size-4" />
              Add offering
            </Button>
          </>
        }
      />
      <section className="mt-5 overflow-hidden rounded-lg border border-ink-200 bg-white shadow-xs">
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
            options={terms.map((term) => ({ value: String(term.id), label: `${term.code} · ${term.name}` }))}
            allLabel="Select term"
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
            options={['planned', 'open', 'closed', 'cancelled'].map((value) => ({ value, label: value }))}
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
    </div>
  );
}
