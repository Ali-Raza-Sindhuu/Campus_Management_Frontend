import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Archive, CalendarDays, DoorClosed, DoorOpen, Plus, Settings2 } from 'lucide-react';
import { useAdmissionsLookups, useCycleMutations, useCycles } from '@/features/admissions/queries';
import { useListParams } from '@/shared/hooks/useListParams';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, DateTimePicker, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input } from '@/shared/ui/Field';
import { formatDate, formatMoney, humanize, pastTense } from '@/shared/lib/format';

function CycleForm({ lookups, onSave, busy }) {
  const [form, setForm] = useState({ code: '', name: '', intakeTermId: '', opensAt: '', closesAt: '', applicationFee: '0', admissionFee: '0' });
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    await onSave({
      ...form,
      code: form.code.toUpperCase(),
      intakeTermId: Number(form.intakeTermId),
      applicationFee: Number(form.applicationFee),
      admissionFee: Number(form.admissionFee),
      opensAt: new Date(form.opensAt).toISOString(),
      closesAt: new Date(form.closesAt).toISOString(),
    });
  };
  return (
    <form id="cycle-form" onSubmit={submit} className="space-y-4">
      <Field label="Cycle code" required>
        {(props) => (
          <Input
            required
            maxLength={20}
            placeholder="FA27"
            value={form.code}
            onChange={(e) => set('code', e.target.value)}
            {...props}
          />
        )}
      </Field>
      <Field label="Cycle name" required>
        {(props) => (
          <Input
            required
            maxLength={150}
            placeholder="Fall 2027 Admissions"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            {...props}
          />
        )}
      </Field>
      <Field label="Intake term" required>
        {(props) => (
          <Select required value={form.intakeTermId} onChange={(e) => set('intakeTermId', e.target.value)} {...props}>
            <option value="">Choose academic term…</option>
            {lookups.terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.code} · {term.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="space-y-4">
        <Field label="Opens" required>
          {(props) => (
            <DateTimePicker required value={form.opensAt} onChange={(e) => set('opensAt', e.target.value)} {...props} />
          )}
        </Field>
        <Field label="Closes" required>
          {(props) => (
            <DateTimePicker required value={form.closesAt} onChange={(e) => set('closesAt', e.target.value)} {...props} />
          )}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Processing fee (PKR)" required helper="Paid with the application (PF challan)">
          {(props) => (
            <Input type="number" min="0" step="1" required value={form.applicationFee} onChange={(e) => set('applicationFee', e.target.value)} {...props} />
          )}
        </Field>
        <Field label="Admission fee (PKR)" required helper="Billed with each offer (AF challan)">
          {(props) => (
            <Input type="number" min="0" step="1" required value={form.admissionFee} onChange={(e) => set('admissionFee', e.target.value)} {...props} />
          )}
        </Field>
      </div>
      <Button type="submit" loading={busy} className="sr-only">
        Create cycle
      </Button>
    </form>
  );
}

const seatsOf = (row) => `/admin/admissions/cycles/${row.id}/seats`;

/** A-302 Cycles & seats. Cycle dates and programme availability are sourced from Academic. */
export default function AdmissionCyclesPage() {
  useDocumentTitle('Cycles & seats');
  const navigate = useNavigate();
  const [params, update] = useListParams({ page: 1, pageSize: 10, search: '', sort: '-opens', 'filter[status]': '' });
  const cycles = useCycles(params);
  const lookups = useAdmissionsLookups();
  const mutations = useCycleMutations();
  const [createOpen, setCreateOpen] = useState(false);
  const save = async (body) => {
    try {
      await mutations.create.mutateAsync(body);
      toast.success('Admission cycle created');
      setCreateOpen(false);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const setStatus = async (row, action) => {
    try {
      await mutations.transition.mutateAsync({ id: row.id, action });
      toast.success(`Cycle ${pastTense(action)}`);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const columns = [
    { key: 'name', header: 'Cycle', sortKey: 'name', cell: (row) => <Link className="block" to={seatsOf(row)}><span className="font-medium text-ink-900">{row.name}</span><span className="block text-xs text-ink-500">{row.code}, intake {row.intakeTermCode}</span></Link> },
    { key: 'dates', header: 'Applications', cell: (row) => `${formatDate(row.opensAt)} – ${formatDate(row.closesAt)}` },
    { key: 'applicationFee', header: 'Application fee', align: 'right', cell: (row) => formatMoney(row.applicationFee) },
    { key: 'admissionFee', header: 'Admission fee', align: 'right', cell: (row) => formatMoney(row.admissionFee) },
    { key: 'programCount', header: 'Programmes', align: 'right' },
    { key: 'totalSeats', header: 'Seats', align: 'right' },
    { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const rowActions = (row) => [
    { label: 'Seats and merit weights', icon: Settings2, onSelect: () => navigate(seatsOf(row)) },
    row.status === 'draft' && { can: 'admissions.cycles.update', label: 'Open for applications', icon: DoorOpen, onSelect: () => setStatus(row, 'open') },
    row.status === 'open' && { can: 'admissions.cycles.update', label: 'Close applications', icon: DoorClosed, onSelect: () => setStatus(row, 'close') },
    row.status === 'closed' && { can: 'admissions.cycles.update', label: 'Archive', icon: Archive, onSelect: () => setStatus(row, 'archive') },
  ].filter(Boolean);
  return (
    <div>
      <PageHeader
        title="Cycles & seats"
        actions={
          <Button can="admissions.cycles.create" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            Create cycle
          </Button>
        }
      />
      <TableCard>
        <TableToolbar>
          <SearchInput value={params.search} onChange={(search) => update({ search })} placeholder="Search cycle code or name…" />
          <FilterSelect
            label="Status"
            value={params['filter[status]']}
            onChange={(value) => update({ 'filter[status]': value })}
            options={['draft', 'open', 'closed', 'archived'].map((value) => ({ value, label: humanize(value) }))}
          />
        </TableToolbar>
        <DataTable
          caption="Admission cycles"
          columns={columns}
          rows={cycles.data?.items}
          loading={cycles.isLoading}
          error={cycles.error}
          onRetry={cycles.refetch}
          sort={params.sort}
          onSort={(sort) => update({ sort })}
          rowActions={rowActions}
          empty={
            <EmptyState
              icon={CalendarDays}
              title="No admission cycles"
              description="Create an intake cycle to begin admissions."
              action={
                <Button can="admissions.cycles.create" onClick={() => setCreateOpen(true)}>
                  <Plus className="size-4" />
                  Create cycle
                </Button>
              }
            />
          }
        />
        <TablePagination
          meta={cycles.data?.meta}
          onPageChange={(page) => update({ page })}
          onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })}
        />
      </TableCard>
      <Drawer
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create admission cycle"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="cycle-form" loading={mutations.create.isPending}>
              Create cycle
            </Button>
          </div>
        )}
      >
        {lookups.data && <CycleForm lookups={lookups.data} onSave={save} busy={mutations.create.isPending} />}
      </Drawer>
    </div>
  );
}
