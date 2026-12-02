import type { ReactNode } from 'react';
import { ArrowUpDown, Ellipsis, Search, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Pagination } from '@/components/ui/data-table/Pagination';
import { ErrorState } from './ErrorState';
import { EmptyState } from './EmptyState';
import { TableSkeleton } from './TableSkeleton';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  render?: (value: unknown, row: T) => ReactNode;
}

export interface DataTableActionItem {
  key: string;
  label: string;
  icon?: ReactNode;
  variant?: 'default' | 'destructive';
  disabled?: boolean;
  onClick: () => void;
}

export interface DataTableFilterOption {
  value: string;
  label: string;
}

export interface DataTableFilterConfig {
  key: string;
  label: string;
  value: string;
  options?: DataTableFilterOption[];
  defaultLabel?: string;
  activeLabel?: string;
  customControl?: ReactNode;
  onChange: (value: string) => void;
}

export interface DataTableProps<T> {
  ariaLabel: string;
  entityPlural?: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => number | string;
  getRowLabel?: (row: T) => string;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  selectable?: boolean;
  selectedIds?: Set<number | string>;
  onToggleRow?: (id: number | string, checked: boolean) => void;
  onToggleAll?: (checked: boolean) => void;
  showIndex?: boolean;
  sort?: string;
  onSortChange?: (nextSort: string) => void;
  getRowActions?: (row: T) => DataTableActionItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: DataTableFilterConfig[];
  onClearAllFilters?: () => void;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value) ?? '—';
  return String(value);
}

export function DataTable<T>({
  ariaLabel,
  entityPlural,
  columns,
  rows,
  getRowId,
  getRowLabel,
  loading = false,
  error = '',
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no records to display.',
  emptyAction,
  selectable = false,
  selectedIds,
  onToggleRow,
  onToggleAll,
  showIndex = true,
  sort = '',
  onSortChange,
  getRowActions,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search by name, code or details',
  filters = [],
  onClearAllFilters,
}: DataTableProps<T>) {
  const pluralLabel = (entityPlural ?? ariaLabel).toLowerCase();
  const trimmedSearch = searchValue.trim();
  const activeFilters = filters.filter((filter) => Boolean(filter.value));
  const hasActiveFilters = Boolean(trimmedSearch) || activeFilters.length > 0;
  const showToolbar = Boolean(onSearchChange || filters.length > 0);
  const summaryText = !loading && !error && hasActiveFilters && rows.length === 0
    ? `No ${pluralLabel} match your filters`
    : `Showing ${rows.length.toLocaleString()} of ${totalCount.toLocaleString()} ${pluralLabel}`;

  const hasActions = Boolean(getRowActions && rows.some((row) => getRowActions(row).length > 0))
    || Boolean(getRowActions && (loading || rows.length === 0));
  const totalColumnCount = columns.length + (selectable ? 1 : 0) + (showIndex ? 1 : 0) + (hasActions ? 1 : 0);
  const allVisibleSelected = Boolean(
    selectable && rows.length > 0 && selectedIds && rows.every((row) => selectedIds.has(getRowId(row))),
  );

  const handleClearAll = () => {
    if (onClearAllFilters) {
      onClearAllFilters();
      return;
    }
    onSearchChange?.('');
    for (const filter of filters) filter.onChange('');
  };

  return (
    <div className="nb-academic-table-card overflow-hidden rounded-xl border border-line bg-surface">
      {showToolbar && (
        <div className="nb-academic-table-toolbar border-b border-line">
          <div className="nb-academic-table-toolbar-row">
            <div className="nb-academic-table-heading min-w-0">
              <p className="nb-academic-table-title">All {pluralLabel}</p>
              <p className="nb-academic-table-summary">{summaryText}</p>
            </div>
            <div className="nb-academic-table-toolbar-controls">
              {onSearchChange && (
                <div className="nb-academic-table-search relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                  <Input
                    aria-label={`Search ${pluralLabel}`}
                    value={searchValue}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder={searchPlaceholder}
                    className={searchValue ? 'pl-9 pr-8' : 'pl-9'}
                  />
                  {searchValue && (
                    <button
                      type="button"
                      aria-label={`Clear ${pluralLabel} search`}
                      onClick={() => onSearchChange('')}
                      className="nb-academic-search-clear"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
              {filters.map((filter) => filter.customControl ? (
                <div key={filter.key} className="nb-academic-table-filter-custom">
                  {filter.customControl}
                </div>
              ) : (
                <Select
                  key={filter.key}
                  aria-label={filter.label}
                  value={filter.value}
                  onChange={(event) => filter.onChange(event.target.value)}
                  className="nb-academic-table-filter"
                >
                  <option value="">{filter.defaultLabel ?? `All ${filter.label.toLocaleLowerCase()}`}</option>
                  {(filter.options ?? []).map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
              ))}
            </div>
          </div>

          {hasActiveFilters && (
            <div className="nb-academic-filter-chips" aria-label="Active filters">
              <span className="text-xs font-medium text-ink-muted">Filters:</span>
              {trimmedSearch && onSearchChange && (
                <button
                  type="button"
                  className="nb-academic-filter-chip"
                  onClick={() => onSearchChange('')}
                >
                  <span>Search: {trimmedSearch}</span>
                  <X className="size-3" aria-hidden="true" />
                </button>
              )}
              {activeFilters.map((filter) => {
                const optionLabel = filter.activeLabel
                  ?? filter.options?.find((option) => option.value === filter.value)?.label
                  ?? filter.value;
                return (
                  <button
                    key={filter.key}
                    type="button"
                    className="nb-academic-filter-chip"
                    onClick={() => filter.onChange('')}
                  >
                    <span>{optionLabel}</span>
                    <X className="size-3" aria-hidden="true" />
                  </button>
                );
              })}
              <button
                type="button"
                className="nb-academic-filter-clear"
                onClick={handleClearAll}
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}

      {error ? (
        <div className="p-4">
          <ErrorState message={error} onRetry={onRetry ?? (() => {})} />
        </div>
      ) : (
        <>
          <div tabIndex={0} role="region" aria-label={ariaLabel} className="overflow-x-auto">
            <table className="nb-academic-table w-full min-w-[700px] text-left">
              <thead>
                <tr>
                  {selectable && (
                    <th scope="col" className="nb-academic-table-select">
                      <div className="flex items-center justify-center">
                        <input
                          type="checkbox"
                          aria-label={`Select all ${pluralLabel} on this page`}
                          checked={allVisibleSelected}
                          onChange={(event) => onToggleAll?.(event.target.checked)}
                          className="nb-academic-checkbox"
                        />
                      </div>
                    </th>
                  )}
                  {showIndex && (
                    <th scope="col" className="nb-academic-table-index">
                      #
                    </th>
                  )}
                  {columns.map((column) => {
                    const sortDirection = sort === column.key ? 'ascending' : sort === `-${column.key}` ? 'descending' : undefined;
                    const alignClass = column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : 'text-left';
                    return (
                      <th
                        key={column.key}
                        scope="col"
                        aria-sort={sortDirection}
                        className={alignClass}
                      >
                        {column.sortable && onSortChange ? (
                          <button
                            type="button"
                            aria-description="Sortable"
                            className="inline-flex items-center gap-1 font-medium text-inherit transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            onClick={() => onSortChange(sort === column.key ? `-${column.key}` : column.key)}
                          >
                            <span>{column.label}</span>
                            <ArrowUpDown className="size-3 text-ink-subtle" aria-hidden="true" />
                          </button>
                        ) : (
                          column.label
                        )}
                      </th>
                    );
                  })}
                  {hasActions && (
                    <th scope="col" className="nb-academic-table-actions text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  )}
                </tr>
              </thead>
              {loading ? (
                <tbody>
                  <tr>
                    <td colSpan={totalColumnCount} className="p-0">
                      <TableSkeleton columns={totalColumnCount} />
                    </td>
                  </tr>
                </tbody>
              ) : rows.length > 0 ? (
                <tbody>
                  {rows.map((row, rowIndex) => {
                    const rowId = getRowId(row);
                    const rowLabel = getRowLabel ? getRowLabel(row) : String(rowId);
                    const actions = getRowActions ? getRowActions(row) : [];
                    const rowRecord = row as Record<string, unknown>;
                    return (
                      <tr key={rowId}>
                        {selectable && (
                          <td className="nb-academic-table-select">
                            <div className="flex items-center justify-center">
                              <input
                                type="checkbox"
                                aria-label={`Select ${rowLabel}`}
                                checked={Boolean(selectedIds?.has(rowId))}
                                onChange={(event) => onToggleRow?.(rowId, event.target.checked)}
                                className="nb-academic-checkbox"
                              />
                            </div>
                          </td>
                        )}
                        {showIndex && (
                          <td className="nb-academic-table-index">
                            {(page - 1) * pageSize + rowIndex + 1}
                          </td>
                        )}
                        {columns.map((column) => {
                          const alignClass = column.align === 'right' ? 'text-right' : column.align === 'center' ? 'text-center' : 'text-left';
                          const rawValue = rowRecord[column.key];
                          return (
                            <td key={column.key} className={alignClass}>
                              {column.render ? column.render(rawValue, row) : formatCellValue(rawValue)}
                            </td>
                          );
                        })}
                        {hasActions && (
                          <td className="nb-academic-table-actions text-right">
                            {actions.length > 0 ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <button
                                      type="button"
                                      aria-label={`Actions for ${rowLabel}`}
                                      className="inline-grid size-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-neutral-soft hover:text-ink"
                                    >
                                      <Ellipsis className="size-4" aria-hidden="true" />
                                    </button>
                                  }
                                />
                                <DropdownMenuContent align="end" className="nb-admin-dropdown-content">
                                  {actions.map((action) => (
                                    <DropdownMenuItem
                                      key={action.key}
                                      variant={action.variant}
                                      disabled={action.disabled}
                                      onClick={action.onClick}
                                    >
                                      {action.icon}
                                      {action.label}
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : null}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              ) : (
                <tbody>
                  <tr>
                    <td colSpan={totalColumnCount} className="p-4">
                      <EmptyState
                        title={emptyTitle}
                        description={emptyDescription}
                        action={emptyAction}
                      />
                    </td>
                  </tr>
                </tbody>
              )}
            </table>
          </div>
          {!loading && rows.length > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              totalCount={totalCount}
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
              pageSizeLabel="Rows"
              rangeSeparator="–"
              alwaysShowControls
            />
          )}
        </>
      )}
    </div>
  );
}
