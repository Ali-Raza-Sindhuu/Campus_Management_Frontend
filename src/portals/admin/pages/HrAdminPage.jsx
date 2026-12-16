import { useState } from 'react';
import { BriefcaseBusiness, CalendarOff, UserRound, Users } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { get, post, request } from '@/shared/api/httpClient';
import { Button, EmptyState, PageHeader, Select, StatusBadge, usePrompt } from '@/shared/ui';
import { Field, Input } from '@/shared/ui/Field';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatNumber } from '@/shared/lib/format';
import { Ring } from '../components/Vivid';
import {
  FocusCard, Masthead, MetricRow, OverviewGrid, OverviewPage, OverviewSkeleton, RankedPanel,
} from '../components/ModuleOverview';

/** The focus of the HR overview: how the headcount splits between teaching and support staff. */
function HeadcountFocus({ headcount, faculty, staff }) {
  const share = headcount > 0 ? faculty / headcount : 0;
  return (
    <FocusCard>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">Headcount</span>
        <span className="font-mono text-xs text-ink-500">{formatNumber(headcount)} people</span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Ring value={share} size={88} stroke={8} className="text-brand-600" trackClassName="text-ink-200" label={`${Math.round(share * 100)}% of staff are faculty`}>
          <span className="font-display text-xl font-semibold text-ink-900">{Math.round(share * 100)}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">faculty</span>
        </Ring>
        <dl className="min-w-0 space-y-2 text-sm">
          <div><dt className="text-xs text-ink-500">Faculty</dt><dd className="font-semibold text-ink-900">{formatNumber(faculty)}</dd></div>
          <div><dt className="text-xs text-ink-500">Support staff</dt><dd className="font-semibold text-ink-900">{formatNumber(staff)}</dd></div>
        </dl>
      </div>
    </FocusCard>
  );
}


const titles = {
  dashboard: 'Human Resources',
  employees: 'Employees',
  new: 'New employee',
  profile: 'Employee profile',
  leave: 'Leave requests',
  attendance: 'Staff attendance',
  setup: 'HR setup',
};
const Card = ({ title, children }) => (
  <section className="rounded-xl border border-ink-200 bg-white p-5 shadow-card">
    <h2 className="mb-4 font-semibold text-ink-900">{title}</h2>
    {children}
  </section>
);
export default function HrAdminPage() {
  useDocumentTitle('Human resources — Admin');
  const [ask, promptDialog] = usePrompt();
  const { pathname } = useLocation();
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const mode = pathname.endsWith('/new')
    ? 'new'
    : pathname.includes('/employees/')
      ? 'profile'
      : pathname.endsWith('/employees')
        ? 'employees'
        : pathname.endsWith('/leave')
          ? 'leave'
          : pathname.endsWith('/attendance')
            ? 'attendance'
            : pathname.endsWith('/setup')
              ? 'setup'
              : 'dashboard';
  const [form, setForm] = useState({
    employeeNo: '',
    fullName: '',
    personalEmail: '',
    departmentId: '',
    designationId: '',
    employmentType: 'permanent',
    joiningDate: '',
    isFaculty: false,
  });
  const [designation, setDesignation] = useState({ code: '', title: '', category: 'teaching' });
  const [attendance, setAttendance] = useState({
    employeeId: '',
    date: new Date().toISOString().slice(0, 10),
    checkIn: '09:00',
    checkOut: '17:00',
    status: 'present',
    note: '',
  });
  const query = useQuery({
    queryKey: ['hr', mode, id],
    queryFn: () =>
      mode === 'dashboard'
        ? get('admin/hr/dashboard').then((x) => x.data)
        : mode === 'employees'
          ? get('admin/hr/employees').then((x) => x.data)
          : mode === 'profile'
            ? get(`admin/hr/employees/${id}`).then((x) => x.data)
            : mode === 'leave'
              ? get('admin/hr/leave-requests').then((x) => x.data)
              : mode === 'attendance'
                ? get('admin/hr/attendance').then((x) => x.data)
                : get('admin/hr/lookups').then((x) => x.data),
  });
  const lookups = useQuery({
    queryKey: ['hr', 'lookups'],
    queryFn: () => get('admin/hr/lookups').then((x) => x.data),
    enabled: mode === 'new' || mode === 'setup' || mode === 'attendance',
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['hr'] });
    toast.success('Saved');
  };
  const create = useMutation({
    mutationFn: () =>
      post('admin/hr/employees', {
        ...form,
        departmentId: Number(form.departmentId),
        designationId: Number(form.designationId),
        isFaculty: Boolean(form.isFaculty),
      }),
    onSuccess: (r) => {
      toast.success('Employee record created');
      navigate(`/admin/hr/employees/${r.data.id}`);
    },
  });
  const activate = useMutation({
    mutationFn: () => post(`admin/hr/employees/${id}/activate`),
    onSuccess: (r) => {
      refresh();
      ask({
        title: 'Portal account created', description: 'Hand these to the employee in person. The temporary password is shown only once and must be changed at first sign-in.',
        submitLabel: 'Done', cancelLabel: false,
        fields: [{ name: 'username', label: 'Username', type: 'info', defaultValue: r.data.username }, { name: 'password', label: 'Temporary password', type: 'info', defaultValue: r.data.initialPassword }],
      });
    },
  });
  const review = useMutation({
    mutationFn: ({ requestId, decision }) => post(`admin/hr/leave-requests/${requestId}/${decision}`, { note: '' }),
    onSuccess: refresh,
  });
  const addDesignation = useMutation({ mutationFn: () => post('admin/hr/designations', designation), onSuccess: refresh });
  const recordAttendance = useMutation({
    mutationFn: () => post('admin/hr/attendance', { ...attendance, employeeId: Number(attendance.employeeId) }),
    onSuccess: () => {
      refresh();
      qc.invalidateQueries({ queryKey: ['hr', 'attendance'] });
    },
  });
  const employeeFields = [
    ['employeeNo', 'Employee number'],
    ['fullName', 'Full name'],
    ['personalEmail', 'Official email'],
    ['phone', 'Phone'],
  ];
  return (
    <div className="space-y-5">
      {promptDialog}
      {mode !== 'dashboard' && (
        <PageHeader
          title={titles[mode]}
          description="Employee records, staff access, leave and attendance."
          actions={
            mode === 'employees' ? <Button onClick={() => navigate('/admin/hr/employees/new')}>Add employee</Button> : undefined
          }
        />
      )}
      {query.isLoading && (mode === 'dashboard' ? <OverviewSkeleton label="Loading HR overview" /> : <div className="animate-pulse rounded-xl bg-ink-100 p-12" />)}
      {query.isError && (
        <EmptyState
          title="Could not load HR data"
          description={query.error.message}
          action={<Button onClick={() => query.refetch()}>Try again</Button>}
        />
      )}
      {mode === 'dashboard' && query.data && (
        <OverviewPage>
          <Masthead
            icon={Users}
            title="Human resources"
            lede="Employee records, staff access, leave and attendance for every department."
            facts={[
              { label: 'Departments', value: (query.data.byDepartment ?? []).length },
              { label: 'Designations', value: (query.data.facultyByDesignation ?? []).length },
              { label: 'Open vacancies', value: Number(query.data.openVacancies ?? 0) },
            ]}
            aside={<HeadcountFocus headcount={Number(query.data.headcount ?? 0)} faculty={Number(query.data.faculty ?? 0)} staff={Number(query.data.staff ?? 0)} />}
          />

          <MetricRow items={[
            { label: 'Headcount', value: Number(query.data.headcount ?? 0), icon: Users, to: '/admin/hr/employees', footer: `${Number(query.data.faculty ?? 0)} faculty · ${Number(query.data.staff ?? 0)} staff` },
            { label: 'On leave today', value: Number(query.data.onLeaveToday ?? 0), icon: CalendarOff, to: '/admin/hr/leave', footer: 'Approved absences for today' },
            { label: 'Open vacancies', value: Number(query.data.openVacancies ?? 0), icon: BriefcaseBusiness, footer: 'Positions being recruited' },
            { label: 'Payroll this month', value: formatNumber(Number(query.data.payrollThisMonth ?? 0)), icon: UserRound, footer: 'Gross, current cycle' },
          ]} />

          <OverviewGrid split>
            <RankedPanel
              title="Departments"
              description="Where the people are"
              empty="No departments yet."
              measures={[{ value: 'people', label: 'People', valueLabel: 'people', rows: () => (query.data.byDepartment ?? []).map((row) => ({ label: row.name, value: row.count })) }]}
            />
            <RankedPanel
              title="Designations"
              description="Academic ranks in force"
              empty="No designations yet."
              measures={[{ value: 'people', label: 'People', valueLabel: 'people', rows: () => (query.data.facultyByDesignation ?? []).map((row) => ({ label: row.title, value: row.count })) }]}
            />
          </OverviewGrid>

        </OverviewPage>
      )}
      {mode === 'employees' && query.data && (
        <Card title={`${query.data.length} employee records`}>
          <div className="overflow-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-ink-500">
                  <th className="p-2">Employee no.</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {query.data.map((e) => (
                  <tr className="border-b" key={e.id}>
                    <td className="p-2 font-mono">{e.employeeNo}</td>
                    <td>{e.fullName}</td>
                    <td>{e.departmentName}</td>
                    <td>{e.designationTitle}</td>
                    <td>{e.employmentType}</td>
                    <td>
                      <StatusBadge status={e.status} />
                    </td>
                    <td>
                      <Button size="sm" variant="secondary" onClick={() => navigate(`/admin/hr/employees/${e.id}`)}>
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!query.data.length && <p className="p-4 text-ink-500">No employee records yet.</p>}
          </div>
        </Card>
      )}
      {mode === 'new' && lookups.data && (
        <Card title="Employee details">
          <div className="grid gap-4 md:grid-cols-2">
            {employeeFields.map(([key, label]) => (
              <Field key={key} label={label}>
                <Input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              </Field>
            ))}
            <Field label="Department">
              <Select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                <option value="">Choose</option>
                {lookups.data.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Designation">
              <Select value={form.designationId} onChange={(e) => setForm({ ...form, designationId: e.target.value })}>
                <option value="">Choose</option>
                {lookups.data.designations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Employment type">
              <Select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}>
                {['permanent', 'contract', 'visiting', 'tenure_track', 'daily_wage'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
            </Field>
            <Field label="Joining date">
              <Input type="date" value={form.joiningDate} onChange={(e) => setForm({ ...form, joiningDate: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isFaculty}
                onChange={(e) => setForm({ ...form, isFaculty: e.target.checked })}
              />
              Faculty member (eligible for teacher portal)
            </label>
          </div>
          <div className="mt-5 flex gap-2">
            <Button loading={create.isPending} onClick={() => create.mutate()}>
              Create employee
            </Button>
            <Button variant="secondary" onClick={() => navigate('/admin/hr/employees')}>
              Cancel
            </Button>
          </div>
          {create.isError && <p className="mt-3 text-sm text-red-700">{create.error.message}</p>}
        </Card>
      )}
      {mode === 'profile' && query.data && (
        <>
          <Card title={`${query.data.employeeNo} · ${query.data.fullName}`}>
            <div className="grid gap-2 sm:grid-cols-2">
              <p>
                {query.data.departmentName} · {query.data.designationTitle}
              </p>
              <p>
                {query.data.employmentType} · {query.data.isFaculty ? 'Faculty' : 'Staff'}
              </p>
              <p>
                Status: <StatusBadge status={query.data.status} />
              </p>
              <p>Account: {query.data.userId ? 'Linked' : 'Not activated'}</p>
            </div>
            {query.data.status === 'onboarding' && (
              <Button className="mt-4" loading={activate.isPending} onClick={() => activate.mutate()}>
                Activate employee & create account
              </Button>
            )}
          </Card>
          <Card title="Teaching assignments">
            {query.data.sections?.length ? (
              query.data.sections.map((s) => (
                <p key={s.id} className="border-b py-2">
                  {s.courseCode} · {s.courseTitle} · Section {s.code} · {s.enrolledCount} students
                </p>
              ))
            ) : (
              <p>No sections assigned.</p>
            )}
          </Card>
          <Card title="Qualifications">
            {query.data.qualifications?.map((q) => (
              <p key={q.id} className="border-b py-2">
                {q.degree} · {q.institution} · {q.year}
              </p>
            ))}
          </Card>
          <Card title="Leave history">
            {query.data.leave?.map((l) => (
              <p key={l.id} className="border-b py-2">
                {l.leaveType} · {l.fromDate}–{l.toDate} · {l.status}
              </p>
            ))}
          </Card>
        </>
      )}
      {mode === 'leave' && query.data && (
        <Card title="Staff leave requests">
          <div className="space-y-3">
            {query.data.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <div>
                  <b>
                    {r.employeeNo} · {r.fullName}
                  </b>
                  <p>
                    {r.leaveType} · {r.fromDate}–{r.toDate} ({r.days} days)
                  </p>
                  <p className="text-sm text-ink-500">{r.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {r.status === 'submitted' && (
                    <>
                      <Button size="sm" onClick={() => review.mutate({ requestId: r.id, decision: 'approve' })}>
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => review.mutate({ requestId: r.id, decision: 'reject' })}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      {mode === 'attendance' && query.data && (
        <>
          <Card title="Record staff attendance">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Employee">
                <Select
                  value={attendance.employeeId}
                  onChange={(e) => setAttendance({ ...attendance, employeeId: e.target.value })}
                >
                  <option value="">Choose employee</option>
                  {(query.data ?? []).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.employeeNo} · {e.fullName}
                    </option>
                  ))}
                  {(lookups.data?.employees ?? []).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.employeeNo} · {e.fullName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Date">
                <Input
                  type="date"
                  value={attendance.date}
                  onChange={(e) => setAttendance({ ...attendance, date: e.target.value })}
                />
              </Field>
              <Field label="Status">
                <Select value={attendance.status} onChange={(e) => setAttendance({ ...attendance, status: e.target.value })}>
                  {['present', 'absent', 'late', 'on_leave'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Check in">
                <Input
                  type="time"
                  value={attendance.checkIn}
                  onChange={(e) => setAttendance({ ...attendance, checkIn: e.target.value })}
                />
              </Field>
              <Field label="Check out">
                <Input
                  type="time"
                  value={attendance.checkOut}
                  onChange={(e) => setAttendance({ ...attendance, checkOut: e.target.value })}
                />
              </Field>
            </div>
            <Button className="mt-3" disabled={!attendance.employeeId} onClick={() => recordAttendance.mutate()}>
              Save attendance
            </Button>
          </Card>
          <Card title="Attendance log">
            <div className="space-y-2">
              {query.data.map((row) => (
                <p className="flex justify-between border-b py-2" key={row.id}>
                  {row.attendanceDate} · {row.employeeNo} {row.fullName}
                  <span>
                    {row.status} · {row.checkIn ?? '—'} – {row.checkOut ?? '—'}
                  </span>
                </p>
              ))}
            </div>
          </Card>
        </>
      )}
      {mode === 'setup' && lookups.data && (
        <Card title="Add designation">
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Code">
              <Input value={designation.code} onChange={(e) => setDesignation({ ...designation, code: e.target.value })} />
            </Field>
            <Field label="Title">
              <Input value={designation.title} onChange={(e) => setDesignation({ ...designation, title: e.target.value })} />
            </Field>
            <Field label="Category">
              <Select value={designation.category} onChange={(e) => setDesignation({ ...designation, category: e.target.value })}>
                <option value="teaching">Teaching</option>
                <option value="non_teaching">Non teaching</option>
              </Select>
            </Field>
          </div>
          <Button className="mt-3" onClick={() => addDesignation.mutate()}>
            Add designation
          </Button>
          <div className="mt-5">
            {lookups.data.designations.map((d) => (
              <p className="border-b py-2" key={d.id}>
                {d.code} · {d.title} · {d.category}
              </p>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
