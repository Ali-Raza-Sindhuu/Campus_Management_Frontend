import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useParams, useRoutes } from 'react-router-dom';
import { BookOpen, ClipboardCheck, LogOut, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { useLogin, useLogout, useMe } from '@/features/identity/queries';
import { get, post, request } from '@/shared/api/httpClient';
import { Button, ErrorState, Field, Input, Select } from '@/shared/ui';

function Guard({ children }) {
  const me = useMe();
  const location = useLocation();
  if (me.isPending) return <div className="p-12 text-center">Loading teacher portal…</div>;
  if (me.isError) {
    if (me.error.status === 401) return <Navigate to={`/teacher/login?next=${encodeURIComponent(location.pathname)}`} replace />;
    return (
      <div className="p-8">
        <ErrorState error={me.error} onRetry={me.refetch} />
      </div>
    );
  }
  if (!me.data.portals.includes('teacher')) return <Navigate to="/teacher/login?denied=1" replace />;
  if (me.data.user.mustChangePassword) return <Navigate to="/admin/change-password" replace />;
  return children;
}
function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const me = useMe();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const next = new URLSearchParams(location.search).get('next')?.startsWith('/teacher')
    ? new URLSearchParams(location.search).get('next')
    : '/teacher';
  if (me.data?.portals?.includes('teacher')) return <Navigate to={next} replace />;
  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = await login.mutateAsync({ identifier, password, portal: 'teacher' });
      navigate(result.user.mustChangePassword ? '/admin/change-password' : next, { replace: true });
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-50 p-5">
      <div className="w-full max-w-md rounded-2xl border border-ink-200 bg-white p-7">
        <h1 className="font-display text-[22px] font-semibold">Teacher sign in</h1>
        <p className="mt-2 text-sm text-ink-500">Use your employee number or official email.</p>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <Field label="Employee number or email">
            <Input autoComplete="username" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
          </Field>
          <Field label="Password">
            <Input
              autoComplete="current-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Button className="w-full" type="submit" loading={login.isPending}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
function Shell() {
  const logout = useLogout();
  return (
    <div className="min-h-screen bg-ink-50 md:grid md:grid-cols-[240px_1fr]">
      <aside className="bg-ink-950 p-5 text-white">
        <a href="/teacher" className="font-display text-lg font-semibold">
          Northbridge · Faculty
        </a>
        <nav className="mt-6 flex gap-2 overflow-auto md:flex-col">
          {[
            ['My sections', '/teacher', BookOpen],
            ['Leave', '/teacher/leave', ClipboardCheck],
            ['Profile', '/teacher/profile', UserRound],
          ].map(([label, to, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/teacher'}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-white/15' : 'text-ink-300 hover:bg-white/10'}`
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Button variant="ghost" className="mt-6 text-white" onClick={() => logout.mutate()}>
          <LogOut className="size-4" />
          Sign out
        </Button>
      </aside>
      <main className="portal-main p-4 text-sm sm:p-7 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
}
function Sections() {
  const q = useQuery({
    queryKey: ['teacher', 'sections'],
    queryFn: ({ signal }) => get('teacher/sections', undefined, signal).then((x) => x.data),
  });
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[22px] font-semibold">My sections</h1>
        <p className="mt-1 text-sm text-ink-500">Courses assigned to your employee record.</p>
      </header>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(q.data ?? []).map((s) => (
            <a
              key={s.id}
              href={`/teacher/sections/${s.id}`}
              className="rounded-xl border border-ink-200 bg-white p-5 shadow-card hover:border-brand-300"
            >
              <p className="font-mono text-xs text-brand-700">
                {s.courseCode} · {s.code}
              </p>
              <h2 className="mt-2 font-semibold">{s.courseTitle}</h2>
              <p className="mt-1 text-sm text-ink-500">
                {s.termName} · {s.enrolledCount} students
              </p>
              <p className="mt-3 text-xs">
                Components published: {s.publishedComponents}/{s.componentCount} · Results: {s.resultStatus ?? 'draft'}
              </p>
            </a>
          ))}
        </div>
      )}
      {!q.isLoading && !q.data?.length && (
        <p className="rounded-lg bg-white p-6 text-ink-500">
          No course sections are assigned yet. Ask HR or your department to link your employee record to a section.
        </p>
      )}
    </div>
  );
}
function Section() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [componentId, setComponentId] = useState('');
  const [schemeComponents, setSchemeComponents] = useState(null);
  const [marks, setMarks] = useState(null);
  const q = useQuery({
    queryKey: ['teacher', 'section', id],
    queryFn: ({ signal }) => get(`teacher/sections/${id}/assessments`, undefined, signal).then((x) => x.data),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['teacher', 'section', id] });
  const saveScheme = useMutation({
    mutationFn: (body) => request(`teacher/sections/${id}/assessment-scheme`, { method: 'PUT', body }),
    onSuccess: () => {
      toast.success('Assessment scheme saved');
      refresh();
    },
  });
  const lock = useMutation({
    mutationFn: () => post(`teacher/sections/${id}/assessment-scheme/lock`),
    onSuccess: () => {
      toast.success('Scheme locked');
      refresh();
    },
  });
  const saveMarks = useMutation({
    mutationFn: ({ componentId, marks }) =>
      request(`teacher/components/${componentId}/marks`, { method: 'PUT', body: { marks } }),
    onSuccess: () => {
      toast.success('Marks saved');
      qc.invalidateQueries({ queryKey: ['teacher', 'marks', componentId] });
    },
  });
  const submit = useMutation({
    mutationFn: () => post(`teacher/sections/${id}/results/submit`),
    onSuccess: () => {
      toast.success('Results submitted to HOD');
      refresh();
    },
  });
  const selected = (q.data?.scheme?.components ?? []).find((c) => String(c.id) === componentId);
  const mq = useQuery({
    queryKey: ['teacher', 'marks', componentId],
    queryFn: ({ signal }) => get(`teacher/components/${componentId}/marks`, undefined, signal).then((x) => x.data),
    enabled: Boolean(componentId),
  });
  if (q.isLoading) return <p>Loading section…</p>;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const scheme = q.data.scheme;
  const components = schemeComponents ?? scheme?.components ?? [];
  const roster = q.data.roster ?? [];
  return (
    <div className="space-y-5">
      <header>
        <a href="/teacher" className="text-sm text-brand-700">
          ← My sections
        </a>
        <h1 className="mt-2 text-[22px] font-semibold">Section {id} · Gradebook</h1>
        <p className="text-sm text-ink-500">{roster.length} enrolled students</p>
      </header>
      <section className="rounded-xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Assessment scheme</h2>
          <span className="text-sm">{scheme?.status ?? 'draft'}</span>
        </div>
        {scheme?.status !== 'locked' && (
          <>
            <div className="mt-4 space-y-2">
              {components.map((c, index) => (
                <div className="grid gap-2 sm:grid-cols-4" key={c.id ?? index}>
                  <Input
                    placeholder="Name"
                    value={c.name}
                    onChange={(e) =>
                      setSchemeComponents(components.map((item, i) => (i === index ? { ...item, name: e.target.value } : item)))
                    }
                  />
                  <Select
                    value={c.componentType}
                    onChange={(e) =>
                      setSchemeComponents(
                        components.map((item, i) => (i === index ? { ...item, componentType: e.target.value } : item)),
                      )
                    }
                  >
                    {['quiz', 'assignment', 'midterm', 'final', 'project', 'lab', 'presentation'].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Total marks"
                    value={c.totalMarks}
                    onChange={(e) =>
                      setSchemeComponents(
                        components.map((item, i) => (i === index ? { ...item, totalMarks: Number(e.target.value) } : item)),
                      )
                    }
                  />
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    placeholder="Weight %"
                    value={c.weightPercent}
                    onChange={(e) =>
                      setSchemeComponents(
                        components.map((item, i) => (i === index ? { ...item, weightPercent: Number(e.target.value) } : item)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Button
                variant="secondary"
                onClick={() =>
                  setSchemeComponents([...components, { name: '', componentType: 'quiz', totalMarks: 10, weightPercent: 0 }])
                }
              >
                Add component
              </Button>
              <Button onClick={() => saveScheme.mutate({ version: scheme?.version, components })}>
                Save scheme · {components.reduce((sum, c) => sum + Number(c.weightPercent || 0), 0)}%
              </Button>
              {scheme && (
                <Button variant="secondary" onClick={() => lock.mutate()}>
                  Lock scheme
                </Button>
              )}
            </div>
          </>
        )}
        {scheme?.status === 'locked' && (
          <div className="mt-3 flex flex-wrap gap-3">
            <Select value={componentId} onChange={(e) => setComponentId(e.target.value)}>
              <option value="">Choose component</option>
              {scheme.components.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name} · {c.weightPercent}%
                </option>
              ))}
            </Select>
          </div>
        )}
        {componentId && selected && (
          <>
            <div className="mt-4 space-y-2">
              {(marks ?? mq.data?.marks ?? []).map((row) => (
                <div
                  key={row.studentEnrollmentId}
                  className="grid grid-cols-[1fr_130px_90px] items-center gap-2 border-b py-2 text-sm"
                >
                  <span>
                    {row.registrationNo} · {row.fullName}
                  </span>
                  <Input
                    type="number"
                    min="0"
                    max={selected.totalMarks}
                    value={row.isAbsent ? '' : (row.obtainedMarks ?? '')}
                    onChange={(e) =>
                      setMarks(
                        (marks ?? mq.data.marks).map((m) =>
                          m.studentEnrollmentId === row.studentEnrollmentId
                            ? { ...m, obtainedMarks: e.target.value === '' ? null : Number(e.target.value), isAbsent: false }
                            : m,
                        ),
                      )
                    }
                  />
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(row.isAbsent)}
                      onChange={(e) =>
                        setMarks(
                          (marks ?? mq.data.marks).map((m) =>
                            m.studentEnrollmentId === row.studentEnrollmentId ? { ...m, isAbsent: e.target.checked } : m,
                          ),
                        )
                      }
                    />{' '}
                    Absent
                  </label>
                </div>
              ))}
            </div>
            <Button
              className="mt-3"
              onClick={() =>
                saveMarks.mutate({
                  componentId,
                  marks: (marks ?? mq.data?.marks ?? []).map((m) => ({
                    studentEnrollmentId: m.studentEnrollmentId,
                    obtainedMarks: m.obtainedMarks === null ? null : Number(m.obtainedMarks),
                    isAbsent: Boolean(m.isAbsent),
                    remarks: m.remarks ?? null,
                  })),
                })
              }
            >
              Save marks
            </Button>
          </>
        )}
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Results workflow</h2>
        <p className="my-3 text-sm text-ink-600">
          Status: {q.data.section?.resultStatus ?? 'draft'}. Lock the scheme and publish every component before submitting
          results.
        </p>
        <Button onClick={() => submit.mutate()}>Submit results to HOD</Button>
      </section>
    </div>
  );
}
function Leave() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['teacher', 'leave'],
    queryFn: ({ signal }) => get('teacher/leave-requests', undefined, signal).then((x) => x.data),
  });
  const balances = useQuery({
    queryKey: ['teacher', 'leave-balances'],
    queryFn: ({ signal }) => get('teacher/leave-balances', undefined, signal).then((x) => x.data),
  });
  const submit = useMutation({
    mutationFn: (body) => post('teacher/leave-requests', body),
    onSuccess: () => {
      toast.success('Leave request submitted');
      qc.invalidateQueries({ queryKey: ['teacher', 'leave'] });
    },
  });
  const [form, setForm] = useState({ leaveTypeId: '', fromDate: '', toDate: '', days: '', reason: '' });
  return (
    <div className="space-y-5">
      <h1 className="text-[22px] font-semibold">Leave</h1>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Current balances</h2>
        <div className="mt-3 flex flex-wrap gap-4">
          {(balances.data ?? []).map((b) => (
            <span key={b.code}>
              {b.name}: {b.available} / {b.entitledDays} days
            </span>
          ))}
        </div>
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Request leave</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <Field label="Leave type">
            <Select value={form.leaveTypeId} onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })}>
              <option value="">Choose</option>
              {(balances.data ?? []).map((b) => (
                <option value={b.leaveTypeId} key={b.code}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          {[
            ['fromDate', 'From'],
            ['toDate', 'To'],
            ['days', 'Days'],
            ['reason', 'Reason'],
          ].map(([key, label]) => (
            <Field key={key} label={label}>
              <Input
                type={key.includes('Date') ? 'date' : key === 'days' ? 'number' : 'text'}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </Field>
          ))}
        </div>
        <Button
          className="mt-3"
          onClick={() => submit.mutate({ ...form, leaveTypeId: Number(form.leaveTypeId), days: Number(form.days) })}
        >
          Submit request
        </Button>
      </section>
      <section className="rounded-xl border bg-white p-5">
        {(q.data ?? []).map((row) => (
          <p className="border-b py-2" key={row.id}>
            {row.leaveType} · {row.fromDate}–{row.toDate} · {row.days} days · {row.status}
          </p>
        ))}
      </section>
    </div>
  );
}
export default function TeacherPortal() {
  return useRoutes([
    { path: 'login', element: <Login /> },
    {
      element: (
        <Guard>
          <Shell />
        </Guard>
      ),
      children: [
        { index: true, element: <Sections /> },
        { path: 'sections/:id', element: <Section /> },
        { path: 'leave', element: <Leave /> },
        { path: 'profile', element: <Sections /> },
      ],
    },
  ]);
}
