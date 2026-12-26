import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BriefcaseBusiness, CalendarClock, CalendarOff, ClipboardCheck, Plus, UserCog, Users, Wallet } from 'lucide-react';
import { useHrDashboard } from '@/features/hr/queries';
import { Avatar, rupees } from '@/features/hr/components/HrUi';
import { Button, ErrorState } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatNumber, plural } from '@/shared/lib/format';
import { Ring } from '../components/Vivid';
import { FocusCard, Masthead, MetricRow, MixBar, OverviewGrid, OverviewPage, OverviewPanel, OverviewSkeleton, Primary, RankedPanel, Support } from '../components/ModuleOverview';

const monthName = (month) => (month ? new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '—');

/** Today's attendance as a ring: share of staff marked present or late. */
function TodayFocus({ today, headcount }) {
  const marked = Number(today.marked) || 0;
  const inOffice = (Number(today.present) || 0) + (Number(today.late) || 0);
  const share = headcount ? inOffice / headcount : 0;
  return (
    <FocusCard>
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">Today</span>
        <Link to="/admin/hr/attendance" className="text-xs font-semibold text-brand-700 hover:underline">Open register</Link>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Ring value={share} size={88} stroke={8} className="text-brand-600" trackClassName="text-ink-200" label={`${Math.round(share * 100)}% of staff in office`}>
          <span className="font-display text-xl font-semibold text-ink-900">{Math.round(share * 100)}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">in office</span>
        </Ring>
        <dl className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-[13px]">
          {[['Present', today.present], ['Late', today.late], ['Absent', today.absent], ['On leave', today.onLeave]].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-3"><dt className="text-ink-500">{label}</dt><dd className="font-semibold tabular-nums text-ink-900">{formatNumber(Number(value) || 0)}</dd></div>
          ))}
        </dl>
      </div>
      {marked === 0 && <p className="mt-3 text-[12.5px] text-ink-500">Today is not marked yet.</p>}
    </FocusCard>
  );
}

/** A-701 HR dashboard — docs/13 §11.0 (design ref 01). */
export default function HrDashboardPage() {
  useDocumentTitle('HR overview');
  const dashboard = useHrDashboard();
  if (dashboard.isError) return <ErrorState error={dashboard.error} onRetry={dashboard.refetch} />;
  if (dashboard.isPending) return <OverviewSkeleton label="Loading HR overview" />;
  const data = dashboard.data;
  const alerts = data.alerts ?? {};
  const alertCount = (alerts.contracts?.length ?? 0) + (Number(alerts.pendingLeave) > 0 ? 1 : 0) + (alerts.onboarding?.length ?? 0);

  return (
    <OverviewPage>
      <Masthead
        icon={UserCog}
        title="Human resources"
        lede="Faculty and staff records, time, recruitment and payroll for the whole university."
        actions={<>
          <Button asChild variant="secondary"><Link to="/admin/hr/leave">Leave requests</Link></Button>
          <Button asChild><Link to="/admin/hr/employees/new"><Plus className="size-4" />New employee</Link></Button>
        </>}
        facts={[
          { label: 'Faculty', value: Number(data.faculty) || 0 },
          { label: 'Staff', value: Number(data.staff) || 0 },
          { label: 'Onboarding', value: Number(data.onboarding) || 0 },
        ]}
        aside={<TodayFocus today={data.today} headcount={data.headcount} />}
      />

      <MetricRow items={[
        { label: 'Headcount', value: data.headcount, icon: Users, to: '/admin/hr/employees', footer: `${formatNumber(Number(data.faculty))} faculty · ${formatNumber(Number(data.staff))} staff` },
        { label: 'On leave today', value: Number(data.onLeaveToday) || 0, icon: CalendarOff, to: '/admin/hr/leave', footer: `${formatNumber(Number(alerts.pendingLeave) || 0)} requests awaiting review` },
        { label: 'Open vacancies', value: data.vacancies?.total ?? 0, icon: BriefcaseBusiness, to: '/admin/hr/recruitment', footer: `${formatNumber(Number(data.vacancies?.positions) || 0)} posts advertised` },
        { label: 'Last payroll', value: data.payroll ? rupees(data.payroll.netTotal) : '—', icon: Wallet, to: '/admin/hr/payroll', footer: data.payroll ? `${monthName(data.payroll.month)} · ${data.payroll.status} · ${data.payroll.employeeCount} paid` : 'No payroll run yet' },
      ]} />

      <OverviewGrid>
        <Primary>
          <RankedPanel
            title="Headcount by department"
            description="Active and on-leave employees"
            empty="No employees yet."
            measures={[
              { value: 'total', label: 'All', valueLabel: 'employees', rows: () => (data.byDepartment ?? []).map((row) => ({ label: row.name, value: Number(row.total), hint: row.code })) },
              { value: 'faculty', label: 'Faculty', valueLabel: 'faculty', rows: () => (data.byDepartment ?? []).filter((row) => Number(row.faculty) > 0).map((row) => ({ label: row.name, value: Number(row.faculty), hint: row.code })) },
            ]}
          />
        </Primary>
        <Support>
          <OverviewPanel title="Needs attention" description={alertCount ? `${alertCount} item${alertCount === 1 ? '' : 's'}` : 'All clear'}>
            <ul className="space-y-1">
              {Number(alerts.pendingLeave) > 0 && (
                <AlertRow to="/admin/hr/leave" icon={CalendarClock} title={`${alerts.pendingLeave} leave request${Number(alerts.pendingLeave) === 1 ? '' : 's'} to review`} detail="Check balance and class cover before deciding" />
              )}
              {(alerts.contracts ?? []).map((contract) => (
                <AlertRow key={contract.id} to={`/admin/hr/employees/${contract.employeeId}`} icon={AlertTriangle} title={`${contract.fullName} — contract ends in ${contract.daysLeft} days`} detail={`${contract.contractType.replace('_', ' ')} · ends ${formatDate(contract.endsOn)}`} />
              ))}
              {(alerts.onboarding ?? []).map((item) => (
                <AlertRow key={item.id} to="/admin/hr/onboarding" icon={ClipboardCheck} title={`${item.fullName} — onboarding open ${item.days} days`} detail={`${plural(item.openItems, 'checklist item')} outstanding`} />
              ))}
              {!alertCount && <li className="py-8 text-center text-sm text-ink-500">Nothing needs attention.</li>}
            </ul>
          </OverviewPanel>
        </Support>
      </OverviewGrid>

      <OverviewGrid split>
        <OverviewPanel title="Faculty by cadre" description="Teaching designations and their BPS grade">
          <MixBar unit="faculty members" parts={(data.cadre ?? []).map((row) => ({ label: `${row.title}${row.bpsGrade ? ` · ${row.bpsGrade}` : ''}`, value: Number(row.total) }))} />
        </OverviewPanel>
        <OverviewPanel title="Upcoming joiners" description="New hires still joining or onboarding"
          action={<Link to="/admin/hr/onboarding" className="shrink-0 text-sm font-semibold text-brand-700 hover:text-brand-800">Onboarding</Link>}>
          {(data.joiners ?? []).length ? (
            <ul className="space-y-1">
              {data.joiners.map((joiner) => (
                <li key={joiner.id}>
                  <Link to={`/admin/hr/employees/${joiner.id}`} className="group flex items-center gap-3 rounded-xl p-2 transition hover:bg-ink-50">
                    <Avatar name={joiner.fullName} size="sm" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink-900">{joiner.fullName}</span><span className="block truncate text-xs text-ink-500">{joiner.designationTitle} · joins {formatDate(joiner.joiningDate)}</span></span>
                    <ArrowRight className="size-4 shrink-0 text-ink-300 group-hover:text-brand-600" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="py-8 text-center text-sm text-ink-500">No new hires are joining or onboarding.</p>}
        </OverviewPanel>
      </OverviewGrid>
    </OverviewPage>
  );
}

function AlertRow({ to, icon: Icon, title, detail }) {
  return (
    <li>
      <Link to={to} className="group flex items-start gap-3 rounded-xl p-2 transition hover:bg-ink-50">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-warning-50 text-warning-700"><Icon className="size-4" aria-hidden="true" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium text-ink-900">{title}</span><span className="block text-xs text-ink-500">{detail}</span></span>
        <ArrowRight className="mt-1 size-4 shrink-0 text-ink-300 group-hover:text-brand-600" aria-hidden="true" />
      </Link>
    </li>
  );
}
