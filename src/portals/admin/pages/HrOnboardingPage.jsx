import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { get, request } from '@/shared/api/httpClient';
import { Button, EmptyState, PageHeader, StatusBadge } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

export default function HrOnboardingPage() {
  useDocumentTitle('Onboarding — Admin');
  const [employeeId, setEmployeeId] = useState('');
  const [notes, setNotes] = useState({});
  const client = useQueryClient();
  const list = useQuery({
    queryKey: ['hr', 'onboarding'],
    queryFn: ({ signal }) => get('admin/hr/onboarding', undefined, signal).then((r) => r.data),
  });
  const detail = useQuery({
    queryKey: ['hr', 'onboarding', employeeId],
    queryFn: ({ signal }) => get(`admin/hr/onboarding/${employeeId}`, undefined, signal).then((r) => r.data),
    enabled: Boolean(employeeId),
  });
  const update = useMutation({
    mutationFn: ({ taskId, body }) => request(`admin/hr/onboarding/tasks/${taskId}`, { method: 'PATCH', body }),
    onSuccess: () => {
      toast.success('Onboarding task saved');
      client.invalidateQueries({ queryKey: ['hr', 'onboarding'] });
      client.invalidateQueries({ queryKey: ['hr', 'onboarding', employeeId] });
    },
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Onboarding" description="Track new employee setup from account creation through orientation." />
      {list.isError && (
        <EmptyState
          title="Could not load onboarding"
          description={list.error.message}
          action={<Button onClick={() => list.refetch()}>Try again</Button>}
        />
      )}
      <section className="overflow-hidden rounded-xl border border-ink-200 bg-white">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold">New hires</h2>
        </div>
        {(list.data ?? []).map((person) => {
          const percent = person.taskCount ? Math.round((Number(person.doneCount) / Number(person.taskCount)) * 100) : 0;
          return (
            <div key={person.employeeId} className="grid gap-3 border-b p-4 md:grid-cols-[1fr_180px_180px_auto] md:items-center">
              <div>
                <Link to={`/admin/hr/employees/${person.employeeId}`} className="font-semibold text-brand-700 hover:underline">
                  {person.employeeNo} · {person.fullName}
                </Link>
                <p className="text-sm text-ink-500">
                  {person.departmentName} · {person.designationTitle} · joins {person.joiningDate}
                </p>
              </div>
              <StatusBadge status={person.status} />
              <div>
                <div className="flex justify-between text-xs">
                  <span>Checklist</span>
                  <span>
                    {person.doneCount}/{person.taskCount}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${percent}%` }} />
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setEmployeeId(String(person.employeeId))}>
                View tasks
              </Button>
            </div>
          );
        })}
        {list.data && !list.data.length && (
          <p className="p-6 text-sm text-ink-500">
            No employee onboarding checklists yet. Create an employee record to start one.
          </p>
        )}
      </section>
      {detail.data && (
        <section className="space-y-4 rounded-xl border border-ink-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">
                {detail.data.employeeNo} · {detail.data.fullName}
              </h2>
              <p className="text-sm text-ink-500">Joining date {detail.data.joiningDate}</p>
            </div>
            <StatusBadge status={detail.data.status} />
          </div>
          {detail.data.tasks.map((task) => (
            <div key={task.id} className="grid gap-3 border-t pt-3 md:grid-cols-[1fr_160px_1fr_auto] md:items-center">
              <div>
                <p className="font-medium">{task.title}</p>
                <p className="text-xs text-ink-500">{task.taskCode}</p>
              </div>
              <StatusBadge status={task.status} />
              <input
                aria-label={`Note for ${task.title}`}
                className="h-10 rounded-md border border-ink-300 px-3 text-sm"
                placeholder="Add a note"
                value={notes[task.id] ?? task.note ?? ''}
                onChange={(event) => setNotes((current) => ({ ...current, [task.id]: event.target.value }))}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={task.status === 'completed'}
                  onClick={() =>
                    update.mutate({
                      taskId: task.id,
                      body: { status: 'completed', version: task.version, note: notes[task.id] ?? task.note ?? '' },
                    })
                  }
                >
                  Complete
                </Button>
                {task.status !== 'pending' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      update.mutate({
                        taskId: task.id,
                        body: { status: 'pending', version: task.version, note: notes[task.id] ?? task.note ?? '' },
                      })
                    }
                  >
                    Reopen
                  </Button>
                )}
                {task.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      update.mutate({
                        taskId: task.id,
                        body: { status: 'skipped', version: task.version, note: notes[task.id] ?? task.note ?? '' },
                      })
                    }
                  >
                    Skip
                  </Button>
                )}
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
