import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, CircleDashed, ClipboardCheck, KeyRound, Lock, MinusCircle, UserPlus } from 'lucide-react';
import { useHrMutation, useOnboarding, useOnboardingDetail } from '@/features/hr/queries';
import { activateEmployee, updateOnboardingTask } from '@/features/hr/api';
import { ActionDialog, Avatar, Progress, today } from '@/features/hr/components/HrUi';
import { Badge, Button, Card, Drawer, EmptyState, PageHeader, SegmentedControl, Skeleton, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, plural } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

/** A-706 Onboarding — docs/13 §11.0 (design ref 05: "Day N", % ready, blocked items). HR4 gate. */
/** Someone who starts next week has not joined yet. */
const joinWord = (date) => (String(date).slice(0, 10) > today() ? 'joins' : 'joined');

export default function HrOnboardingPage() {
  useDocumentTitle('Onboarding');
  const board = useOnboarding();
  const [view, setView] = useState('open');
  const [openId, setOpenId] = useState(null);
  const rows = (board.data ?? []).filter((row) => (view === 'open' ? row.status !== 'completed' || row.employeeStatus === 'onboarding' : true));
  return (
    <div className="space-y-6">
      <PageHeader title="Onboarding"
        actions={<><SegmentedControl label="Show" size="sm" value={view} onChange={setView} items={[{ value: 'open', label: 'In progress' }, { value: 'all', label: 'All' }]} /><Button can="hr.employees.create" asChild><Link to="/admin/hr/employees/new"><UserPlus className="size-4" />New employee</Link></Button></>} />
      {board.isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((key) => <Skeleton key={key} className="h-52 rounded-2xl" />)}</div>
        : rows.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((row) => {
              const done = Number(row.doneCount);
              const pct = (done / Math.max(1, row.taskCount)) * 100;
              return (
                <Card key={row.checklistId} as="button" type="button" interactive onClick={() => setOpenId(row.employeeId)} className="p-5 text-left focus-visible:shadow-focus focus-visible:outline-none">
                  <div className="flex items-start gap-3">
                    <Avatar name={row.fullName} />
                    <div className="min-w-0 flex-1"><p className="truncate font-medium text-ink-900">{row.fullName}</p><p className="truncate text-[12.5px] text-ink-500">{row.designationTitle} · {row.departmentName}</p></div>
                    <StatusBadge status={row.employeeStatus} />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between">
                    <p className="font-display text-2xl font-semibold text-ink-900">{row.day >= 0 ? `Day ${row.day}` : `Joins in ${-row.day} d`}</p>
                    <p className="text-[12.5px] text-ink-500">{joinWord(row.joiningDate)} {formatDate(row.joiningDate)}</p>
                  </div>
                  <div className="mt-3"><Progress value={pct} label={`${done} of ${row.taskCount} done`} /></div>
                  <p className={cn('mt-3 flex items-center gap-1.5 text-[12.5px]', Number(row.gateOpenItems) ? 'text-warning-700' : 'text-success-700')}>
                    {Number(row.gateOpenItems) ? <><Lock className="size-3.5" aria-hidden="true" />{plural(row.gateOpenItems, 'joining item')} to finish before activation</> : row.userId ? <><CheckCircle2 className="size-3.5" aria-hidden="true" />Portal account active</> : <><KeyRound className="size-3.5" aria-hidden="true" />Ready to activate</>}
                  </p>
                </Card>
              );
            })}
          </div>
        ) : <EmptyState icon={ClipboardCheck} title="No one is onboarding" description="New employees and hires from Recruitment appear here with their joining checklist." />}
      <ChecklistDrawer employeeId={openId} summary={(board.data ?? []).find((row) => row.employeeId === openId)} onClose={() => setOpenId(null)} />
    </div>
  );
}

function ChecklistDrawer({ employeeId, summary, onClose }) {
  const detail = useOnboardingDetail(employeeId);
  const update = useHrMutation(({ id, ...body }) => updateOnboardingTask(id, body));
  const activate = useHrMutation(() => activateEmployee(employeeId));
  const [account, setAccount] = useState(null);
  const gate = summary?.gate ?? [];
  const tasks = detail.data?.tasks ?? [];
  const gateOpen = gate.every((code) => tasks.find((task) => task.taskCode === code)?.status === 'completed');
  const setTask = (task, status) => update.mutate({ id: task.id, status, version: task.version }, { onError: (error) => toast.error(error.message) });
  return (
    <Drawer open={Boolean(employeeId)} onOpenChange={(value) => !value && onClose()} title={summary?.fullName ?? 'Onboarding'} size="preview" formTitle="Joining checklist"
      description={summary ? `${summary.employeeNo} · ${summary.designationTitle} · ${joinWord(summary.joiningDate)} ${formatDate(summary.joiningDate)}` : undefined}
      footer={({ requestClose }) => <div className="flex gap-2"><Button variant="secondary" onClick={requestClose}>Close</Button>
        {summary && !summary.userId && <Button disabled={!gateOpen} loading={activate.isPending} onClick={() => activate.mutate(undefined, { onSuccess: setAccount, onError: (error) => toast.error(error.message) })}><KeyRound className="size-4" />Activate account</Button>}</div>}>
      {detail.isLoading ? <Skeleton className="h-72 rounded-xl" /> : (
        <ul className="divide-y divide-ink-100">
          {tasks.map((task) => {
            const required = gate.includes(task.taskCode);
            const Icon = task.status === 'completed' ? CheckCircle2 : task.status === 'skipped' ? MinusCircle : CircleDashed;
            return (
              <li key={task.id} className="flex flex-wrap items-center gap-3 py-3">
                <Icon className={cn('size-5 shrink-0', task.status === 'completed' ? 'text-success-700' : task.status === 'skipped' ? 'text-ink-400' : 'text-ink-300')} aria-hidden="true" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-ink-900">{task.title}</span>
                  <span className="block text-[12px] text-ink-500">{task.status === 'completed' && task.completedAt ? `Done ${formatDate(task.completedAt)}` : task.status === 'skipped' ? 'Skipped' : 'Pending'}</span></span>
                {required && <Badge intent="warning">Required to activate</Badge>}
                {task.status === 'pending' ? (
                  <span className="flex gap-1">{!required && <Button can="hr.onboarding.update" size="sm" variant="ghost" onClick={() => setTask(task, 'skipped')}>Skip</Button>}<Button can="hr.onboarding.update" size="sm" variant="soft" onClick={() => setTask(task, 'completed')}>Mark done</Button></span>
                ) : <Button can="hr.onboarding.update" size="sm" variant="ghost" onClick={() => setTask(task, 'pending')}>Undo</Button>}
              </li>
            );
          })}
        </ul>
      )}
      <ActionDialog open={Boolean(account)} onOpenChange={(value) => !value && setAccount(null)} title="Portal account created"
        description="Give these to the employee in person. The password is shown only once."
        footer={<Button onClick={() => setAccount(null)}>Done</Button>}>
        {account && <dl className="space-y-2 rounded-xl bg-ink-50 p-4 text-sm"><div className="flex justify-between"><dt className="text-ink-500">Sign-in</dt><dd className="font-mono font-semibold">{account.username}</dd></div><div className="flex justify-between"><dt className="text-ink-500">Temporary password</dt><dd className="font-mono font-semibold">{account.initialPassword}</dd></div></dl>}
      </ActionDialog>
    </Drawer>
  );
}
