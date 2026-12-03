import type { ReactNode } from 'react';

export function ErrorState({
  message,
  onRetry,
  children,
}: {
  message: string;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <p>{message}</p>
      {children}
      {onRetry ? <button type="button" className="mt-2 font-semibold underline" onClick={onRetry}>Try again</button> : null}
    </div>
  );
}
