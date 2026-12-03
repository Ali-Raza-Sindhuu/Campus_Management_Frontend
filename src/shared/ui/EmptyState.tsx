import type { ReactNode } from 'react';

export function EmptyState({
  title = 'No results',
  description,
  children,
}: {
  title?: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed p-6 text-center">
      <h2 className="font-semibold">{title}</h2>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      {children}
    </div>
  );
}
