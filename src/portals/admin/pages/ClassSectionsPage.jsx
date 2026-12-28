import { LockNote } from '@/features/academic/components/LockNote';
import { canEditSections } from '@/features/academic/termStage';
import { defaultTerm } from '@/features/registration/components/RegistrationUi';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Ban, Plus, Trash2, UserRoundCog } from 'lucide-react';
import { get } from '@/shared/api/httpClient';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import {
  useAdminClassSections,
  useAdminOfferings,
  useLookupDepartments,
  useSchedulingMutations,
  useTermLookup,
} from '@/features/academic/queries';
import { Button, PageHeader, StatusBadge } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';
import { filterChipLabel } from '@/shared/lib/format';

function SectionForm({ termId, onSave }) {
  const { data } = useAdminOfferings({ page: 1, pageSize: 100, sort: 'course', 'filter[termId]': String(termId) });
  return (
    <form
      id="section-form"
      onSubmit={async (event) => {
        event.preventDefault();
        const raw = Object.fromEntries(new FormData(event.currentTarget));
        const body = {
          ...raw,
          courseOfferingId: Number(raw.courseOfferingId),
          maxSeats: Number(raw.maxSeats),
          delivery: raw.delivery,
        };
        try {
          await onSave(body);
        } catch (error) {
          toast.error(error.message);
        }
      }}
      className="space-y-4"
    >
      <Field label="Course offering" required>
        {(props) => (
          <Select {...props} name="courseOfferingId" required defaultValue="">
            <option value="">Choose an offering…</option>
            {(data?.items ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.courseCode} · {item.courseTitle}
                {item.batchCode ? ` · ${item.batchCode}` : ''}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Section code" required>
          {(props) => <Input {...props} name="code" required placeholder="A" />}
        </Field>
        <Field label="Maximum seats" required>
          {(props) => <Input {...props} name="maxSeats" type="number" min="1" max="500" required defaultValue="40" />}
        </Field>
      </div>
      <Field label="Delivery" required>
        {(props) => (
          <Select {...props} name="delivery">
            <option value="onsite">On site</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </Select>
        )}
      </Field>
    </form>
  );
}
export default function ClassSectionsPage() {
  useDocumentTitle('Class sections — Admin');
  const [params, update, activeFilters] = useListParams({
    page: 1,
    pageSize: 10,
    search: '',
    sort: 'course',
    'filter[termId]': '',
    'filter[department]': '',
    'filter[instructorId]': '',
    'filter[unassignedOnly]': '',
  });
  const { data: terms = [] } = useTermLookup();
  // Opens on the current term; picking another one is kept in the URL.
  const termId = params['filter[termId]'] || defaultTerm(terms);
  const term = terms.find((item) => String(item.id) === String(termId));
  const unlocked = canEditSections(term);
  const sections = useAdminClassSections({ ...params, 'filter[termId]': termId });
  const chipDisplays = { 'filter[termId]': terms.find((term) => String(term.id) === String(params['filter[termId]']))?.code };
  const { data: departments = [] } = useLookupDepartments();
  const mutations = useSchedulingMutations();
  const [open, setOpen] = useState(false);
  const [assignSection, setAssignSection] = useState(null);
  const [instructorId, setInstructorId] = useState('');
  const instructors = useQuery({
    queryKey: ['admin', 'academic', 'faculty-instructors'],
    queryFn: ({ signal }) => get('admin/academic/class-sections/lookups/instructors', undefined, signal).then((r) => r.data),
  });
  const save = async (body) => {
    await mutations.createSection.mutateAsync(body);
    toast.success('Class section created');
    setOpen(false);
  };
  // S10/S13: a section goes live when its offering opens; cancelling frees its slots (refused with registered students).
  const [cancelling, setCancelling] = useState(null);
  const cancelSection = async () => {
    try { await mutations.cancelSection.mutateAsync(cancelling.id); toast.success(`${cancelling.courseCode} ${cancelling.code} cancelled`); } catch (error) { toast.error(error.message); }
    setCancelling(null);
  };
  const removeSection = async (row) => {
    try { await mutations.deleteSection.mutateAsync(row.id); toast.success(`${row.courseCode} ${row.code} deleted`); } catch (error) { toast.error(error.message); }
  };

  const columns = [
    {
      key: 'course',
      header: 'Course',
      sortKey: 'course',
      cell: (row) => <span className="block"><span className="font-medium text-ink-900">{row.courseTitle}</span><span className="block text-xs text-ink-500">{row.courseCode}, section {row.code}</span></span>,
    },
    {
      key: 'batch',
      header: 'Batch',
      cell: (row) => (row.batchCode ? `${row.batchCode} · ${row.batchSectionCode}` : row.offeredForBatchCode ? `${row.offeredForBatchCode} · whole batch` : 'Open to all'),
    },
    {
      key: 'instructor',
      header: 'Teacher',
      cell: (row) => (row.instructorEmployeeId ? row.instructorName ?? `Employee #${row.instructorEmployeeId}` : <span className="text-warning-700">Not chosen</span>),
    },
    { key: 'seats', header: 'Seats', sortKey: 'seats', align: 'right', cell: (row) => `${row.enrolledCount} / ${row.maxSeats}` },
    { key: 'schedule', header: 'Schedule', cell: (row) => (
      <div className="min-w-0 text-[13px]">
        <p className={row.schedule ? 'text-ink-800' : 'text-warning-700'}>{row.schedule ? row.schedule.split(/,\s*/).map((slot) => <span key={slot} className="block">{slot}</span>) : 'Not scheduled'}</p>
        <p className={`text-xs ${row.underScheduled ? 'text-warning-700' : 'text-ink-500'}`}>{row.scheduledHours} of {row.requiredContactHours} h a week</p>
      </div>
    ) },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  // A planned section takes no registrations until its offering opens (docs/01 §6.2).
  const rowActions = (row) => row.status !== 'cancelled' && [
    unlocked && { can: 'academic.class-sections.update', label: row.instructorEmployeeId ? 'Change the teacher' : 'Choose a teacher', icon: UserRoundCog, onSelect: () => { setAssignSection(row); setInstructorId(row.instructorEmployeeId ? String(row.instructorEmployeeId) : ''); } },
    !row.enrolledCount && { can: 'academic.class-sections.update', label: 'Cancel the section', icon: Ban, danger: true, onSelect: () => setCancelling(row) },
    row.status === 'planned' && !row.slotCount && !row.enrolledCount && { can: 'academic.class-sections.delete', label: 'Delete', icon: Trash2, danger: true, onSelect: () => removeSection(row) },
  ].filter(Boolean);
  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Scheduling' }, { label: 'Class sections' }]}
        title="Class sections"
        actions={
          unlocked ? <Button can="academic.class-sections.create" onClick={() => setOpen(true)}><Plus className="size-4" />Add class section</Button> : <LockNote term={term} />
        }
      />
      <section className="overflow-hidden rounded-2xl border border-ink-200 bg-white">
        <TableToolbar
          chips={activeFilters.map((key) => ({ key, label: filterChipLabel(key, params[key], chipDisplays), onRemove: () => update({ [key]: '' }) }))}
          onClearAll={() =>
            update({
              search: '',
              'filter[termId]': '',
              'filter[department]': '',
              'filter[instructorId]': '',
              'filter[unassignedOnly]': '',
            })
          }
        >
          <FilterSelect
            label="Term"
            value={termId}
            onChange={(value) => update({ 'filter[termId]': value, page: 1 })}
            required
            options={terms.map((term) => ({ value: String(term.id), label: term.code }))}
          />
          <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Search course or section…" />
          <FilterSelect
            label="Department"
            value={params['filter[department]']}
            onChange={(value) => update({ 'filter[department]': value })}
            options={departments.map((item) => ({ value: item.code, label: item.label }))}
          />
          <FilterSelect
            label="Teacher"
            value={params['filter[unassignedOnly]']}
            onChange={(value) => update({ 'filter[unassignedOnly]': value })}
            options={[{ value: 'true', label: 'Without a teacher' }]}
          />
        </TableToolbar>
        {!termId ? (
          <p className="p-8 text-center text-sm text-ink-500">Select a term to view its class sections.</p>
        ) : (
          <>
            <DataTable
              caption="Class sections"
              columns={columns}
              rows={sections.data?.items}
              loading={sections.isLoading}
              error={sections.error}
              onRetry={sections.refetch}
              sort={params.sort}
              onSort={(sort) => update({ sort })}
              rowActions={rowActions}
            />
            <TablePagination
              meta={sections.data?.meta}
              onPageChange={(page) => update({ page })}
              onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })}
            />
          </>
        )}
      </section>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Add class section"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="section-form" loading={mutations.createSection.isPending}>
              Create section
            </Button>
          </div>
        )}
      >
        {open && <SectionForm termId={termId} onSave={save} />}
      </Drawer>
      <Drawer
        open={Boolean(assignSection)}
        onOpenChange={(value) => {
          if (!value) setAssignSection(null);
        }}
        title={assignSection?.instructorEmployeeId ? 'Change the teacher' : 'Choose a teacher'}
        description={assignSection ? `${assignSection.courseCode} ${assignSection.courseTitle}, section ${assignSection.code}` : undefined}
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button
              loading={mutations.updateSection.isPending}
              onClick={async () => {
                try {
                  await mutations.updateSection.mutateAsync({
                    id: assignSection.id,
                    body: { version: assignSection.version, instructorEmployeeId: instructorId ? Number(instructorId) : null },
                  });
                  toast.success('Teacher saved');
                  setAssignSection(null);
                } catch (error) {
                  toast.error(error.message);
                }
              }}
            >
              Save teacher
            </Button>
          </div>
        )}
      >
        {assignSection && (
          <div className="space-y-3">
            <Field label="Teacher">
              {(props) => (
                <Select {...props} value={instructorId} onChange={(event) => setInstructorId(event.target.value)}>
                  <option value="">No teacher yet</option>
                  {(instructors.data ?? []).map((person) => (
                    <option value={person.id} key={person.id}>
                      {person.employeeNo} · {person.fullName} · {person.designationTitle}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {instructors.isError && (
              <p className="text-sm text-danger-700">Could not load the teachers: {instructors.error.message}</p>
            )}
          </div>
        )}
      </Drawer>
      <ConfirmDialog open={Boolean(cancelling)} onOpenChange={(value) => !value && setCancelling(null)} title={`Cancel ${cancelling?.courseCode} ${cancelling?.code}?`}
        description="Its timetable slots are freed. This cannot be undone." confirmLabel="Cancel section" onConfirm={cancelSection} />
    </div>
  );
}
