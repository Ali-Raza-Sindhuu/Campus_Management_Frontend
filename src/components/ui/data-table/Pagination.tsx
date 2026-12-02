import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeLabel?: string;
  rangeSeparator?: string;
  alwaysShowControls?: boolean;
}

/** Server-side pager with a compact result range and numbered page controls. */
export function Pagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  pageSizeLabel = 'Show',
  rangeSeparator = '-',
  alwaysShowControls = false,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const firstItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, totalCount);
  const itemsOnPage = Math.max(0, Math.min(pageSize, totalCount - (page - 1) * pageSize));
  const resultRange = onPageSizeChange
    ? `Showing ${firstItem}${rangeSeparator}${lastItem} of ${totalCount.toLocaleString()}`
    : `Showing ${itemsOnPage} of ${totalCount.toLocaleString()} results`;
  const pageSizeControl = onPageSizeChange ? (
    <label className="ml-3 flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-muted">
      {pageSizeLabel}
      <Select
        aria-label="Rows per page"
        className="h-8 w-[4.5rem] px-2"
        value={String(pageSize)}
        onChange={(event) => onPageSizeChange(Number(event.target.value))}
      >
        {[10, 25, 50].map((size) => <option key={size} value={size}>{size}</option>)}
      </Select>
    </label>
  ) : null;
  if (alwaysShowControls) {
    const pages = getPageList(page, totalPages);
    return (
      <div className={`flex flex-col gap-3 border-t border-line px-4 py-3 text-xs text-ink-subtle md:flex-row md:items-center md:justify-between ${onPageSizeChange ? 'nb-academic-pagination' : ''}`}>
        <span>{resultRange}</span>
        <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
          {pageSizeControl}
          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="icon-sm"
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-subtle hover:bg-neutral-soft disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            {pages.map((p, i) =>
              p === 'ellipsis' ? (
                <span key={`e-${i}`} className="px-1 text-xs text-ink-subtle">…</span>
              ) : (
                <Button
                  variant={p === page ? 'primary' : 'ghost'}
                  size="sm"
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  className={cn(
                    'flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-semibold transition-colors',
                    p === page ? 'bg-primary text-white' : 'text-ink-subtle hover:bg-neutral-soft'
                  )}
                >
                  {p}
                </Button>
              )
            )}
            <Button
              variant="secondary"
              size="icon-sm"
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-subtle hover:bg-neutral-soft disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (totalPages <= 1 && totalCount <= pageSize) {
    return (
      <div className={`flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-subtle ${onPageSizeChange ? 'nb-academic-pagination' : ''}`}>
        <span>{resultRange}</span>
        {pageSizeControl}
      </div>
    );
  }

  const pages = getPageList(page, totalPages);

  return (
    <div className={`flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${onPageSizeChange ? 'nb-academic-pagination' : ''}`}>
      <span className="text-xs text-ink-subtle">{resultRange}</span>
      <div className="flex flex-wrap items-center gap-1">
        <Button
          variant="secondary"
          size="icon-sm"
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-subtle hover:bg-neutral-soft disabled:opacity-40 disabled:hover:bg-transparent"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        {pages.map((p, i) =>
          p === 'ellipsis' ? (
            <span key={`e-${i}`} className="px-1 text-xs text-ink-subtle">
              …
            </span>
          ) : (
            <Button
              variant={p === page ? 'primary' : 'ghost'}
              size="sm"
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={cn(
                'flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-semibold transition-colors',
                p === page ? 'bg-primary text-white' : 'text-ink-subtle hover:bg-neutral-soft'
              )}
            >
              {p}
            </Button>
          )
        )}
        <Button
          variant="secondary"
          size="icon-sm"
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-subtle hover:bg-neutral-soft disabled:opacity-40 disabled:hover:bg-transparent"
          aria-label="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        {pageSizeControl}
      </div>
    </div>
  );
}

function getPageList(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, 2, total - 1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: Array<number | 'ellipsis'> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('ellipsis');
    result.push(p);
  });
  return result;
}
