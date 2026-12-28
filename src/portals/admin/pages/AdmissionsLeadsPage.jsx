import { useState } from 'react';
import { toast } from 'sonner';
import { Plus, UserRound, Users } from 'lucide-react';
import { useAdmissionsLookups, useLeadMutations, useLeads } from '@/features/admissions/queries';
import { useListParams } from '@/shared/hooks/useListParams';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Button, EmptyState, PageHeader, Select, StatusBadge } from '@/shared/ui';
import { DataTable, FilterSelect, SearchInput, TableCard, TablePagination, TableToolbar } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { Field, Input, Textarea } from '@/shared/ui/Field';
import { formatDate, humanize } from '@/shared/lib/format';

const statuses = ['new', 'contacted', 'interested', 'applied', 'lost'];
function LeadForm({ lookups, onSave, busy }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    programInterestId: '',
    source: 'walk_in',
    assignedTo: '',
    notes: '',
  });
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  return (
    <form
      id="lead-form"
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await onSave({
          ...form,
          programInterestId: form.programInterestId ? Number(form.programInterestId) : null,
          assignedTo: form.assignedTo ? Number(form.assignedTo) : null,
        });
      }}
    >
      <Field label="Applicant name" required>
        {(props) => <Input required maxLength={150} value={form.name} onChange={(e) => set('name', e.target.value)} {...props} />}
      </Field>
      <Field label="Email" required>
        {(props) => <Input required type="email" value={form.email} onChange={(e) => set('email', e.target.value)} {...props} />}
      </Field>
      <Field label="Phone" required>
        {(props) => <Input required value={form.phone} onChange={(e) => set('phone', e.target.value)} {...props} />}
      </Field>
      <Field label="City">
        {(props) => <Input value={form.city} onChange={(e) => set('city', e.target.value)} {...props} />}
      </Field>
      <Field label="Programme of interest">
        {(props) => (
          <Select value={form.programInterestId} onChange={(e) => set('programInterestId', e.target.value)} {...props}>
            <option value="">Not selected</option>
            {lookups.programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} · {p.name}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Source">
        {(props) => (
          <Select value={form.source} onChange={(e) => set('source', e.target.value)} {...props}>
            {['website', 'walk_in', 'fair', 'referral'].map((value) => (
              <option key={value} value={value}>
                {value.replace('_', ' ')}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Assigned to">
        {(props) => (
          <Select value={form.assignedTo} onChange={(e) => set('assignedTo', e.target.value)} {...props}>
            <option value="">Unassigned</option>
            {lookups.staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Notes">
        {(props) => (
          <Textarea rows={4} maxLength={2000} value={form.notes} onChange={(e) => set('notes', e.target.value)} {...props} />
        )}
      </Field>
      <Button type="submit" loading={busy} className="sr-only">
        Create lead
      </Button>
    </form>
  );
}

/** A-311 Lead pipeline — public inquiry records and staff follow-up share one source. */
export default function AdmissionsLeadsPage() {
  useDocumentTitle('Admissions leads');
  const [params, update] = useListParams({ page: 1, pageSize: 100, search: '', sort: '-created', 'filter[status]': '' });
  const leads = useLeads(params);
  const lookups = useAdmissionsLookups();
  const mutations = useLeadMutations();
  const [view, setView] = useState('board');
  const [open, setOpen] = useState(false);
  const updateLead = async (row, status) => {
    try {
      await mutations.update.mutateAsync({ id: row.id, body: { status, version: row.version } });
      toast.success(`${row.name} moved to ${status}`);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const create = async (body) => {
    try {
      await mutations.create.mutateAsync(body);
      toast.success('Lead created');
      setOpen(false);
    } catch (error) {
      toast.error(error.message);
    }
  };
  const columns = [
    { key: 'name', header: 'Applicant', sortKey: 'name', className: 'font-semibold' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'program', header: 'Programme', cell: (row) => (row.programCode ? `${row.programCode} · ${row.programName}` : '—') },
    { key: 'source', header: 'Source', cell: (row) => humanize(row.source) },
    { key: 'assignedTo', header: 'Assigned to', cell: (row) => row.assigneeName ?? 'Unassigned' },
    { key: 'activity', header: 'Last activity', cell: (row) => row.lastActivity ?? '—' },
    { key: 'created', header: 'Received', sortKey: 'created', cell: (row) => formatDate(row.createdAt) },
    {
      key: 'status',
      header: 'Pipeline status',
      cell: (row) => (
        <Select aria-label={`Move ${row.name} to status`} value={row.status} onChange={(e) => updateLead(row, e.target.value)}>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {humanize(status)}
            </option>
          ))}
        </Select>
      ),
    },
  ];
  const rows = leads.data?.items ?? [];
  return (
    <div>
      <PageHeader
        title="Admissions leads"
        actions={
          <Button can="admissions.leads.create" onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Add lead
          </Button>
        }
      />
      <TableCard>
        <TableToolbar
          chips={
            params['filter[status]']
              ? [
                  {
                    key: 'filter[status]',
                    label: `Status: ${humanize(params['filter[status]'])}`,
                    onRemove: () => update({ 'filter[status]': '' }),
                  },
                ]
              : []
          }
          onClearAll={() => update({ search: '', 'filter[status]': '' })}
        >
          <SearchInput
            value={params.search}
            onChange={(search) => update({ search })}
            placeholder="Search name, email or phone…"
          />
          <FilterSelect
            label="Status"
            value={params['filter[status]']}
            onChange={(value) => update({ 'filter[status]': value })}
            options={statuses.map((value) => ({ value, label: humanize(value) }))}
          />
          <div className="ml-auto flex gap-1">
            <Button size="sm" variant={view === 'board' ? 'secondary' : 'ghost'} onClick={() => setView('board')}>
              <Users className="size-4" />
              Board
            </Button>
            <Button size="sm" variant={view === 'list' ? 'secondary' : 'ghost'} onClick={() => setView('list')}>
              <UserRound className="size-4" />
              List
            </Button>
          </div>
        </TableToolbar>
        {view === 'list' ? (
          <>
            <DataTable
              caption="Admissions leads"
              columns={columns}
              rows={rows}
              loading={leads.isLoading}
              error={leads.error}
              onRetry={leads.refetch}
              sort={params.sort}
              onSort={(sort) => update({ sort })}
              empty={<EmptyState title="No leads found" description="New web inquiries will appear here." />}
            />
            <TablePagination meta={leads.data?.meta} onPageChange={(page) => update({ page })} />
          </>
        ) : leads.error ? (
          <div className="p-6 text-danger-700">{leads.error.message}</div>
        ) : (
          <div className="grid min-h-72 grid-flow-col auto-cols-[minmax(182px,1fr)] gap-3 overflow-x-auto p-3">
            {statuses.map((status) => (
              <section key={status} className="rounded-xl bg-ink-50 p-2.5">
                <h2 className="mb-3 flex items-center justify-between text-sm font-semibold">
                  <StatusBadge status={status} />
                  <span className="text-[13px] font-medium tabular-nums text-ink-500">{rows.filter((row) => row.status === status).length}</span>
                </h2>
                <div className="space-y-2">
                  {rows
                    .filter((row) => row.status === status)
                    .map((row) => (
                      <article key={row.id} className="rounded-lg border border-ink-200 bg-white p-3 transition hover:border-ink-400">
                        <p className="font-semibold text-ink-900">{row.name}</p>
                        <p className="mt-1 truncate text-xs text-ink-500" title={row.email}>{row.email}</p>
                        <p className="mt-1 text-xs text-ink-500">
                          {row.programCode ?? 'No programme'}, {humanize(row.source).toLowerCase()}
                        </p>
                        {row.lastActivity && <p className="mt-1 text-xs text-ink-500">{row.lastActivity}</p>}
                        <Select
                          aria-label={`Move ${row.name} from ${status}`}
                          className="mt-2.5 h-8 text-[13px]"
                          value={status}
                          onChange={(e) => updateLead(row, e.target.value)}
                        >
                          {statuses.map((next) => (
                            <option key={next} value={next}>
                              {humanize(next)}
                            </option>
                          ))}
                        </Select>
                      </article>
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </TableCard>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Add admissions lead"
        footer={({ requestClose }) => (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={requestClose}>
              Cancel
            </Button>
            <Button type="submit" form="lead-form" loading={mutations.create.isPending}>
              Create lead
            </Button>
          </div>
        )}
      >
        {lookups.data && <LeadForm lookups={lookups.data} onSave={create} busy={mutations.create.isPending} />}
      </Drawer>
    </div>
  );
}
