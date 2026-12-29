import { useEffect, useId, useRef } from 'react';
import { DropdownMenu, Tooltip } from 'radix-ui';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronDown, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/**
 * The one sidebar of the admin, student and teacher portals — docs/10 §7.1b and §12.4.
 * `groups`: [{ title?, foldable?, items: [{ key, label, to, icon, active, badge?, children?: [{ key, label, to, active }] }] }].
 * `light` = the white menu of the admin portal.
 * An item with several `children` lists them underneath while it is active (and as a flyout when collapsed).
 * On a short screen the rows tighten and the group headings become hairlines, so every module stays in view.
 */
export function SidebarNav({ brand, label, home, groups, light = false, collapsed = false, folded = [], onFold, onClose, onNavigate }) {
  const pill = useId();
  const reduce = useReducedMotion();
  const nav = useRef(null);
  const close = onNavigate ?? onClose;
  const activeKey = groups.flatMap((group) => group.items).find((item) => item.active)?.key;

  // Bring the open module, with its pages, into view without moving the page itself.
  useEffect(() => {
    const box = nav.current;
    const item = box?.querySelector('[data-open-item]');
    if (!item) return;
    const over = item.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 12;
    const under = item.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
    if (over > 0) box.scrollTop += Math.min(over, under); else if (under < 0) box.scrollTop += under;
  }, [activeKey, collapsed]);

  return (
    <div className={cn('flex h-full flex-col border-r border-side-line bg-side-900 text-side-text', light && 'menu-light')}>
      <div className={cn('flex h-14 shrink-0 items-center gap-3 border-b border-side-line', collapsed ? 'justify-center px-0' : 'px-4')}>
        <Link to={home} onClick={close} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-side-accent" aria-label={`Northbridge, ${label}`}>
          <span className={cn(collapsed && 'mx-auto')}>{brand}</span>
          {!collapsed && <span className="min-w-0 leading-tight"><span className="block truncate font-display text-[14.5px] font-semibold text-side-strong">Northbridge</span><span className="block truncate text-[12px] text-side-muted">{label}</span></span>}
        </Link>
        {onClose && <button type="button" onClick={onClose} className="flex size-9 items-center justify-center rounded-lg text-side-muted hover:bg-side-hover hover:text-side-strong" aria-label="Close menu"><X className="size-5" aria-hidden="true" /></button>}
      </div>
      <nav ref={nav} aria-label={label} className="flex-1 overflow-y-auto px-2.5 py-3 [scrollbar-width:none] short:py-1.5">
        {groups.map((group, index) => {
          const current = group.items.some((item) => item.active);
          const open = collapsed || !group.foldable || current || !folded.includes(group.title);
          const heading = 'mb-1 flex h-6 w-full items-center justify-between px-2.5 text-[12px] font-medium text-side-muted';
          return (
            <div key={group.title ?? 'home'} className={cn(index > 0 && (collapsed ? 'mt-2 border-t border-side-line pt-2' : 'mt-4 short:mt-1 short:border-t short:border-side-line short:pt-1'))}>
              {group.title && !collapsed && (group.foldable && !current
                ? <button type="button" onClick={() => onFold(group.title)} aria-expanded={open} className={cn(heading, 'rounded-md transition hover:text-side-strong')}>{group.title}<ChevronDown className={cn('size-3.5 transition-transform', !open && '-rotate-90')} aria-hidden="true" /></button>
                : <p className={cn(heading, 'short:sr-only')}>{group.title}</p>)}
              {open && <ul className="space-y-px">{group.items.map((item) => <li key={item.key} data-open-item={item.active || undefined}><Item item={item} collapsed={collapsed} pill={pill} reduce={reduce} onNavigate={close} /></li>)}</ul>}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

const row = 'group relative isolate flex h-9 w-full items-center gap-2.5 rounded-lg text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-side-accent short:h-7 short:text-[13px]';

function Item({ item, collapsed, pill, reduce, onNavigate }) {
  const Icon = item.icon;
  const several = item.children?.length > 1;
  const link = (
    <Link to={item.to} onClick={onNavigate} aria-current={item.active ? 'page' : undefined}
      className={cn(row, collapsed ? 'justify-center' : 'px-2.5', item.active ? 'text-night-0' : 'text-side-text hover:bg-side-hover hover:text-side-strong')}>
      {item.active && <motion.span layoutId={pill} transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 40 }} className="absolute inset-0 -z-10 rounded-lg bg-side-active" aria-hidden="true" />}
      <Icon className={cn('size-[17px] shrink-0', item.active ? 'text-night-0' : 'text-side-muted group-hover:text-side-strong')} strokeWidth={1.75} aria-hidden="true" />
      <span className={collapsed ? 'sr-only' : 'flex-1 truncate'}>{item.label}</span>
      {item.badge > 0 && (collapsed
        ? <span className="absolute right-2 top-1.5 size-2 rounded-full bg-side-accent" aria-label={`${item.badge} new`} />
        : <span className="rounded-full bg-side-accent px-1.5 text-[11px] font-semibold tabular-nums leading-[17px] text-side-900">{item.badge}</span>)}
    </Link>
  );

  if (collapsed && several) {
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className={cn(row, 'justify-center', item.active ? 'bg-side-active text-night-0' : 'text-side-muted hover:bg-side-hover hover:text-side-strong')} aria-label={item.label}>
          <Icon className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />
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
        <ul className="ml-[18px] mt-1 animate-[page-in_220ms_var(--ease-out-soft)] border-l border-side-line pb-1 pl-2.5">
          {item.children.map((child) => (
            <li key={child.key}>
              <Link to={child.to} onClick={onNavigate} aria-current={child.active ? 'true' : undefined}
                className={cn('relative flex h-8 items-center rounded-md px-2.5 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-side-accent short:h-[26px]', child.active ? 'font-medium text-side-strong' : 'text-side-muted hover:text-side-strong')}>
                {child.active && <span className="absolute -left-[11px] h-4 w-0.5 bg-side-accent" aria-hidden="true" />}
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
