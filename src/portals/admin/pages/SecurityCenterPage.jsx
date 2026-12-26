import { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle, CheckCircle2, Clock3, Globe, KeyRound, Lock, LogIn, LogOut, Monitor, ShieldCheck, ShieldAlert, Unlock, UserX, Users,
} from 'lucide-react';
import { hasPermission, useMe, useSecurityActions, useSecurityOverview } from '@/features/identity/queries';
import { Badge, Button, ConfirmDialog, PageHeader, QueryState } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatNumber, formatTime, humanize } from '@/shared/lib/format';
import { Panel, Reveal, Ring } from '../components/Vivid';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A-960 Security center — every security concern of the system on one page (docs/13 A-960). */

const CONTROL_STATE = {
  on: { icon: CheckCircle2, className: 'text-success-700', label: 'In force' },
  warning: { icon: AlertTriangle, className: 'text-warning-700', label: 'Needs attention' },
  planned: { icon: Clock3, className: 'text-ink-400', label: 'Planned' },
};

const EVENT_META = {
  login: { icon: LogIn, label: 'Signed in', tone: 'text-success-700 bg-success-50' },
  login_failed: { icon: ShieldAlert, label: 'Failed sign-in', tone: 'text-danger-700 bg-danger-50' },
  logout: { icon: LogOut, label: 'Signed out', tone: 'text-ink-600 bg-ink-100' },
  password_change: { icon: KeyRound, label: 'Changed password', tone: 'text-brand-700 bg-brand-50' },
  session_revoke: { icon: UserX, label: 'Session ended', tone: 'text-warning-700 bg-warning-50' },
  account_unlock: { icon: Unlock, label: 'Account unlocked', tone: 'text-brand-700 bg-brand-50' },
};

const browserOf = (agent = '') => {
  if (!agent) return 'Unknown device';
  const browser = /Edg\//.test(agent) ? 'Edge' : /Chrome\//.test(agent) ? 'Chrome' : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'Browser';
  const os = /Windows/.test(agent) ? 'Windows' : /Mac OS/.test(agent) ? 'macOS' : /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Linux/.test(agent) ? 'Linux' : '';
  return os ? `${browser} on ${os}` : browser;
};
const when = (value) => (value ? `${formatDate(value)} · ${formatTime(value)}` : '—');

function Stat({ icon: Icon, label, value, hint, alert }) {
  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-ink-500">{label}</p>
        <span className={cn('flex size-9 items-center justify-center rounded-lg', alert ? 'bg-danger-50 text-danger-700' : 'bg-brand-50 text-brand-600')}><Icon className="size-[18px]" aria-hidden="true" /></span>
      </div>
      <p className="mt-2 font-display text-[28px] font-semibold leading-none tabular-nums text-ink-900">{formatNumber(value)}</p>
      {hint && <p className="mt-2 text-[13px] text-ink-500">{hint}</p>}
    </div>
  );
}

function ActivityChart({ activity }) {
  const max = Math.max(1, ...activity.map((day) => day.succeeded + day.failed));
  return (
    <div>
      <div className="flex h-44 items-end gap-1.5" role="img" aria-label="Sign-in attempts over the last 14 days">
        {activity.map((day) => {
          const total = day.succeeded + day.failed;
          return (
            <div key={day.day} className="group relative flex h-full flex-1 flex-col justify-end">
              <span className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-ink-900 px-2 py-1 text-[11px] text-white group-hover:block">
                {formatDate(day.day)} · {day.succeeded} ok · {day.failed} failed
              </span>
              <div className="flex w-full flex-col overflow-hidden rounded-md" style={{ height: `${Math.max(total ? 6 : 2, (total / max) * 100)}%` }}>
                {day.failed > 0 && <span className="bg-brand-600" style={{ flex: day.failed }} />}
                <span className={total ? 'bg-ink-300' : 'bg-ink-100'} style={{ flex: Math.max(day.succeeded, total ? 0 : 1) }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-ink-400"><span>{formatDate(activity[0]?.day)}</span><span>Today</span></div>
      <div className="mt-3 flex gap-4 text-xs text-ink-600">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-ink-300" />Successful</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand-600" />Failed</span>
      </div>
    </div>
  );
}

function Controls({ controls }) {
  const areas = [...new Set(controls.map((control) => control.area))];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 md:grid-cols-2">
      {areas.map((area) => (
        <div key={area}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">{area}</p>
          <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
            {controls.filter((control) => control.area === area).map((control) => {
              const state = CONTROL_STATE[control.status] ?? CONTROL_STATE.planned;
              const Icon = state.icon;
              return (
                <li key={control.key} className="flex gap-3 px-4 py-3">
                  <Icon className={cn('mt-0.5 size-[18px] shrink-0', state.className)} aria-label={state.label} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900">{control.title}</p>
                    <p className="mt-0.5 text-[13px] leading-5 text-ink-500">{control.detail}</p>
                    {control.hint && <p className="mt-1 text-[13px] text-warning-700">{control.hint}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function SecurityCenterPage() {
  useDocumentTitle('Security centre — Admin');
  const query = useSecurityOverview();
  const { revoke, unlock } = useSecurityActions();
  const { data: me } = useMe();
  const [ending, setEnding] = useState(null);

  const endSession = async () => {
    try {
      await revoke.mutateAsync(ending.id);
      toast.success(`Session of ${ending.fullName} ended`);
    } catch (error) { toast.error(error.message); }
    setEnding(null);
  };
  const unlockUser = async (user) => {
    try {
      await unlock.mutateAsync(user.id);
      toast.success(`${user.fullName} can sign in again`);
    } catch (error) { toast.error(error.message); }
  };

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Access control' }, { label: 'Security center' }]}
        title="Security center"
        description="Every safeguard protecting the university's data, live sign-in activity and the accounts and sessions that need attention."
        actions={<Button variant="secondary" onClick={() => query.refetch()} loading={query.isFetching}>Refresh</Button>}
      />
      <QueryState query={query}>
        {(data) => {
          const inForce = data.controls.filter((control) => control.status === 'on').length;
          return (
            <div className="space-y-6">
              {/* Posture */}
              <Reveal className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.25fr_2fr]">
                <section className="relative isolate overflow-hidden rounded-2xl bg-ink-900 p-6 text-white shadow-raised">
                  <span className="absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-brand-600/35 blur-3xl" aria-hidden="true" />
                  <div className="flex items-center gap-5">
                    <Ring value={data.score / 100} size={112} stroke={10} className="text-brand-400" trackClassName="text-white/10" label={`Security score ${data.score} of 100`}>
                      <span className="font-display text-[26px] font-semibold tabular-nums">{data.score}</span>
                      <span className="text-[11px] text-white/60">of 100</span>
                    </Ring>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">Security posture</p>
                      <p className="mt-1 font-display text-[22px] font-semibold">{data.grade}</p>
                      <p className="mt-1.5 text-sm text-white/70">{inForce} of {data.controls.length} controls in force</p>
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-3 gap-2 text-center">
                    {[['Users', data.stats.totalUsers], ['With admin roles', data.stats.adminUsers], ['Sign-ins today', data.stats.success24h]].map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
                        <p className="font-display text-lg font-semibold tabular-nums">{formatNumber(value)}</p>
                        <p className="text-[11px] text-white/60">{label}</p>
                      </div>
                    ))}
                  </div>
                </section>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
                  <Stat icon={Monitor} label="Active sessions" value={data.stats.activeSessions} hint="Signed in across all portals" />
                  <Stat icon={ShieldAlert} label="Failed sign-ins (24 h)" value={data.stats.failed24h} hint="Wrong password or unknown account" alert={data.stats.failed24h > 20} />
                  <Stat icon={Lock} label="Locked accounts" value={data.stats.lockedAccounts} hint="Locked for 15 min after 5 failures" alert={data.stats.lockedAccounts > 0} />
                  <Stat icon={KeyRound} label="Must change password" value={data.stats.mustChange} hint="New or reset accounts" />
                </div>
              </Reveal>

              <Reveal index={1} className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[2fr_1fr]">
                <Panel title="Sign-in activity" description="Successful and failed sign-ins, last 14 days">
                  <ActivityChart activity={data.activity} />
                </Panel>
                <Panel title="Top failing sources" description="IP addresses with failed sign-ins today">
                  {data.failedByIp.length === 0 ? (
                    <p className="flex items-center gap-2 text-sm text-ink-500"><CheckCircle2 className="size-4 text-success-700" />No failed sign-ins today.</p>
                  ) : (
                    <ul className="space-y-3">
                      {data.failedByIp.map((row) => (
                        <li key={row.ip ?? 'unknown'} className="flex items-center gap-3">
                          <span className="flex size-8 items-center justify-center rounded-lg bg-ink-100 text-ink-600"><Globe className="size-4" /></span>
                          <div className="min-w-0 flex-1"><p className="truncate font-mono text-[13px] text-ink-900">{row.ip ?? 'Unknown'}</p><p className="text-xs text-ink-500">Last {formatTime(row.lastAttempt)}</p></div>
                          <Badge intent={row.attempts >= 10 ? 'danger' : 'warning'}>{row.attempts} failed</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              </Reveal>

              <Reveal index={2}>
                <Panel title="Security controls" description="Safeguards in force right now — read from the live server configuration">
                  <Controls controls={data.controls} />
                </Panel>
              </Reveal>

              <Reveal index={3} className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[3fr_2fr]">
                <Panel title="Active sessions" description="Everyone signed in now. End a session to sign that device out immediately." bodyClassName="p-0">
                  {data.sessions.length === 0 ? <p className="p-5 text-sm text-ink-500">No active sessions.</p> : (
                    <ul className="divide-y divide-ink-100">
                      {data.sessions.map((session) => (
                        <li key={session.id} className="flex items-center gap-3 px-5 py-3">
                          <span className="flex size-9 items-center justify-center rounded-lg bg-ink-100 text-ink-600"><Monitor className="size-4" /></span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink-900">{session.fullName} <span className="font-normal text-ink-500">· {humanize(session.portal)} portal</span></p>
                            <p className="truncate text-xs text-ink-500">{browserOf(session.userAgent)} · <span className="font-mono">{session.ip ?? '—'}</span> · last seen {when(session.lastSeenAt)}</p>
                          </div>
                          {hasPermission(me, 'access.sessions.delete') && <Button variant="ghost" size="sm" onClick={() => setEnding(session)}>End</Button>}
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
                <Panel title="Accounts at risk" description="Locked, or with 3+ failed sign-ins in a row" bodyClassName="p-0">
                  {data.atRiskAccounts.length === 0 ? (
                    <p className="flex items-center gap-2 p-5 text-sm text-ink-500"><ShieldCheck className="size-4 text-success-700" />No accounts at risk.</p>
                  ) : (
                    <ul className="divide-y divide-ink-100">
                      {data.atRiskAccounts.map((user) => {
                        const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date();
                        return (
                          <li key={user.id} className="flex items-center gap-3 px-5 py-3">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-ink-900">{user.fullName}</p>
                              <p className="truncate text-xs text-ink-500">{user.email} · {user.failedLoginCount} failed</p>
                            </div>
                            {locked ? <Badge intent="danger" dot>Locked</Badge> : <Badge intent="warning" dot>Watch</Badge>}
                            {hasPermission(me, 'access.users.manage') && <Button variant="secondary" size="sm" onClick={() => unlockUser(user)} loading={unlock.isPending && unlock.variables === user.id}>Unlock</Button>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Panel>
              </Reveal>

              <Reveal index={4}>
                <Panel title="Recent security events" description="From the append-only audit trail">
                  {data.events.length === 0 ? <p className="text-sm text-ink-500">No security events yet.</p> : (
                    <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[15px] before:top-2 before:w-px before:bg-ink-200">
                      {data.events.map((event) => {
                        const meta = EVENT_META[event.action] ?? { icon: Users, label: humanize(event.action), tone: 'text-ink-600 bg-ink-100' };
                        const Icon = meta.icon;
                        return (
                          <li key={event.id} className="relative flex gap-3">
                            <span className={cn('relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white', meta.tone)}><Icon className="size-4" aria-hidden="true" /></span>
                            <div className="min-w-0 pt-1">
                              <p className="text-sm text-ink-900"><span className="font-semibold">{event.actorName ?? 'Unknown user'}</span> — {meta.label.toLowerCase()}</p>
                              <p className="text-xs text-ink-500">{when(event.createdAt)} · {browserOf(event.userAgent)} · <span className="font-mono">{event.ip ?? '—'}</span></p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </Panel>
              </Reveal>
            </div>
          );
        }}
      </QueryState>
      <ConfirmDialog open={Boolean(ending)} onOpenChange={(open) => !open && setEnding(null)} title={`End ${ending?.fullName ?? ''}'s session?`}
        description="That device is signed out immediately and must sign in again." confirmLabel="End session" loading={revoke.isPending} onConfirm={endSession} />
    </div>
  );
}
