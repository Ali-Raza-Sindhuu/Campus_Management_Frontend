import { useId } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/**
 * The one sidebar of the admin, student and teacher portals — docs/10 §7.1b.
 * `groups`: [{ title?, foldable?, items: [{ key, label, to, icon, active, badge?, children?: [{ key, label, to, active }] }] }].
 * An item with several `children` lists them underneath while it is active (and as a flyout when collapsed).
 */
export function SidebarNav({ brand, label, home, groups, collapsed = false, folded = [], onFold, onClose, onNavigate }) {
  const pill = useId();
  const reduce = useReducedMotion();
  const close = onNavigate ?? onClose;
  return (
    <div className="flex h-full flex-col bg-[image:var(--gradient-side)] text-side-text">
      <div className={cn('flex h-16 shrink-0 items-center gap-3 border-b border-side-line', collapsed ? 'justify-center px-0' : 'px-5')}>
        <Link to={home} onClick={close} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-side-accent" aria-label={`Northbridge, ${label}`}>
          <span className={cn(collapsed && 'mx-auto')}>{brand}</span>
          {!collapsed && <span className="min-w-0 leading-tight"><span className="block truncate font-display text-[15px] font-semibold text-side-strong">Northbridge</span><span className="block truncate text-[12px] text-side-muted">{label}</span></span>}
        </Link>
        {onClose && <button type="button" onClick={onClose} className="flex size-9 items-center justify-center rounded-lg text-side-muted hover:bg-side-hover hover:text-side-strong" aria-label="Close menu"><X className="size-5" aria-hidden="true" /></button>}
      </div>
      <nav aria-label={label} className="flex-1 overflow-y-auto px-3 py-4 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--color-side-line)_transparent]">
        {groups.map((group, index) => {
          const current = group.items.some((item) => item.active);
          const open = collapsed || !group.foldable || current || !folded.includes(group.title);
          const heading = 'mb-1.5 flex h-6 w-full items-center justify-between px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-side-muted';
          return (
            <div key={group.title ?? 'home'} className={cn(index > 0 && (collapsed ? 'mt-3 border-t border-side-line pt-3' : 'mt-5'))}>
              {group.title && !collapsed && (group.foldable && !current
                ? <button type="button" onClick={() => onFold(group.title)} aria-expanded={open} className={cn(heading, 'rounded-md transition hover:text-side-strong')}>{group.title}<ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden="true" /></button>
                : <p className={heading}>{group.title}</p>)}
              {open && <ul className="space-y-0.5">{group.items.map((item) => <li key={item.key}><Item item={item} collapsed={collapsed} pill={pill} reduce={reduce} onNavigate={close} /></li>)}</ul>}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

const row = 'group relative isolate flex h-10 w-full items-center gap-3 rounded-xl text-[14px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-side-accent';

function Item({ item, collapsed, pill, reduce, onNavigate }) {
  const Icon = item.icon;
  const several = item.children?.length > 1;
  const link = (
    <Link to={item.to} onClick={onNavigate} aria-current={item.active ? 'page' : undefined}
      className={cn(row, collapsed ? 'justify-center' : 'px-3', item.active ? 'text-side-strong' : 'text-side-text hover:bg-side-hover hover:text-side-strong')}>
      {item.active && <motion.span layoutId={pill} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }} className="absolute inset-0 -z-10 rounded-xl bg-side-active shadow-raised" aria-hidden="true" />}
      <Icon className={cn('size-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110', item.active ? 'text-side-accent' : 'text-side-muted group-hover:text-side-strong')} aria-hidden="true" />
      <span className={collapsed ? 'sr-only' : 'flex-1 truncate'}>{item.label}</span>
      {item.badge > 0 && (collapsed
        ? <span className="absolute right-2 top-2 size-2 rounded-full bg-side-accent" aria-label={`${item.badge} new`} />
        : <span className="rounded-full bg-side-accent px-1.5 text-[11px] font-bold tabular-nums leading-[18px] text-side-900">{item.badge}</span>)}
      {several && !collapsed && <ChevronDown className={cn('size-4 shrink-0 transition-transform', item.active ? 'text-side-strong' : '-rotate-90 text-side-muted')} aria-hidden="true" />}
    </Link>
  );

  if (collapsed && several) {
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={cn(row, 'justify-center', item.active ? 'bg-side-active text-side-strong' : 'text-side-muted hover:bg-side-hover')} aria-label={item.label}>
          <Icon className="size-[18px]" aria-hidden="true" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="right" sideOffset={12} align="start" className="z-[60] min-w-52 rounded-xl border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]">
            <DropdownMenu.Label className="px-2.5 py-1.5 text-xs font-semibold text-ink-500">{item.label}</DropdownMenu.Label>
            {item.children.map((child) => <DropdownMenu.Item key={child.key} asChild><Link to={child.to} className={cn('flex h-9 items-center rounded-lg px-2.5 text-sm outline-none data-[highlighted]:bg-ink-100', child.active ? 'font-semibold text-brand-700' : 'text-ink-700')}>{child.label}</Link></DropdownMenu.Item>)}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }
  if (collapsed) {
    return (
      <Tooltip.Root delayDuration={150}>
        <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
        <Tooltip.Portal><Tooltip.Content side="right" sideOffset={12} className="z-[60] rounded-md bg-ink-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-raised">{item.label}</Tooltip.Content></Tooltip.Portal>
      </Tooltip.Root>
    );
  }
  return (
    <>
      {link}
      {several && item.active && (
        <ul className="ml-[21px] mt-1 animate-[page-in_220ms_var(--ease-out-soft)] space-y-0.5 border-l border-side-line pl-3">
          {item.children.map((child) => (
            <li key={child.key}>
              <Link to={child.to} onClick={onNavigate} aria-current={child.active ? 'true' : undefined}
                className={cn('relative flex min-h-8 items-center rounded-lg px-2.5 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-side-accent', child.active ? 'bg-side-hover font-semibold text-side-strong' : 'text-side-muted hover:bg-side-hover hover:text-side-strong')}>
                {child.active && <span className="absolute -left-[13.5px] h-4 w-0.5 rounded-full bg-side-accent" aria-hidden="true" />}
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
