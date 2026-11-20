import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { StatStrip } from './StatStrip';
import { TableToolbar } from './TableToolbar';
import { Pagination } from './Pagination';
import type {
  FilterTab,
  StatCardData,
  TableColumn,
  TableLayoutAction,
  TableSelectionProps,
  TableSort,
} from './types';

const hideBelowClass: Record<NonNullable<TableColumn<unknown>['hideBelow']>, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
};

const checkboxClass =
  'h-4 w-4 cursor-pointer rounded-[5px] border-line accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 12, 25, 50];

interface TableLayoutProps<T> extends TableSelectionProps<T> {
  /** Small "Dashboard / Shipments" style breadcrumb above the title. */
  eyebrow?: string;
  title: string;
  description?: string;
  primaryAction?: TableLayoutAction;
  secondaryActions?: ReactNode;

  stats?: StatCardData[];

  tabs?: FilterTab[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;

  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  emptyState?: ReactNode;

  /** Current sort. Columns with `sortable: true` become sort buttons. */
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;

  page?: number;
  pageSize?: number;
  /** Choices shown in the "Show [n]" dropdown. Defaults to [10, 12, 25, 50]. */
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  totalCount?: number;
  onPageChange?: (page: number) => void;
}

/**
 * Single shared "list page" shell: header + stat cards + tab/search toolbar
 * + table + footer (page size + pagination). Every admin table page should
 * render this instead of hand-building its own header/table/pagination markup —
 * pass it columns and rows and it inherits the shared coral/ShipNow-pattern
 * look automatically.
 *
 * Pass `selectable` + `selectedKeys` + `onSelectedKeysChange` to add a
 * checkbox column and a bulk-action bar. Select-all applies to the rows
 * currently shown; selections on other pages are preserved.
 *
 * Pass `sort` + `onSortChange` and mark columns `sortable` for sortable
 * headers. Clicking cycles asc <-> desc; sorting itself is up to the parent.
 *
 * See AdminStudentsPage.tsx for a full usage example.
 */
export function TableLayout<T>({
  eyebrow,
  title,
  description,
  primaryAction,
  secondaryActions,
  stats,
  tabs,
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filters,
  columns,
  rows,
  rowKey,
  onRowClick,
  isLoading,
  emptyState,
  sort,
  onSortChange,
  page,
  pageSize,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  onPageSizeChange,
  totalCount,
  onPageChange,
  selectable = false,
  selectedKeys = [],
  onSelectedKeysChange,
  bulkActions,
}: TableLayoutProps<T>) {
  const PrimaryIcon = primaryAction?.icon;

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const selectedRows = useMemo(
    () => rows.filter((row) => selectedSet.has(rowKey(row))),
    [rows, rowKey, selectedSet]
  );
  const visibleSelectedCount = selectedRows.length;
  const allSelected = rows.length > 0 && visibleSelectedCount === rows.length;
  const someSelected = visibleSelectedCount > 0 && !allSelected;
  const selectedCount = selectedKeys.length;
  const columnCount = columns.length + (selectable ? 1 : 0);

  const sizeChoices = useMemo(() => {
    const all = pageSize ? [...pageSizeOptions, pageSize] : pageSizeOptions;
    return [...new Set(all)].sort((a, b) => a - b);
  }, [pageSizeOptions, pageSize]);

  const showFooter =
    typeof page === 'number' &&
    !!pageSize &&
    typeof totalCount === 'number' &&
    !!onPageChange;

  const toggleAll = () => {
    if (!onSelectedKeysChange) return;
    const visibleKeys = rows.map(rowKey);
    if (allSelected) {
      const visible = new Set(visibleKeys);
      onSelectedKeysChange(selectedKeys.filter((key) => !visible.has(key)));
    } else {
      onSelectedKeysChange([...new Set([...selectedKeys, ...visibleKeys])]);
    }
  };

  const toggleRow = (key: string) => {
    if (!onSelectedKeysChange) return;
    onSelectedKeysChange(
      selectedSet.has(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key]
    );
  };

  const handleSort = (key: string) => {
    if (!onSortChange) return;
    onSortChange({ key, dir: sort?.key === key && sort.dir === 'asc' ? 'desc' : 'asc' });
  };

  const handlePageSizeChange = (size: number) => {
    onPageSizeChange?.(size);
    // The current page may no longer exist at the new size; start over.
    onPageChange?.(1);
  };

  const toolbarActions =
    secondaryActions || primaryAction ? (
      <>
        {secondaryActions}
        {primaryAction && (
          <Button
            type="button"
            variant={primaryAction.variant === 'secondary' ? 'secondary' : 'soft'}
            size="sm"
            onClick={primaryAction.onClick}
            className={cn(
              primaryAction.variant !== 'secondary' && 'border-primary/25 font-semibold'
            )}
          >
            {PrimaryIcon && <PrimaryIcon className="h-4 w-4" />}
            {primaryAction.label}
          </Button>
        )}
      </>
    ) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description={description}
        count={totalCount ?? rows.length}
        breadcrumbs={
          eyebrow
            ? [...eyebrow.split('/').map((label) => ({ label: label.trim() })), { label: title }]
            : undefined
        }
      />

      {/* One white panel on the seashell page: KPI strip, tabs, toolbar, table, footer */}
      <Card className="overflow-hidden shadow-[0_1px_2px_rgba(80,40,10,0.05)]">
        {stats && stats.length > 0 && <StatStrip stats={stats} />}

        <TableToolbar
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={onTabChange}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          filters={filters}
          actions={toolbarActions}
        />

        <div className="overflow-x-auto">
          <table className="data-table w-full border-collapse text-left">
            <thead>
              <tr>
                {selectable && (
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={allSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someSelected;
                      }}
                      onChange={toggleAll}
                      disabled={isLoading || rows.length === 0}
                      aria-label={allSelected ? 'Deselect all rows' : 'Select all rows'}
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const isSortable = !!col.sortable && !!onSortChange;
                  const isActive = sort?.key === col.key;
                  const SortIcon = !isActive
                    ? ChevronsUpDown
                    : sort.dir === 'asc'
                      ? ChevronUp
                      : ChevronDown;
                  return (
                    <th
                      key={col.key}
                      aria-sort={
                        isSortable
                          ? isActive
                            ? sort.dir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                          : undefined
                      }
                      className={cn(
                        'whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle',
                        col.align === 'right' && 'text-right',
                        col.align === 'center' && 'text-center',
                        col.hideBelow && hideBelowClass[col.hideBelow]
                      )}
                    >
                      {isSortable ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg uppercase tracking-wider transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                            isActive && 'text-ink'
                          )}
                        >
                          {col.header}
                          <SortIcon
                            aria-hidden="true"
                            className={cn('h-3.5 w-3.5', isActive ? 'text-primary' : 'text-ink-subtle')}
                          />
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={columnCount} className="px-4 py-6">
                    <Skeleton className="h-10 w-full" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={columnCount} className="px-4 py-6">
                    {emptyState ?? <EmptyState title="No records found" className="border-0 py-8" />}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const key = rowKey(row);
                  const isSelected = selectable && selectedSet.has(key);
                  return (
                    <tr
                      key={key}
                      onClick={() => onRowClick?.(row)}
                      aria-selected={selectable ? isSelected : undefined}
                      className={cn('transition-colors', onRowClick && 'cursor-pointer')}
                    >
                      {selectable && (
                        <td className="w-10 px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className={checkboxClass}
                            checked={isSelected}
                            onChange={() => toggleRow(key)}
                            aria-label={`Select row ${key}`}
                          />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={cn(
                            'px-4 py-3.5 text-[13px] text-ink',
                            col.align === 'right' && 'text-right',
                            col.align === 'center' && 'text-center',
                            col.hideBelow && hideBelowClass[col.hideBelow],
                            col.className
                          )}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {showFooter && (
          <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span>Show</span>
              {onPageSizeChange ? (
                <div className="relative">
                  <select
                    value={pageSize}
                    onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                    aria-label="Rows per page"
                    className="h-8 cursor-pointer appearance-none rounded-lg border border-line bg-surface py-0 pl-2.5 pr-7 text-xs font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {sizeChoices.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle"
                  />
                </div>
              ) : (
                <span className="font-semibold text-ink">{pageSize}</span>
              )}
              <span>of {totalCount.toLocaleString()} results</span>
            </div>
            {/* Pagination renders its own count text and border; hide both so
                the left-hand "Show [n] of N results" is the single source. */}
            <div className="[&>div]:border-0 [&>div]:p-0 [&>div>span]:hidden">
              <Pagination
                page={page}
                pageSize={pageSize}
                totalCount={totalCount}
                onPageChange={onPageChange}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Floating bulk-action bar */}
      {selectable && selectedCount > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-slate-900 px-2 py-1.5 text-white shadow-2xl animate-in fade-in slide-in-from-bottom-2"
        >
          <span className="whitespace-nowrap px-3 text-xs text-white/70">
            Selected: <span className="font-semibold text-white">{selectedCount}</span>
          </span>
          {bulkActions && (
            <div className="flex items-center gap-0.5 border-l border-white/15 pl-1 [&_button]:border-0! [&_button]:bg-transparent! [&_button]:text-white! [&_button]:shadow-none! [&_button:hover]:bg-white/10!">
              {bulkActions(selectedRows)}
            </div>
          )}
          <button
            type="button"
            onClick={() => onSelectedKeysChange?.([])}
            className="ml-1 whitespace-nowrap rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-danger transition-colors hover:bg-white/90"
          >
            Discard
          </button>
        </div>
      )}
    </div>
  );
}