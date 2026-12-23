import { AlertTriangle, Inbox, RotateCw } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './Button';

export function Skeleton({ className }) {
  return <div className={cn('animate-pulse rounded-md bg-ink-100', className)} aria-hidden="true" />;
}

export function CardGridSkeleton({ count = 6, className }) {
  return (
    <div className={cn('grid gap-6 sm:grid-cols-2 lg:grid-cols-3', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-xl border border-ink-200 bg-white">
          <Skeleton className="h-44 rounded-none" />
          <div className="space-y-3 p-5"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-6 w-4/5" /><Skeleton className="h-4 w-full" /></div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center rounded-xl border border-dashed border-ink-300 bg-ink-25 px-6 py-14 text-center', className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-ink-100 text-ink-500"><Icon className="size-6" aria-hidden="true" /></span>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center rounded-xl border border-danger-200 bg-danger-50 px-6 py-12 text-center', className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-white text-danger-700"><AlertTriangle className="size-6" aria-hidden="true" /></span>
      <h3 className="mt-4 text-lg font-semibold">We couldn’t load this</h3>
      <p className="mt-1.5 max-w-md text-ink-600">{error?.message ?? 'Something went wrong.'}</p>
      {error?.requestId && <p className="mt-2 font-mono text-xs text-ink-500">Reference: {error.requestId}</p>}
      {onRetry && <Button variant="secondary" className="mt-5" onClick={onRetry}><RotateCw aria-hidden="true" />Try again</Button>}
    </div>
  );
}

/** Renders loading / error / content for a TanStack Query result. */
export function QueryState({ query, loading, children }) {
  if (query.isPending) return loading ?? <CardGridSkeleton />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  return typeof children === 'function' ? children(query.data) : children;
}
