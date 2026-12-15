import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, BarChart3, Clock, GraduationCap, Send, Users } from 'lucide-react';
import { useAdmissionsDashboard, useCycles } from '@/features/admissions/queries';
import { Button, ErrorState, PageHeader, SegmentedControl, Select, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';

/** The dashboard's time filter — the window every chart on the page is drawn over. */
const PERIODS = [
  { value: 'days', label: 'Days' },
  { value: 'weeks', label: 'Weeks' },
  { value: 'months', label: 'Months' },
];
const PERIOD_LABEL = { days: 'Last 30 days', weeks: 'Last 12 weeks', months: 'Last 12 months' };
const PERIOD_NOUN = { days: 'last 30 days', weeks: 'last 12 weeks', months: 'last 12 months' };
const CHART_HEIGHT = 272;
const statusLabel = (value) => String(value ?? '').replaceAll('_', ' ');

/** One chart panel: heading, its own loading skeleton and its own empty state, so a quiet period reads as quiet, not broken. */
function ChartCard({ title, subtitle, loading, empty, emptyText, height, className = '', children }) {
  return (
    <section className={`rounded-xl border border-ink-200 bg-white p-5 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
        {subtitle && <span className="shrink-0 text-xs text-ink-500">{subtitle}</span>}
      </div>
      <div className="mt-4" style={{ height }}>
        {loading ? (
          <Skeleton className="size-full rounded-lg" />
        ) : empty ? (
          <div className="flex size-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-ink-200 text-center">
            <BarChart3 className="size-6 text-ink-300" aria-hidden="true" />
            <p className="text-sm text-ink-500">{emptyText}</p>
            <p className="text-xs text-ink-400">Try a longer period.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

/** A-301 Admissions dashboard. */
export default function AdmissionsDashboardPage() {
  useDocumentTitle('Admissions overview');
  const [cycleId, setCycleId] = useState('');
  const [period, setPeriod] = useState('days');
  const cycles = useCycles({ page: 1, pageSize: 100, sort: '-opens' });
  const dashboard = useAdmissionsDashboard(cycleId || undefined, period);
  // The previous period stays on screen while the next loads; the charts show their own skeleton meanwhile.
  const reloading = dashboard.isFetching && dashboard.data?.period !== period;
  if (dashboard.isError)
    return (
      <div className="p-6">
        <ErrorState error={dashboard.error} onRetry={dashboard.refetch} />
      </div>
    );
  const data = dashboard.data;
  return (
    <div>
      <PageHeader
        title="Admissions overview"
        description="Track each intake from application through enrollment."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl
              label="Chart period"
              items={PERIODS}
              value={period}
              onChange={setPeriod}
              disabled={dashboard.isPending}
            />
            {data?.cycle && (
              <span className="rounded-md border border-ink-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 shadow-xs">
                {formatDate(data.cycle.opensAt)} – {formatDate(data.cycle.closesAt)}
              </span>
            )}
            <Select
              aria-label="Admission cycle"
              value={cycleId}
              onChange={(event) => setCycleId(event.target.value)}
              className="h-9 w-52"
            >
              <option value="">Latest cycle</option>
              {(cycles.data?.items ?? []).map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {cycle.code} · {cycle.name}
                </option>
              ))}
            </Select>
            <Link to="/admin/admissions/cycles">
              <Button>
                Manage cycles
                <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        }
      />
      {dashboard.isPending ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[132px] rounded-lg" />
          ))}
        </div>
      ) : !data?.cycle ? (
        <div className="mt-6 rounded-xl border border-dashed border-ink-300 p-10 text-center text-ink-600">
          Create an admission cycle to start tracking applications.
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Total applications',
                value: data.kpis.applications ?? 0,
                hint: `${data.kpis.submitted ?? 0} submitted · ${data.kpis.feePaid ?? 0} fee paid`,
                icon: Users,
                iconClass: 'text-brand-600',
              },
              {
                label: 'Pending reviews',
                value: data.kpis.pendingReviews ?? data.scrutinyQueue?.length ?? 0,
                hint: 'Awaiting document scrutiny',
                icon: Clock,
                iconClass: 'text-brand-600',
              },
              {
                label: 'Offers issued',
                value: data.kpis.offers ?? 0,
                hint: `${data.kpis.eligible ?? 0} eligible applicants`,
                icon: Send,
                iconClass: 'text-brand-600',
              },
              {
                label: 'Enrolled students',
                value: data.kpis.enrolled ?? 0,
                hint: `${data.kpis.seatsFilledPercent ?? 0}% seats filled`,
                icon: GraduationCap,
                iconClass: 'text-brand-600',
              },
            ].map(({ label, value, hint, icon: Icon, iconClass }) => (
              <div
                key={label}
                className="flex flex-col justify-between rounded-lg border border-ink-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-card"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p>
                  <Icon className={`size-4 shrink-0 ${iconClass}`} aria-hidden="true" />
                </div>
                <p className="mt-3 font-display text-[26px] font-semibold tabular-nums leading-tight text-ink-900">
                  {value.toLocaleString()}
                </p>
                <p className="mt-2 text-xs text-ink-500">{hint}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-5 xl:grid-cols-2">
            <ChartCard
              title="Application funnel"
              subtitle={`Applications by stage · ${PERIOD_LABEL[period]}`}
              loading={reloading}
              empty={!data.funnel.length}
              emptyText={`No applications in this cycle over the ${PERIOD_NOUN[period]}.`}
              height={CHART_HEIGHT}
            >
              <BarChart data={data.funnel} margin={{ top: 18, right: 12, left: 0, bottom: 56 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-ink-200)" />
                {/* interval={0} forces every stage label — recharts drops them otherwise when the labels are long. */}
                <XAxis
                  dataKey="status"
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={56}
                  tick={{ fontSize: 11.5, fill: 'var(--color-ink-500)' }}
                  tickFormatter={statusLabel}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11.5, fill: 'var(--color-ink-500)' }} width={34} />
                <Tooltip cursor={{ fill: 'var(--color-ink-100)' }} labelFormatter={statusLabel} />
                <Bar dataKey="total" name="Applications" fill="var(--color-brand-600)" radius={[5, 5, 0, 0]} maxBarSize={48}>
                  <LabelList dataKey="total" position="top" className="fill-ink-700" fontSize={11.5} />
                </Bar>
              </BarChart>
            </ChartCard>

            <ChartCard
              title="Submissions by programme"
              subtitle={`Highest first · ${PERIOD_LABEL[period]}`}
              loading={reloading}
              empty={!data.byProgram.length}
              emptyText="No programme seats configured for this cycle."
              height={Math.max(CHART_HEIGHT, data.byProgram.length * 30 + 48)}
            >
              <BarChart data={data.byProgram} layout="vertical" margin={{ top: 4, right: 36, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-ink-200)" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11.5, fill: 'var(--color-ink-500)' }} />
                <YAxis
                  type="category"
                  dataKey="code"
                  interval={0}
                  width={82}
                  tick={{ fontSize: 11.5, fill: 'var(--color-ink-600)' }}
                />
                <Tooltip cursor={{ fill: 'var(--color-ink-100)' }} labelFormatter={(code) => data.byProgram.find((p) => p.code === code)?.name ?? code} />
                <Bar dataKey="applications" name="Applications" fill="var(--color-brand-600)" radius={[0, 5, 5, 0]} maxBarSize={22}>
                  <LabelList dataKey="applications" position="right" className="fill-ink-700" fontSize={11.5} />
                </Bar>
              </BarChart>
            </ChartCard>

            <ChartCard
              className="xl:col-span-2"
              title="Submissions over time"
              subtitle={PERIOD_LABEL[period]}
              loading={reloading}
              empty={!data.dailySubmissions.length}
              emptyText={`No submissions in the ${PERIOD_NOUN[period]}.`}
              height={224}
            >
              <LineChart data={data.dailySubmissions} margin={{ top: 18, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-ink-200)" />
                <XAxis dataKey="date" interval="preserveStartEnd" tick={{ fontSize: 11.5, fill: 'var(--color-ink-500)' }} tickFormatter={(value) => formatDate(value)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11.5, fill: 'var(--color-ink-500)' }} width={34} />
                <Tooltip labelFormatter={(value) => formatDate(value)} />
                <Line type="monotone" dataKey="submissions" name="Submissions" stroke="var(--color-brand-600)" strokeWidth={2} dot={{ r: 3 }}>
                  <LabelList dataKey="submissions" position="top" className="fill-ink-600" fontSize={11} />
                </Line>
              </LineChart>
            </ChartCard>
          </div>
          <section className="mt-6 rounded-xl border border-ink-200 bg-white">
            <div className="flex items-center justify-between border-b border-ink-200 p-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Pending scrutiny</h2>
                <p className="text-sm text-ink-500">Applications that need an initial review.</p>
              </div>
              <Link className="text-sm font-semibold text-brand-700" to="/admin/admissions/scrutiny">
                Open queue
              </Link>
            </div>
            {data.scrutinyQueue.length ? (
              <ul className="divide-y divide-ink-100">
                {data.scrutinyQueue.map((app) => (
                  <li key={app.id} className="flex items-center justify-between gap-4 p-4">
                    <div>
                      <p className="font-semibold">
                        {app.applicantName || 'Applicant'} · <span className="font-mono">{app.applicationNo}</span>
                      </p>
                      <p className="text-sm text-ink-500">
                        {app.status.replaceAll('_', ' ')}
                        {app.submittedAt ? ` · ${formatDate(app.submittedAt)}` : ''}
                      </p>
                    </div>
                    <Link to={`/admin/admissions/applications/${app.id}`}>
                      <Button size="sm" variant="secondary">
                        Review
                      </Button>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-6 text-sm text-ink-500">No applications are waiting for review.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
