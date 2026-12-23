import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, Copy, KeyRound, Laptop, Smartphone } from 'lucide-react';
import { Badge, Button, Dialog } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';
import { deviceOf, ipText } from '../words';

const initials = (name = '') => name.replace(/^(Prof\.|Dr\.|Mr\.|Ms\.|Engr\.)\s*/gi, '').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function Avatar({ name, size = 'md' }) {
  return <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-brand-50 font-semibold text-brand-700', size === 'lg' ? 'size-14 text-[17px]' : 'size-9 text-[12px]')} aria-hidden="true">{initials(name)}</span>;
}

export function PersonCell({ id, name, detail }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar name={name} />
      <span className="min-w-0">
        {id ? <Link to={`/admin/access/users/${id}`} className="block truncate font-medium text-ink-900 hover:text-brand-700">{name}</Link> : <span className="block truncate font-medium text-ink-900">{name}</span>}
        <span className="block truncate text-[12.5px] text-ink-500">{detail}</span>
      </span>
    </span>
  );
}

export function RoleChips({ roles, max = 2 }) {
  if (!roles?.length) return <span className="text-[13px] text-ink-400">None</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {roles.slice(0, max).map((role) => <Badge key={role.id} intent={!role.inForce ? 'neutral' : role.code === 'SUPER_ADMIN' ? 'gold' : 'brand'} className={cn(!role.inForce && 'line-through')}>{role.name}{role.scopeCode && ` · ${role.scopeCode}`}</Badge>)}
      {roles.length > max && <Badge>+{roles.length - max}</Badge>}
    </span>
  );
}

export function AccountState({ user }) {
  if (user.status !== 'active') return <Badge intent="danger" dot>Disabled</Badge>;
  if (user.isLocked) return <Badge intent="warning" dot>Locked</Badge>;
  return <Badge intent="success" dot>Active</Badge>;
}

export function Device({ agent, ip }) {
  const device = deviceOf(agent ?? '');
  const Icon = device.mobile ? Smartphone : Laptop;
  return (
    <span className="flex items-center gap-2.5">
      <Icon className="size-[18px] shrink-0 text-ink-400" aria-hidden="true" />
      <span><span className="block text-[13.5px] text-ink-900">{device.browser}{device.system && ` on ${device.system}`}</span>{ip && <span className="block text-[12.5px] text-ink-500">{ipText(ip)}</span>}</span>
    </span>
  );
}

export const roleDates = (role) => (role.validTo ? `${role.validFrom ? `${formatDate(role.validFrom)} to` : 'Until'} ${formatDate(role.validTo)}` : role.validFrom ? `From ${formatDate(role.validFrom)}` : 'No end date');

/** SE1, SE4 — the one time the temporary password is visible. Closing needs a deliberate click, so it is not lost by accident. */
export function TemporaryPasswordDialog({ result, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!result) return null;
  const copy = async () => {
    try { await navigator.clipboard.writeText(`Username: ${result.username}\nTemporary password: ${result.temporaryPassword}`); setCopied(true); } catch { toast.error('Copy did not work. Select the text instead.'); }
  };
  return (
    <Dialog open locked className="max-w-md" title="Give these sign-in details to the person" description="The password is shown only now. They must choose their own at the first sign-in.">
      <dl className="divide-y divide-ink-100 rounded-xl border border-ink-200 bg-ink-25">
        <div className="px-4 py-3"><dt className="text-[12.5px] text-ink-500">Username</dt><dd className="mt-0.5 font-mono text-[15px] text-ink-900">{result.username}</dd></div>
        <div className="px-4 py-3"><dt className="text-[12.5px] text-ink-500">Temporary password</dt><dd className="mt-0.5 flex items-center gap-2 font-mono text-[19px] font-semibold text-ink-900"><KeyRound className="size-4 text-brand-600" aria-hidden="true" />{result.temporaryPassword}</dd></div>
      </dl>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? 'Copied' : 'Copy both'}</Button>
        <Button onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  );
}

/** A thin row of cells, one per module: how much of each module a role opens. */
export function CoverageStrip({ modules, totals }) {
  return (
    <span className="flex items-end gap-[3px]" role="img" aria-label={totals.filter(([code]) => modules[code]).map(([, name]) => name).join(', ') || 'No access'}>
      {totals.map(([code, name, total]) => {
        const share = (modules[code] ?? 0) / total;
        return <span key={code} title={`${name}: ${modules[code] ?? 0} of ${total}`} className={cn('h-6 w-2.5 rounded-[3px]', share === 0 ? 'bg-ink-100' : share < 0.4 ? 'bg-brand-200' : share < 1 ? 'bg-brand-400' : 'bg-brand-700')} />;
      })}
    </span>
  );
}
