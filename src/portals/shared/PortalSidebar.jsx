import { Tooltip } from 'radix-ui';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { BrandMark } from '@/portals/admin/components/Brand';

export const isOpenPage = (item, pathname) => (item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`));
const foldButton = 'flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none';

/**
 * Sidebar of the student and teacher portals — docs/10 §7.1a. `collapsed` shows icons only; a titled group folds.
 * The group of the open page is always unfolded, so the person sees where they are.
 */
export function PortalSidebar({ label, home, sections, collapsed = false, onCollapse, onClose, folded, onFold }) {
  const { pathname } = useLocation();
  return (
    <div className="flex h-full flex-col bg-white">
      <div className={cn('flex shrink-0 items-center', collapsed ? 'flex-col gap-2 pb-1 pt-4' : 'h-[72px] gap-3 pl-5 pr-3')}>
        <Link to={home} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:shadow-focus focus-visible:outline-none" aria-label={`Northbridge, ${label}`}>
          <BrandMark />{!collapsed && <span className="min-w-0 leading-tight"><span className="block font-display text-[15px] font-semibold text-ink-900">Northbridge</span><span className="block text-[12px] text-ink-500">{label}</span></span>}
        </Link>
        {onClose
          ? <button type="button" onClick={onClose} className={foldButton} aria-label="Close menu"><X className="size-5" aria-hidden="true" /></button>
          : <button type="button" onClick={onCollapse} className={foldButton} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed ? <ChevronsRight className="size-[18px]" aria-hidden="true" /> : <ChevronsLeft className="size-[18px]" aria-hidden="true" />}</button>}
      </div>
      <nav aria-label={label} className="flex-1 overflow-y-auto px-3 py-3 [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--color-ink-300)_transparent]">
        {sections.map((section, index) => {
          const current = section.items.some((item) => isOpenPage(item, pathname));
          const open = collapsed || !section.title || current || !folded.includes(section.title);
          return (
            <div key={section.title ?? 'home'} className={cn(index > 0 && (collapsed ? 'mt-2 border-t border-ink-100 pt-2' : 'mt-4'))}>
              {section.title && !collapsed && (
                <button type="button" onClick={() => onFold(section.title)} aria-expanded={open} disabled={current}
                  className="mb-1 flex h-8 w-full items-center justify-between rounded-lg px-3 text-[12.5px] font-medium text-ink-500 transition enabled:hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none">
                  {section.title}{!current && <ChevronDown className={cn('size-4 text-ink-400 transition-transform', !open && '-rotate-90')} aria-hidden="true" />}
                </button>
              )}
              {open && <div className="space-y-0.5">{section.items.map((item) => <SideLink key={item.to} item={item} collapsed={collapsed} />)}</div>}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

function SideLink({ item, collapsed }) {
  const Icon = item.icon;
  const link = (
    <NavLink to={item.to} end={item.end} className={({ isActive }) => cn('group relative flex h-10 items-center gap-3 rounded-lg text-[14px] font-medium transition-colors focus-visible:shadow-focus focus-visible:outline-none', collapsed ? 'justify-center' : 'px-3', isActive ? 'bg-ink-100 text-ink-900' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}>
      {({ isActive }) => (
        <>
          <Icon className={cn('size-[18px] shrink-0', isActive ? 'text-brand-600' : 'text-ink-500 group-hover:text-ink-700')} aria-hidden="true" />
          <span className={collapsed ? 'sr-only' : 'flex-1 truncate'}>{item.label}</span>
          {item.badge > 0 && (collapsed
            ? <span className="absolute right-2 top-1.5 size-2 rounded-full bg-brand-600" aria-label={`${item.badge} new`} />
            : <span className="rounded-full bg-brand-600 px-1.5 text-[11px] font-semibold tabular-nums leading-[18px] text-white">{item.badge}</span>)}
        </>
      )}
    </NavLink>
  );
  if (!collapsed) return link;
  return (
    <Tooltip.Root delayDuration={150}>
      <Tooltip.Trigger asChild><span className="block">{link}</span></Tooltip.Trigger>
      <Tooltip.Portal><Tooltip.Content side="right" sideOffset={10} className="z-[60] rounded-md bg-ink-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-raised">{item.label}</Tooltip.Content></Tooltip.Portal>
    </Tooltip.Root>
  );
}
