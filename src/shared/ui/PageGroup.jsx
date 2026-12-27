import { createContext, useContext, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

/**
 * Page groups — docs/10 §5.3 (v2.1). When several pages form one workspace (Structure → Faculties | Departments | Programmes),
 * the portal shell wraps them in <PageGroup>: one row with the title, the tabs and the actions of the open page. Each
 * page's PageHeader sends its actions to that row, so nothing repeats or jumps when switching.
 */
const PageGroupContext = createContext(null);

export const PageGroupProvider = PageGroupContext.Provider;
/** null outside a group; `slot` is the place for the page's actions when the group shows tabs. */
export const usePageGroup = () => useContext(PageGroupContext);

/** Title, segmented tabs and the open page's actions. `items`: [{ id, label, to }]; without them only the children. */
export function PageGroup({ title, items, children }) {
  const [slot, setSlot] = useState(null);
  return (
    <PageGroupContext.Provider value={items ? { slot } : null}>
      {items && <PageGroupHeader title={title} items={items} slotRef={setSlot} />}
      {children}
    </PageGroupContext.Provider>
  );
}

function PageGroupHeader({ title, items, slotRef }) {
  return (
    <header className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
      <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-ink-900">{title}</h1>
      <nav aria-label={`${title} pages`} className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-ink-100 p-1 [scrollbar-width:none]">
        {items.map((item) => (
          <NavLink
            key={item.id}
            to={item.to}
            end
            className={({ isActive }) => cn(
              'flex h-8 shrink-0 items-center rounded-md px-3.5 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150',
              isActive ? 'bg-white text-ink-900' : 'text-ink-500 hover:text-ink-900',
            )}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div ref={slotRef} className="flex flex-wrap items-center gap-2 empty:hidden sm:ml-auto" />
    </header>
  );
}
