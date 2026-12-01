import { Skeleton } from '@/components/ui/skeleton';

export function TableSkeleton({ columns, rows = 5 }: { columns: number; rows?: number }) {
  return (
    <div role="status" aria-label="Loading records" className="space-y-3 p-4">
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} data-columns={columns} className="flex min-h-12 items-center gap-4 border-b border-line pb-3">
          <Skeleton className="size-8 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
