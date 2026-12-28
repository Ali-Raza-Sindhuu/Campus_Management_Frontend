import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Laptop, LogOut, ShieldCheck, Smartphone } from 'lucide-react';
import { useChangePassword, useMe, useRevokeSession, useSessions } from '@/features/identity/queries';
import { Badge, Button, Field, Input, PageHeader, QueryState, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate, formatTime, humanize } from '@/shared/lib/format';
import { applyServerErrors, zodResolver } from '@/shared/lib/forms';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Avatar } from '../components/Brand';
import { TwoStep } from '@/features/identity/components/TwoStep';
import { PasswordStrength } from '@/features/identity/components/PasswordStrength';
import { passwordSchema } from '@/features/identity/password';

const tabs = [['profile', 'Profile'], ['security', 'Security'], ['roles', 'Roles & access']];

function Row({ label, children }) {
  return <div className="grid gap-1 py-3.5 sm:grid-cols-[200px_1fr]"><dt className="text-sm text-ink-500">{label}</dt><dd className="text-sm font-medium text-ink-900">{children ?? '—'}</dd></div>;
}

function ChangePasswordForm() {
  const change = useChangePassword();
  const { register, handleSubmit, setError, reset, watch, formState: { errors } } = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
  const onSubmit = ({ currentPassword, newPassword }) => change.mutate({ currentPassword, newPassword }, {
    onSuccess: () => { reset(); toast.success('Password updated. Other sessions were signed out.'); },
    onError: (error) => { if (!applyServerErrors(error, setError)) toast.error(error.message); },
  });
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-md space-y-4">
      <Field label="Current password" error={errors.currentPassword?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="current-password" {...register('currentPassword')} />}</Field>
      <Field label="New password" error={errors.newPassword?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="new-password" {...register('newPassword')} />}</Field>
      <PasswordStrength value={watch('newPassword')} />
      <Field label="Confirm new password" error={errors.confirmPassword?.message}>{(field) => <Input id={field.id} invalid={field.invalid} aria-describedby={field.describedBy} type="password" autoComplete="new-password" {...register('confirmPassword')} />}</Field>
      <Button type="submit" loading={change.isPending}>Update password</Button>
    </form>
  );
}

function Sessions() {
  const sessions = useSessions();
  const revoke = useRevokeSession();
  return (
    <QueryState query={sessions} loading={<Skeleton className="h-32" />}>
      {(list) => (
        <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200">
          {list.map((session) => {
            const mobile = /mobile|android|iphone/i.test(session.userAgent ?? '');
            const Icon = mobile ? Smartphone : Laptop;
            const browser = (session.userAgent ?? '').match(/(Edg|Chrome|Firefox|Safari|curl)\/[\d.]+/)?.[0]?.replace('Edg', 'Edge').split('/')[0] ?? 'Unknown browser';
            return (
              <li key={session.id} className="flex items-center gap-4 p-4">
                <span className="flex size-10 items-center justify-center rounded-lg bg-ink-100 text-ink-600"><Icon className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-ink-900">{browser} · {humanize(session.portal)} portal{session.isCurrent && <Badge intent="success" dot>This device</Badge>}</span>
                  <span className="block text-xs text-ink-500">{session.ip ?? 'Unknown IP'} · signed in {formatDate(session.createdAt)} {formatTime(session.createdAt)} · active {formatTime(session.lastSeenAt)}</span>
                </span>
                {!session.isCurrent && (
                  <Button variant="secondary" size="sm" loading={revoke.isPending && revoke.variables === session.id}
                    onClick={() => revoke.mutate(session.id, { onSuccess: () => toast.success('Session signed out'), onError: (error) => toast.error(error.message) })}>
                    <LogOut aria-hidden="true" />Sign out
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </QueryState>
  );
}

/** A-004 My profile — docs/13 §2. */
export default function ProfilePage() {
  useDocumentTitle('My profile · Admin');
  const { data: me } = useMe();
  const [params, setParams] = useSearchParams();
  const tab = tabs.some(([value]) => value === params.get('tab')) ? params.get('tab') : 'profile';
  if (!me) return null;
  const byModule = me.permissions.reduce((groups, code) => { const module = code.split('.')[0]; groups[module] = (groups[module] ?? 0) + 1; return groups; }, {});

  return (
    <>
      <PageHeader title="My profile" breadcrumbs={[{ label: 'Dashboard', to: '/admin' }, { label: 'My profile' }]} />
      <div className="mb-6 flex items-center gap-5 rounded-2xl border border-ink-200 bg-white p-6">
        <Avatar name={me.user.fullName} size="lg" />
        <div>
          <p className="font-display text-xl font-semibold">{me.user.fullName}</p>
          <p className="text-sm text-ink-500">@{me.user.username} · {me.user.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{me.roles.map((role) => <Badge key={role.code + role.scopeType} intent="brand">{role.name}</Badge>)}</div>
        </div>
      </div>
      <div role="tablist" aria-label="Profile sections" className="mb-6 flex gap-6 border-b border-ink-200">
        {tabs.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setParams(value === 'profile' ? {} : { tab: value })}
            className={cn('-mb-px border-b-2 px-1 pb-3 text-sm font-semibold transition', tab === value ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-800')}>{label}</button>
        ))}
      </div>
      <div className="rounded-2xl border border-ink-200 bg-white p-6">
        {tab === 'profile' && (
          <dl className="divide-y divide-ink-100">
            <Row label="Full name">{me.user.fullName}</Row>
            <Row label="Username"><span className="font-mono">{me.user.username}</span></Row>
            <Row label="Official email">{me.user.email}</Row>
            <Row label="Phone">{me.user.phone}</Row>
            <Row label="Last sign-in">{me.user.lastLoginAt ? `${formatDate(me.user.lastLoginAt)} at ${formatTime(me.user.lastLoginAt)}` : null}</Row>
            <Row label="Session timeout">{me.session.idleMinutes} minutes of inactivity</Row>
          </dl>
        )}
        {tab === 'security' && (
          <div className="grid gap-10 xl:grid-cols-[1fr_1.3fr]">
            <section className="border-b border-ink-100 pb-8 xl:col-span-2"><h2 className="mb-4 text-base font-semibold">Two-step sign-in</h2><TwoStep /></section>
            <section><h2 className="text-base font-semibold">Change password</h2><p className="mb-5 mt-1 text-sm text-ink-500">Changing your password signs out your other sessions.</p><ChangePasswordForm /></section>
            <section><h2 className="text-base font-semibold">Active sessions</h2><p className="mb-5 mt-1 text-sm text-ink-500">Devices currently signed in to your account.</p><Sessions /></section>
          </div>
        )}
        {tab === 'roles' && (
          <div className="space-y-6">
            <ul className="grid gap-3 md:grid-cols-2">
              {me.roles.map((role) => (
                <li key={role.code + role.scopeType} className="flex items-center gap-3 rounded-lg border border-ink-200 p-4">
                  <ShieldCheck className="size-5 text-brand-600" aria-hidden="true" />
                  <span className="flex-1"><span className="block font-semibold">{role.name}</span><span className="text-xs text-ink-500">{role.code} · scope {humanize(role.scopeType)}</span></span>
                </li>
              ))}
            </ul>
            <div>
              <h2 className="text-base font-semibold">Permissions by module</h2>
              <p className="mt-1 text-sm text-ink-500">{me.isSuperAdmin ? 'Super Admin passes every permission check.' : 'What your roles allow, grouped by module.'} {me.permissions.length} permissions in total.</p>
              <ul className="mt-4 flex flex-wrap gap-2">{Object.entries(byModule).map(([module, count]) => <li key={module} className="rounded-full bg-ink-100 px-3 py-1 text-sm text-ink-700">{humanize(module)} <span className="font-semibold text-ink-900">{count}</span></li>)}</ul>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
