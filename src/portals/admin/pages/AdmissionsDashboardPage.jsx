import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, ClipboardCheck, Clock, GraduationCap, Send, Users } from 'lucide-react';
import { useAdmissionsDashboard, useCycles } from '@/features/admissions/queries';
import { Button, ErrorState, Select } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';
import { Ring } from '../components/Vivid';
import {
  BAR_RADIUS_H, ChartPanel, FocusCard, Masthead, MetricRow, OverviewGrid, OverviewPage, OverviewPanel,
  OverviewSkeleton, OverviewTooltip, PeriodFilter, Primary, RankedPanel, SERIES, Support, chartAxis, chartCursor, chartGrid,
} from '../components/ModuleOverview';

const PERIODS = [{ value: 'days', label: 'Days' }, { value: 'weeks', label: 'Weeks' }, { value: 'months', label: 'Months' }];
const PERIOD_LABEL = { days: 'Last 30 days', weeks: 'Last 12 weeks', months: 'Last 12 months' };
const PERIOD_NOUN = { days: 'last 30 days', weeks: 'last 12 weeks', months: 'last 12 months' };
const statusLabel = (value) => String(value ?? '').replaceAll('_', ' ');
/** Whole days from today until the cycle closes; never negative. */
const daysLeft = (closesAt) => Math.max(0, Math.ceil((new Date(closesAt).getTime() - Date.now()) / 86400000));
/** The funnel and the queue beside it share one height, so the row never ends ragged. */
const ROW_HEIGHT = 300;

/** The focus of the admissions overview: how full the open cycle is. */
function CycleFocus({ cycle, kpis }) {
  const filled = Math.min(1, Math.max(0, (Number(kpis?.seatsFilledPercent) || 0) / 100));
  return (
    <FocusCard>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">Open cycle</span>
        <span className="font-mono text-xs text-ink-500">{cycle.code ?? ''}</span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Ring value={filled} size={88} stroke={8} className="text-brand-600" trackClassName="text-ink-200" label={`${Math.round(filled * 100)}% of seats filled`}>
          <span className="font-display text-xl font-semibold text-ink-900">{Math.round(filled * 100)}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">seats</span>
        </Ring>
        <div className="min-w-0">
          <p className="text-lg font-semibold text-ink-900">{cycle.name ?? 'Current cycle'}</p>
          <p className="mt-0.5 text-sm text-ink-500">{formatDate(cycle.opensAt)} – {formatDate(cycle.closesAt)}</p>
        </div>
      </div>
    </FocusCard>
  );
}

/** A-301 Admissions overview — docs/13 §2 (common module overview). */
export default function AdmissionsDashboardPage() {
  useDocumentTitle('Admissions overview');
  const [cycleId, setCycleId] = useState('');
  const [period, setPeriod] = useState('days');
  const cycles = useCycles({ page: 1, pageSize: 100, sort: '-opens' });
  const dashboard = useAdmissionsDashboard(cycleId || undefined, period);
  // The previous period stays on screen while the next loads; the charts show their own skeleton meanwhile.
  const reloading = dashboard.isFetching && dashboard.data?.period !== period;
  const data = dashboard.data;

  if (dashboard.isError) return <ErrorState error={dashboard.error} onRetry={dashboard.refetch} />;
  if (dashboard.isPending) return <OverviewSkeleton label="Loading admissions overview" />;

  // The period belongs to the charts it redraws, not to the page heading: each timed panel carries it.
  const periodFilter = <PeriodFilter items={PERIODS} value={period} onChange={setPeriod} />;
  const controls = (
    <>
      <Select aria-label="Admission cycle" value={cycleId} onChange={(event) => setCycleId(event.target.value)} className="h-9 w-48">
        <option value="">Latest cycle</option>
        {(cycles.data?.items ?? []).map((cycle) => <option key={cycle.id} value={cycle.id}>{cycle.code} · {cycle.name}</option>)}
      </Select>
      <Link to="/admin/admissions/cycles"><Button>Manage cycles<ArrowRight className="size-4" /></Button></Link>
    </>
  );

  if (!data?.cycle) {
    return (
      <OverviewPage>
        <Masthead icon={ClipboardCheck} title="Admissions" lede="Track each intake from application through enrollment." actions={controls} />
        <OverviewPanel title="No open cycle" description="Admissions reporting starts with a cycle">
          <p className="py-6 text-center text-sm text-ink-500">Create an admission cycle to start tracking applications.</p>
        </OverviewPanel>
      </OverviewPage>
    );
  }

  const { kpis } = data;
  return (
    <OverviewPage>
      <Masthead
        icon={ClipboardCheck}
        title="Admissions"
        lede="Track each intake from application through enrollment."
        actions={controls}
        facts={[
          { label: 'Programmes open', value: data.byProgram.length },
          { label: 'Days left', value: daysLeft(data.cycle.closesAt) },
        ]}
        aside={<CycleFocus cycle={data.cycle} kpis={kpis} />}
      />

      <MetricRow items={[
        { label: 'Total applications', value: kpis.applications ?? 0, icon: Users, to: '/admin/admissions/applications', footer: `${kpis.submitted ?? 0} submitted · ${kpis.feePaid ?? 0} fee paid` },
        { label: 'Pending reviews', value: kpis.pendingReviews ?? data.scrutinyQueue?.length ?? 0, icon: Clock, to: '/admin/admissions/scrutiny', footer: 'Awaiting document scrutiny' },
        { label: 'Offers issued', value: kpis.offers ?? 0, icon: Send, to: '/admin/admissions/offers', footer: `${kpis.eligible ?? 0} eligible applicants` },
        { label: 'Enrolled students', value: kpis.enrolled ?? 0, icon: GraduationCap, footer: `${kpis.seatsFilledPercent ?? 0}% seats filled` },
      ]} />

      <OverviewGrid>
        <Primary>
          <ChartPanel title="Funnel" description="Applications by stage" action={periodFilter} height={ROW_HEIGHT}
            loading={reloading} empty={!data.funnel.length} emptyText={`No applications in this cycle over the ${PERIOD_NOUN[period]}.`}>
            <BarChart data={data.funnel} layout="vertical" margin={{ top: 4, right: 28, left: 4, bottom: 4 }}>
              <CartesianGrid {...chartGrid} vertical={false} horizontal={false} />
              <XAxis type="number" allowDecimals={false} {...chartAxis} />
              <YAxis type="category" dataKey="status" interval={0} width={124} {...chartAxis}
                tick={{ fontSize: 12, fill: 'var(--color-ink-700)' }} tickFormatter={statusLabel} />
              <Tooltip content={<OverviewTooltip labelFormatter={statusLabel} />} cursor={chartCursor} />
              <Bar dataKey="total" name="Applications" fill={SERIES[0]} radius={BAR_RADIUS_H} maxBarSize={22} />
            </BarChart>
          </ChartPanel>
        </Primary>
        <Support>
          <OverviewPanel title="Scrutiny queue" description="Waiting for an initial review"
            action={<Link className="shrink-0 text-sm font-semibold text-brand-700 hover:text-brand-800" to="/admin/admissions/scrutiny">Open queue</Link>}>
            {data.scrutinyQueue.length ? (
              // Capped to the funnel's height beside it; "Open queue" in the header leads to all of it.
              <ul className="space-y-1 overflow-y-auto [scrollbar-width:thin]" style={{ maxHeight: ROW_HEIGHT }}>
                {data.scrutinyQueue.map((app) => (
                  <li key={app.id}>
                    <Link to={`/admin/admissions/applications/${app.id}`} className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-ink-50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-[13px] font-semibold text-ink-900">{app.applicationNo}</span>
                        <span className="block truncate text-xs text-ink-500">
                          {app.applicantName ? `${app.applicantName} · ` : ''}{statusLabel(app.status)}{app.submittedAt ? ` · ${formatDate(app.submittedAt)}` : ''}
                        </span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="py-8 text-center text-sm text-ink-500">No applications are waiting for review.</p>}
          </OverviewPanel>
        </Support>
      </OverviewGrid>

      <OverviewGrid split>
        <RankedPanel
          title="Programmes"
          description="Applications per programme"
          action={periodFilter}
          empty="No programme seats configured for this cycle."
          measures={[{ value: 'applications', label: 'Applications', valueLabel: 'applications', rows: () => data.byProgram.map((row) => ({ label: row.name || row.code, value: row.applications, hint: row.code })) }]}
        />

        <ChartPanel title="Trend" description="Submissions over the window" action={periodFilter} height={260}
          loading={reloading} empty={!data.dailySubmissions.length} emptyText={`No submissions in the ${PERIOD_NOUN[period]}.`}>
          <LineChart data={data.dailySubmissions} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
            <CartesianGrid {...chartGrid} />
            <XAxis dataKey="date" interval="preserveStartEnd" {...chartAxis} tickFormatter={(value) => formatDate(value)} />
            <YAxis allowDecimals={false} {...chartAxis} width={34} />
            <Tooltip content={<OverviewTooltip labelFormatter={(value) => formatDate(value)} />} />
            <Line type="monotone" dataKey="submissions" name="Submissions" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 2.5 }} activeDot={{ r: 4 }} />
          </LineChart>
        </ChartPanel>
      </OverviewGrid>
    </OverviewPage>
  );
}
