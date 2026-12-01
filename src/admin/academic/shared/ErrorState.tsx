import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-xl border border-danger/20 bg-danger-soft/40 px-6 py-10 text-center">
      <CircleAlert className="size-8 text-danger" aria-hidden="true" />
      <h2 className="mt-3 text-base font-semibold text-ink">Something went wrong</h2>
      <p className="mt-1 max-w-lg text-sm text-ink-muted">{message}</p>
      <Button type="button" variant="outline" className="mt-4" onClick={onRetry}>
        <RefreshCw className="size-4" />
        Retry
      </Button>
    </div>
  );
}
