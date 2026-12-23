import { useState } from 'react';
import { toast } from 'sonner';
import { MonitorSmartphone } from 'lucide-react';
import { endSession, useAccessMutation, useLiveSessions } from '@/features/access/api';
import { ago } from '@/features/access/words';
import { Device, PersonCell } from '@/features/access/components/AccessUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, ConfirmDialog, EmptyState, PageHeader, SearchInput, SegmentedControl, TableToolbar } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDateTime } from '@/shared/lib/format';

const PORTAL = { admin: 'Admin', teacher: 'Teacher', student: 'Student' };

/** A-964 Sessions — everyone signed in right now, refreshed each minute (SE9). */
export default function AccessSessionsPage() {
  useDocumentTitle('Sessions');
  const { data: me } = useMe();
  const [q, setQ] = useState(''); const [portal, setPortal] = useState(''); const [ending, setEnding] = useState(null);
  const query = useLiveSessions({ q, portal });
  const end = useAccessMutation(endSession);
  const { sessions = [], idleMinutes = {}, absoluteHours } = query.data ?? {};
  const people = new Set(sessions.map((row) => row.userId)).size;
  return (
    <div>
      <PageHeader title="Sessions" description={query.data ? `${people} ${people === 1 ? 'person' : 'people'} signed in on ${sessions.length} ${sessions.length === 1 ? 'device' : 'devices'}. A session ends by itself after ${idleMinutes.admin} idle minutes in the admin portal, ${idleMinutes.student} in the others, and always after ${absoluteHours} hours.` : 'Everyone signed in right now.'} />
      <TableCard>
        <TableToolbar actions={<SegmentedControl label="Portal" size="sm" value={portal} onChange={setPortal} items={[{ value: '', label: 'All' }, ...Object.entries(PORTAL).map(([value, label]) => ({ value, label }))]} />}><SearchInput value={q} onChange={setQ} placeholder="Name, username or IP" /></TableToolbar>
        <DataTable caption="Live sessions" rows={query.data?.sessions} loading={query.isLoading} error={query.error} onRetry={query.refetch} paginate defaultPageSize={20}
          columns={[
            { key: 'fullName', header: 'Person', cell: (row) => <PersonCell id={hasPermission(me, 'access.users.view') ? row.userId : null} name={row.fullName} detail={row.username} /> },
            { key: 'portal', header: 'Portal', cell: (row) => PORTAL[row.portal] },
            { key: 'device', header: 'Device', priority: 1, cell: (row) => <Device agent={row.userAgent} ip={row.ip} /> },
            { key: 'createdAt', header: 'Signed in', cell: (row) => <span className="text-[13px]" title={formatDateTime(row.createdAt)}>{ago(row.createdAt)}</span> },
            { key: 'lastSeenAt', header: 'Last active', cell: (row) => <span className="text-[13px]">{ago(row.lastSeenAt)}</span> },
            { key: 'end', header: '', align: 'right', cell: (row) => (row.isCurrent ? <Badge intent="success">This is you</Badge> : hasPermission(me, 'access.sessions.delete') && <Button size="sm" variant="secondary" onClick={() => setEnding(row)}>End</Button>) },
          ]}
          empty={<EmptyState icon={MonitorSmartphone} title="Nobody matches" description="Clear the search to see every session." />} />
      </TableCard>
      <ConfirmDialog open={Boolean(ending)} onOpenChange={() => setEnding(null)} title={`Sign out ${ending?.fullName}?`} description="Work they have not saved on that device is lost. They can sign in again; to keep them out, disable the account." confirmLabel="End session" loading={end.isPending}
        onConfirm={() => end.mutate(ending.id, { onSuccess: () => { setEnding(null); toast.success('Session ended'); }, onError: (error) => { setEnding(null); toast.error(error.message); } })} />
    </div>
  );
}
