import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FilterTab } from './types';
import { Input } from '@/components/ui/input';

interface TableToolbarProps {
  tabs?: FilterTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Extra controls rendered after search (filter dropdown, date range, etc.) */
  filters?: ReactNode;
  /** Right-aligned buttons (import / export / add ...). */
  actions?: ReactNode;
}

/** Underlined tab row ("All / Open / Resolved") followed by a search +
 * filters + actions row, sitting directly above the table. */
export function TableToolbar({
  tabs,
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search…',
  filters,
  actions,
}: TableToolbarProps) {
  const hasTabs = !!tabs && tabs.length > 0;
  const hasControls = !!onSearchChange || !!filters || !!actions;

  return (
    <div>
      {hasTabs && (
        <div role="tablist" className="flex items-center gap-1 overflow-x-auto border-b border-line px-3">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange?.(tab.id)}
                className={cn(
                  '-mb-px inline-flex items-center whitespace-nowrap border-b-2 px-3 py-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
                  active
                    ? 'border-primary text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                )}
              >
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={cn(
                      'ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none',
                      active ? 'bg-primary-soft text-primary' : 'bg-neutral-soft text-ink-subtle'
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {hasControls && (
        <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            {onSearchChange && (
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <Input
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-lg border-transparent bg-neutral-soft py-2 pl-9 pr-3 text-[13px] text-ink placeholder:text-ink-subtle focus:bg-surface"
                />
              </div>
            )}
            {filters}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
    </div>
  );
}
