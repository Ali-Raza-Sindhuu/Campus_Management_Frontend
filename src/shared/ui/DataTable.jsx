import { isValidElement, useEffect, useRef, useState } from 'react';
import { DropdownMenu } from 'radix-ui';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox, MoreHorizontal, Search, SearchX, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { Button } from './Button';
import { Select } from './Field';
import { ErrorState } from './States';
import { usePermission } from '../lib/permission';

/* DataTable — docs/10 §5.4. Server-side sort/filter/pagination; state lives in the URL (useListParams). */

/** Search box for the toolbar; reports the debounced value (250 ms). */
export function SearchInput({ value, onChange, placeholder = 'Search…', label = 'Search', className }) {
  const [text, setText] = useState(value ?? '');
  const debounced = useDebouncedValue(text);
  useEffect(() => { setText(value ?? ''); }, [value]);
  useEffect(() => { if (debounced !== (value ?? '')) onChange(debounced); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={cn('relative w-full sm:max-w-xs lg:mr-auto', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
      <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} aria-label={label}
        className="h-9 w-full rounded-lg border border-ink-300 bg-white pl-9 pr-9 text-sm transition placeholder:text-ink-400 hover:border-ink-400 focus:border-brand-600 focus:shadow-focus focus:outline-none [&::-webkit-search-cancel-button]:hidden" />
      {text && (
        <button type="button" onClick={() => setText('')} className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-ink-700" aria-label="Clear search">
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Compact select used as a toolbar filter. `options`: [{ value, label }]; empty value = all, unless `required`. */
export function FilterSelect({ label, value, onChange, options, allLabel = 'All', required = false }) {
  return (
    <div className="inline-flex h-9 items-center gap-2 rounded-lg border border-ink-300 bg-white pl-3 pr-1 text-sm transition hover:border-ink-400 focus-within:border-brand-600 focus-within:shadow-focus">
      <span className="whitespace-nowrap text-ink-500">{label}</span>
      <Select
        aria-label={label}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        className="h-7 w-auto min-w-20 border-0 bg-transparent px-2 text-sm font-medium text-ink-900 shadow-none focus:border-0 focus:shadow-none"
      >
        {!required && <option value="">{allLabel}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </Select>
    </div>
  );
}

/** Toolbar row: search + filters on the left, actions on the right, active-filter chips underneath. */
/**
 * The shell every list page puts its toolbar, table and pagination in — docs/10 §5.4. One radius for
 * every table in the portal (16 px), so no page hand-rolls its own border, shadow or corner.
 */
export function TableCard({ className, children }) {
  return <div className={cn('overflow-hidden rounded-2xl border border-ink-200 bg-white [&_.empty-state]:border-0', className)}>{children}</div>;
}

export function TableToolbar({ children, actions, chips, onClearAll }) {
  return (
    <div className="space-y-3 border-b border-ink-200 px-4 py-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">{children}</div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {chips?.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {chips.map((chip) => (
            <span key={chip.key} className="inline-flex items-center gap-1 rounded-full bg-ink-100 py-1 pl-3 pr-1 font-medium text-ink-800">
              {chip.label}
              <button type="button" onClick={chip.onRemove} className="flex size-5 items-center justify-center rounded-full hover:bg-ink-200" aria-label={`Remove filter ${chip.label}`}><X className="size-3" aria-hidden="true" /></button>
            </span>
          ))}
          <button type="button" onClick={onClearAll} className="font-semibold text-ink-500 hover:text-ink-900">Clear all</button>
        </div>
      )}
    </div>
  );
}

function SortButton({ column, sort, onSort }) {
  const active = sort?.replace(/^-/, '') === column.sortKey;
  const desc = active && sort.startsWith('-');
  const Icon = !active ? ArrowUpDown : desc ? ArrowDown : ArrowUp;
  return (
    <button type="button" onClick={() => onSort(active && !desc ? `-${column.sortKey}` : column.sortKey)}
      className={cn('-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 text-[12.5px] font-medium text-ink-500 hover:text-ink-900', active && 'text-ink-900', column.align === 'right' && 'flex-row-reverse')}>
      {column.header}
      <Icon className={cn('size-3.5', active ? 'text-brand-600' : 'text-ink-300')} aria-hidden="true" />
    </button>
  );
}

/** ⋯ menu for a row. `items`: [{ label, icon, onSelect, danger, disabled, hidden }] — danger items go last after a separator. */
export function RowActions({ items, label = 'Row actions' }) {
  const allowed = usePermission();
  const visible = (Array.isArray(items) ? items : []).filter((item) => item && !item.hidden && (!item.can || allowed(item.can)));
  if (!visible.length) return null;
  const normal = visible.filter((item) => !item.danger);
  const danger = visible.filter((item) => item.danger);
  const itemClass = 'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm text-ink-700 outline-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-ink-100 [&_svg]:size-4 [&_svg]:text-ink-500';
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex size-8 items-center justify-center rounded-md text-ink-500 transition hover:bg-ink-100 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none data-[state=open]:bg-ink-100" aria-label={label} onClick={(event) => event.stopPropagation()}>
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-48 rounded-lg border border-ink-200 bg-white p-1.5 shadow-overlay data-[state=open]:animate-[fade-in_120ms_ease-out]" onClick={(event) => event.stopPropagation()}>
          {normal.map(({ label: text, icon: Icon, onSelect, disabled }) => <DropdownMenu.Item key={text} className={itemClass} disabled={disabled} onSelect={onSelect}>{Icon && <Icon />}{text}</DropdownMenu.Item>)}
          {danger.length > 0 && normal.length > 0 && <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />}
          {danger.map(({ label: text, icon: Icon, onSelect, disabled }) => (
            <DropdownMenu.Item key={text} className={cn(itemClass, 'text-danger-700 data-[highlighted]:bg-danger-50 [&_svg]:text-danger-700')} disabled={disabled} onSelect={onSelect}>{Icon && <Icon />}{text}</DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** "Rows per page [10 ▾]    1 - 10 of 12  < [1] 2 >" footer. */
export function TablePagination({ meta: incoming, onPageChange, onPageSizeChange }) {
  const lastMeta = useRef(null);
  if (incoming) lastMeta.current = incoming;
  const meta = incoming ?? lastMeta.current;
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.pageSize + 1;
  const to = Math.min(meta.total, meta.page * meta.pageSize);
  const totalPages = Math.max(1, meta.totalPages ?? Math.ceil(meta.total / meta.pageSize));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    if (totalPages <= 5) return i + 1;
    if (meta.page <= 3) return i + 1;
    if (meta.page >= totalPages - 2) return totalPages - 4 + i;
    return meta.page - 2 + i;
  });

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-4 border-t border-ink-200 px-4 py-2.5 text-sm text-ink-500">
      <div className="flex items-center gap-2.5">
        {onPageSizeChange ? (
          <>
            <span className="text-ink-600">Rows per page</span>
            <Select
              aria-label="Rows per page"
              value={String(meta.pageSize)}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-9 w-[72px]"
            >
              {[...new Set([5, 10, 25, 50, meta.pageSize])].sort((a, b) => a - b).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </>
        ) : (
          <p>
            Rows <span className="font-semibold text-ink-800">{from}–{to}</span> of{' '}
            <span className="font-semibold text-ink-800">{meta.total}</span>
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span className="tabular-nums text-ink-600">
          {from} – {to} of {meta.total}
        </span>
        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={meta.page <= 1}
              onClick={() => onPageChange(meta.page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            {pages.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={p === meta.page ? 'page' : undefined}
                className={cn(
                  'flex size-8 cursor-pointer items-center justify-center rounded-md text-sm font-medium tabular-nums transition',
                  p === meta.page
                    ? 'bg-ink-900 text-white'
                    : 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
                )}
              >
                {p}
              </button>
            ))}
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={meta.page >= totalPages}
              onClick={() => onPageChange(meta.page + 1)}
              aria-label="Next page"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}

function renderCell(column, row, rowIndex) {
  // `rowIndex` is the row's position in the rendered page: cells that edit a parallel state array need it.
  if (typeof column.cell === 'function') return column.cell(row, rowIndex);
  const value = row[column.key];
  return value === null || value === undefined || value === '' ? <span className="text-ink-400">—</span> : value;
}

/**
 * columns: [{ key, header, cell(row, rowIndex), sortKey?, align?, className?, priority? }]
 *   — `priority` (1–3) marks the columns shown on the stacked mobile cards (< md); the first column is the card title.
 * totals: { [column key]: node } draws a last row that adds the table up.
 * rowActions(row) → items for RowActions (an array; a falsy value means no menu for that row). onRowClick(row) makes the row clickable (the first cell should hold the real link).
 */
/** rowActions may also return ready buttons: they are shown as they are. */
const RowMenu = ({ actions, label }) => (isValidElement(actions) ? actions : <RowActions items={actions} label={label} />);

/** Long-text columns wrap (with a sensible minimum width); every other column stays on one line. */
const WRAPS = new Set(['name', 'title', 'description', 'summary', 'notes', 'message', 'subject', 'reason', 'remarks', 'courseTitle', 'programName']);

export function DataTable({ caption, columns, rows, loading, error, onRetry, sort, onSort, rowActions, onRowClick, empty, filtered, onClearFilters, rowKey = 'id', meta, paginate = false, defaultPageSize = 10, totals }) {
  const [clientPage, setClientPage] = useState(1);
  const [clientPageSize, setClientPageSize] = useState(defaultPageSize);
  // Keep the last rows on screen while a new search / filter / page loads, so the table never collapses and re-grows.
  const lastRows = useRef(null);
  if (!loading && rows) lastRows.current = rows;
  const refreshing = Boolean(loading && lastRows.current?.length > 0);
  if (refreshing) loading = false;
  const allRows = refreshing ? lastRows.current : (rows ?? []);
  const effectiveMeta = meta ?? (paginate && allRows.length > 0 ? {
    page: clientPage,
    pageSize: clientPageSize,
    total: allRows.length,
    totalPages: Math.max(1, Math.ceil(allRows.length / clientPageSize)),
  } : null);
  const visibleRows = paginate && !meta
    ? allRows.slice((clientPage - 1) * clientPageSize, clientPage * clientPageSize)
    : allRows;

  if (error) return <div className="p-6"><ErrorState error={error} onRetry={onRetry} /></div>;
  const showEmpty = !loading && allRows.length === 0;
  const mobileColumns = columns.filter((column) => column.priority);
  const serialOffset = effectiveMeta ? (effectiveMeta.page - 1) * effectiveMeta.pageSize : 0;

  return (
    <>
      {refreshing && <div className="relative h-0.5 overflow-hidden bg-brand-50" role="status" aria-label="Updating"><span className="absolute inset-y-0 w-1/3 animate-[shimmer_1.1s_ease-in-out_infinite] bg-brand-500" /></div>}
      <div className={cn('hidden overflow-x-auto transition-opacity duration-200 md:block', refreshing && 'opacity-60')}>
        <table className="w-full text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-[1] bg-ink-25">
            <tr className="border-b border-ink-200">
              <th scope="col" className="h-[38px] w-12 whitespace-nowrap px-4 text-left text-[12.5px] font-medium text-ink-500">#</th>
              {columns.map((column) => (
                <th key={column.key} scope="col" aria-sort={column.sortKey && sort?.replace(/^-/, '') === column.sortKey ? (sort.startsWith('-') ? 'descending' : 'ascending') : undefined}
                  className={cn('h-[38px] whitespace-nowrap px-3 text-left text-[12.5px] font-medium text-ink-500', column.align === 'right' && 'text-right', column.headerClassName)}>
                  {column.sortKey && onSort ? <SortButton column={column} sort={sort} onSort={onSort} /> : column.header}
                </th>
              ))}
              {rowActions && <th scope="col" className="sticky right-0 w-14 bg-ink-25 px-3"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && Array.from({ length: 6 }, (_, index) => (
              <tr key={`skeleton-${index}`} aria-hidden="true">
                <td className="h-[46px] px-4"><span className="block h-3.5 w-5 animate-pulse rounded bg-ink-100" /></td>
                {columns.map((column) => <td key={column.key} className="h-[46px] px-3"><span className="block h-3.5 w-3/4 animate-pulse rounded bg-ink-100" /></td>)}
                {rowActions && <td />}
              </tr>
            ))}
            {!loading && visibleRows.map((row, rowIndex) => (
              <tr key={row[rowKey]} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn('group/row h-[46px] transition-colors hover:bg-ink-25', onRowClick && 'cursor-pointer')}>
                <td className="px-4 py-2 text-ink-400 tabular-nums">{serialOffset + rowIndex + 1}</td>
                {columns.map((column) => <td key={column.key} className={cn('px-3 py-2 text-ink-700', (column.wrap ?? WRAPS.has(column.key)) ? 'min-w-56' : 'whitespace-nowrap', column.align === 'right' && 'text-right tabular-nums', column.className)}>{renderCell(column, row, rowIndex)}</td>)}
                {rowActions && <td className="sticky right-0 bg-white px-3 text-right transition-colors group-hover/row:bg-ink-25"><RowMenu actions={rowActions(row)} label={`Actions for ${row.code ?? row.name ?? 'row'}`} /></td>}
              </tr>
            ))}
          </tbody>
          {totals && !loading && allRows.length > 0 && (
            <tfoot className="border-t border-ink-300 font-semibold text-ink-900">
              <tr className="h-[46px]"><td />{columns.map((column, index) => <td key={column.key} className={cn('whitespace-nowrap px-3 py-2', column.align === 'right' && 'text-right tabular-nums')}>{totals[column.key] || (index === 0 ? 'Total' : null)}</td>)}{rowActions && <td />}</tr>
            </tfoot>
          )}
        </table>
      </div>

      <ul className="divide-y divide-ink-100 md:hidden">
        {loading && Array.from({ length: 4 }, (_, index) => <li key={index} className="p-4" aria-hidden="true"><span className="block h-4 w-2/3 animate-pulse rounded bg-ink-100" /><span className="mt-2 block h-3 w-1/2 animate-pulse rounded bg-ink-100" /></li>)}
        {!loading && visibleRows.map((row, rowIndex) => (
          <li key={row[rowKey]} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn('flex gap-3 p-4', onRowClick && 'cursor-pointer active:bg-ink-25')}>
            <div className="min-w-0 flex-1 space-y-1.5">
              {columns[0] && renderCell(columns[0], row)}
              <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
                {mobileColumns.filter((column) => column !== columns[0]).map((column) => <div key={column.key} className="flex items-center gap-1"><dt>{column.header}:</dt><dd className="text-ink-800">{renderCell(column, row, rowIndex)}</dd></div>)}
              </dl>
            </div>
            {rowActions && <RowMenu actions={rowActions(row)} />}
          </li>
        ))}
      </ul>

      {showEmpty && (filtered ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-ink-100 text-ink-400"><SearchX className="size-6" aria-hidden="true" /></span>
          <p className="mt-4 font-semibold text-ink-900">No results for these filters</p>
          <p className="mt-1 text-sm text-ink-500">Try a different search or clear the filters.</p>
          {onClearFilters && <Button variant="secondary" size="sm" className="mt-4" onClick={onClearFilters}>Clear filters</Button>}
        </div>
      ) : (empty ?? (
        // Every table says something when it has no rows; pass `empty` for a more specific message.
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-ink-100 text-ink-400"><Inbox className="size-6" aria-hidden="true" /></span>
          <p className="mt-4 font-semibold text-ink-900">Nothing here yet</p>
          <p className="mt-1 text-sm text-ink-500">{caption ? `${caption} will appear here once added.` : 'Rows will appear here once added.'}</p>
        </div>
      )))}
      {paginate && !meta && !loading && allRows.length > 0 && (
        <TablePagination
          meta={effectiveMeta}
          onPageChange={setClientPage}
          onPageSizeChange={(nextSize) => {
            setClientPageSize(nextSize);
            setClientPage(1);
          }}
        />
      )}
    </>
  );
}
