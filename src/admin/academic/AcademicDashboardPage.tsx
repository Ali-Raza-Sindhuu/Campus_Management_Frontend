import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, CircleAlert, ClipboardCheck, GraduationCap, RefreshCw, Users } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getAcademicDashboard } from '@/services/academicModuleService';
import type { AcademicDashboardData, AcademicDashboardRow } from '@/types/academicModule';

const metrics = [
  { key: 'active_students', label: 'Active Students', icon: Users, suffix: '' },
  { key: 'active_programs', label: 'Active Programs', icon: GraduationCap, suffix: '' },
  { key: 'offerings_this_term', label: 'Offerings (Term)', icon: BookOpen, suffix: '' },
  { key: 'sections_this_term', label: 'Sections (Term)', icon: ClipboardCheck, suffix: '' },
  { key: 'seat_utilization_percent', label: 'Seat Utilization', icon: CalendarDays, suffix: '%' },
  { key: 'pending_approvals', label: 'Pending Approvals', icon: CircleAlert, suffix: '' },
] as const;

const programColors = ['#8C2A26', '#C98A96', '#D6A4B0', '#6E5257', '#B8842E', '#2F7A52'];

type WidgetProps = {
  loading: boolean;
  error: string;
  onRetry: () => void;
};

function Widget({ title, loading, error, onRetry, children }: WidgetProps & { title: string; children: React.ReactNode }) {
  return (
    <Card className="academic-card">
      <CardHeader className="academic-card-heading"><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent className="academic-card-content">
        {error ? (
          <div role="alert" className="academic-widget-error">
            <span>{error}</span>
            <Button size="xs" variant="outline" onClick={onRetry}><RefreshCw aria-hidden="true" />Retry</Button>
          </div>
        ) : loading ? (
          <p role="status" className="academic-muted">Loading {title.toLocaleLowerCase()}…</p>
        ) : children}
      </CardContent>
    </Card>
  );
}

function emptyMessage(message: string) {
  return <p className="academic-muted academic-widget-empty">{message}</p>;
}

function numberValue(row: AcademicDashboardRow, ...keys: string[]): number | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return null;
}

function textValue(row: AcademicDashboardRow, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

function registrationPoints(data: AcademicDashboardData['registrationProgress']) {
  return data.flatMap((row) => {
    const date = textValue(row, 'registration_date');
    const count = numberValue(row, 'registrations');
    return date && count !== null ? [{ date, count }] : [];
  });
}

function RegistrationChart({ data }: { data: AcademicDashboardData['registrationProgress'] }) {
  const points = registrationPoints(data);
  if (!points.length) return emptyMessage('No registration trend data is available.');

  const max = Math.max(...points.map((point) => point.count), 1);
  const coords = points.map((point, index) => ({
    x: points.length === 1 ? 280 : 24 + index * (512 / (points.length - 1)),
    y: 112 - (point.count / max) * 90,
  }));
  const chartPoints = coords.map(({ x, y }) => `${x},${y}`).join(' ');

  return (
    <div className="academic-dashboard-chart">
      <svg viewBox="0 0 560 136" role="img" aria-label="Registration counts by date">
        {[20, 50, 80, 110].map((y) => <line key={y} x1="20" y1={y} x2="540" y2={y} />)}
        {coords.length > 1 && <polyline points={chartPoints} />}
        {coords.map(({ x, y }, index) => <circle key={`${points[index].date}-${index}`} cx={x} cy={y} r="3" />)}
      </svg>
      <div className="academic-trend-labels">
        {points.map((point, index) => <span key={`${point.date}-${index}`} title={point.date}>{new Date(point.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>)}
      </div>
      <p className="academic-chart-legend"><i /> Registrations</p>
    </div>
  );
}

function ProgramMix({ data }: { data: AcademicDashboardData['programIntakeVersusApplications'] }) {
  if (!data.length) return emptyMessage('No program intake data is available.');

  const entries = data.map((row, index) => ({
    name: textValue(row, 'program') ?? '—',
    seats: numberValue(row, 'intake_seats'),
    applications: numberValue(row, 'applications'),
    color: programColors[index % programColors.length],
  }));
  const seatTotal = entries.reduce((sum, entry) => sum + (entry.seats ?? 0), 0);
  const distribution = seatTotal > 0
    ? entries.map((entry) => entry.seats ?? 0)
    : entries.map((entry) => entry.applications ?? 0);
  const total = distribution.reduce((sum, value) => sum + value, 0);
  let cumulative = 0;
  const stops = entries.map((entry, index) => {
    const start = cumulative;
    cumulative += total ? distribution[index] / total * 100 : 0;
    return `${entry.color} ${start}% ${cumulative}%`;
  });
  const chartStyle = { background: total ? `conic-gradient(${stops.join(', ')})` : '#F0ECEB' };

  return (
    <div className="academic-intake">
      <div className="academic-donut" style={chartStyle} role="img" aria-label={`${entries.length} programs in the intake feed`}>
        <span>{entries.length}<small> programs</small></span>
      </div>
      <ul className="academic-legend">
        {entries.map((entry, index) => (
          <li key={`${entry.name}-${index}`}>
            <i style={{ backgroundColor: entry.color }} />
            <span>{entry.name}</span>
            <small>{entry.seats ?? '—'} seats · {entry.applications ?? '—'} applications</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SeatUtilization({ data }: { data: AcademicDashboardData['seatUtilizationByDepartment'] }) {
  if (!data.length) return emptyMessage('No seat utilization data is available.');
  return (
    <div className="academic-util-list">
      {data.map((row, index) => {
        const department = textValue(row, 'department') ?? '—';
        const utilization = numberValue(row, 'utilization_percent');
        return (
          <div className="academic-util-row" key={`${department}-${index}`}>
            <span>{department}</span>
            <div>{utilization !== null && <i style={{ width: `${Math.min(100, Math.max(0, utilization))}%` }} />}</div>
            <b>{utilization === null ? '—' : `${utilization}%`}</b>
          </div>
        );
      })}
    </div>
  );
}

function GradeDistribution({ data }: { data: AcademicDashboardData['gradeDistributionLastPublishedTerm'] }) {
  if (!data.length) return emptyMessage('No published grade data is available.');
  const grades = data.flatMap((row) => {
    const grade = textValue(row, 'letter_grade');
    const count = numberValue(row, 'grade_count');
    return grade && count !== null ? [{ grade, count }] : [];
  });
  if (!grades.length) return emptyMessage('No published grade data is available.');
  const max = Math.max(...grades.map((grade) => grade.count), 1);

  return (
    <div className="academic-grade-bars" role="img" aria-label="Published grade counts">
      {grades.map(({ grade, count }) => (
        <div key={grade} title={`${grade}: ${count}`}>
          <i style={{ height: `${count / max * 100}%` }} />
          <span>{grade}</span>
          <small>{count}</small>
        </div>
      ))}
    </div>
  );
}

function AlertList({ data }: { data: AcademicDashboardData['alerts'] }) {
  const alerts = [
    ...(data.sectionsOverCapacity.count > 0 ? [{
      key: 'capacity',
      message: `${data.sectionsOverCapacity.count} section${data.sectionsOverCapacity.count === 1 ? '' : 's'} over capacity`,
      link: '/admin/academic/sections',
      action: 'Fix section capacity',
    }] : []),
    ...data.offeringsWithoutInstructor.map((item) => ({
      key: `instructor-${item.offering_id}-${item.section_code}`,
      message: `${item.section_code} has no instructor assigned`,
      link: '/admin/academic/instructors',
      action: 'Assign instructor',
    })),
    ...data.timetableClashes.map((item) => ({
      key: `clash-${item.first_slot_id}-${item.second_slot_id}`,
      message: `Timetable clash on ${item.day_of_week} (${item.start_time}–${item.end_time})`,
      link: '/admin/academic/timetable',
      action: 'Fix timetable',
    })),
    ...data.registrationWindowsClosingWithin48Hours.map((item) => ({
      key: `window-${item.id}`,
      message: `Registration window closes ${item.closes_at}`,
      link: '/admin/academic/registration-windows',
      action: 'Review window',
    })),
  ];

  if (!alerts.length) return emptyMessage('No active alerts.');
  return (
    <ul className="academic-alert-list">
      {alerts.map((alert) => (
        <li key={alert.key}>
          <span>{alert.message}</span>
          <Link to={alert.link}>{alert.action}<ArrowRight aria-hidden="true" /></Link>
        </li>
      ))}
    </ul>
  );
}

function CalendarTimeline({ data }: { data: AcademicDashboardData['upcomingCalendarDates'] }) {
  const events = [...data].sort((left, right) => Date.parse(left.starts_at) - Date.parse(right.starts_at));
  if (!events.length) return emptyMessage('No upcoming dates.');
  return (
    <ol className="academic-calendar-list">
      {events.map((event, index) => (
        <li key={`${event.title}-${event.starts_at}-${index}`}>
          <i className="academic-calendar-dot" />
          <span>
            <b>{event.title}</b>
            <time dateTime={event.starts_at}>{new Date(event.starts_at).toLocaleString()}</time>
          </span>
        </li>
      ))}
    </ol>
  );
}

function RecentActivity({ data }: { data: AcademicDashboardData['recentActivity'] }) {
  if (!data.length) return emptyMessage('No recent activity.');
  return (
    <div className="academic-recent-activity">
      {data.slice(0, 3).map((item, index) => {
        const action = textValue(item, 'action', 'description');
        const entity = textValue(item, 'entity_type', 'entityType');
        const actor = textValue(item, 'actor');
        const createdAt = textValue(item, 'created_at');
        return (
          <article className="academic-activity" key={`${action ?? 'activity'}-${createdAt ?? index}`}>
            {actor && <span>{actor.slice(0, 2).toLocaleUpperCase()}</span>}
            <p>{action}{entity && <> <b>{entity}</b></>}</p>
            {createdAt && <time dateTime={createdAt}>{createdAt}</time>}
          </article>
        );
      })}
    </div>
  );
}

export function AcademicDashboardPage() {
  const [data, setData] = useState<AcademicDashboardData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void getAcademicDashboard()
      .then((result) => { if (active) setData(result); })
      .catch((cause: unknown) => {
        if (active) setError(getApiErrorMessage(cause, 'Unable to load the academic dashboard.'));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  const retry = () => setAttempt((value) => value + 1);
  const dashboardData = data;
  const availableMetrics = dashboardData
    ? metrics.filter(({ key }) => Number.isFinite(dashboardData.summary[key]))
    : [];

  return (
    <div className="academic-page academic-dashboard-page">
      <div className="academic-dashboard-kpis">
        <Widget title="Key metrics" loading={loading} error={error} onRetry={retry}>
          {availableMetrics.length ? (
            <div className="academic-dashboard-metrics">
              {availableMetrics.map(({ key, label, icon: Icon, suffix }) => (
                <article className="academic-kpi" key={key}>
                  <span className="academic-kpi-icon"><Icon aria-hidden="true" /></span>
                  <p>{label}</p>
                  <strong>{dashboardData?.summary[key].toLocaleString()}{suffix ?? ''}</strong>
                </article>
              ))}
            </div>
          ) : emptyMessage('No KPI data is available.')}
        </Widget>
      </div>
      <div className="academic-dashboard-grid academic-dashboard-grid-wide">
        <Widget title="Enrollment & Registration Trend" loading={loading} error={error} onRetry={retry}>
          <RegistrationChart data={dashboardData?.registrationProgress ?? []} />
        </Widget>
        <Widget title="Program Intake Mix" loading={loading} error={error} onRetry={retry}>
          <ProgramMix data={dashboardData?.programIntakeVersusApplications ?? []} />
        </Widget>
      </div>
      <div className="academic-dashboard-grid">
        <Widget title="Seat Utilization by Department" loading={loading} error={error} onRetry={retry}>
          <SeatUtilization data={dashboardData?.seatUtilizationByDepartment ?? []} />
        </Widget>
        <Widget title="Grade Distribution — Last Published Term" loading={loading} error={error} onRetry={retry}>
          <GradeDistribution data={dashboardData?.gradeDistributionLastPublishedTerm ?? []} />
        </Widget>
        <Widget title="Action Queue" loading={loading} error={error} onRetry={retry}>
          {dashboardData && Object.keys(dashboardData.actionQueue).length ? (
            <ul className="academic-queue-list">
              {Object.entries(dashboardData.actionQueue).map(([name, count]) => <li key={name}><span>{name.replaceAll('_', ' ')}</span><b>{count}</b><ArrowRight aria-hidden="true" /></li>)}
            </ul>
          ) : emptyMessage('No pending actions.')}
        </Widget>
        <Widget title="Academic Calendar" loading={loading} error={error} onRetry={retry}>
          <CalendarTimeline data={dashboardData?.upcomingCalendarDates ?? []} />
        </Widget>
      </div>
      <div className="academic-dashboard-grid">
        <Widget title="Alerts" loading={loading} error={error} onRetry={retry}>
          {dashboardData && <AlertList data={dashboardData.alerts} />}
        </Widget>
        <Widget title="Recent Activity" loading={loading} error={error} onRetry={retry}>
          <RecentActivity data={dashboardData?.recentActivity ?? []} />
        </Widget>
      </div>
    </div>
  );
}
