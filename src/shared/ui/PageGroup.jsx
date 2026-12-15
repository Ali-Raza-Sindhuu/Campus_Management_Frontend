import { createContext, useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

/**
 * Page groups — docs/10 §5.3 (v2.1). When several pages form one workspace (Structure → Faculties | Departments | Programmes),
 * the portal shell renders <PageGroupHeader> once above them and provides this context; each page's PageHeader then
 * collapses to a single row (description · actions) so the title and tabs never repeat or jump when switching.
 */
const PageGroupContext = createContext(null);

export const PageGroupProvider = PageGroupContext.Provider;
export const useInPageGroup = () => useContext(PageGroupContext) !== null;

/** Group title + segmented tabs. `items`: [{ id, label, to, end? }]. */
export function PageGroupHeader({ title, items }) {
  return (
    <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-ink-900">{title}</h1>
      <nav aria-label={`${title} pages`} className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-ink-100/80 p-1 [scrollbar-width:none]">
        {items.map((item) => (
          <NavLink
            key={item.id}
            to={item.to}
            end
            className={({ isActive }) => cn(
              'flex h-8 shrink-0 items-center rounded-md px-3.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150',
              isActive ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
