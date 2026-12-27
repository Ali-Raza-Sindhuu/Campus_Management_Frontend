import { Fragment } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { usePageGroup } from './PageGroup';

/**
 * PageHeader — docs/10 §5.3: breadcrumbs · title · description · actions (max 1 primary + 2 secondary).
 * Inside a page group the shell already shows the title and tabs: the actions move up beside them, and what is left
 * (a description or badge) becomes one quiet row.
 */
export function PageHeader({ title, description, breadcrumbs = [], actions, badge, className }) {
  const group = usePageGroup();

  if (group?.slot !== undefined) {
    return (
      <>
        <h2 className="sr-only">{title}</h2>
        {actions && group.slot && createPortal(actions, group.slot)}
        {(description || badge) && <div className={cn('mb-4 flex items-center gap-2.5', className)}>{badge}{description && <p className="max-w-3xl text-sm text-ink-500">{description}</p>}</div>}
      </>
    );
  }

  if (group && !breadcrumbs.length) {
    if (!description && !actions && !badge) return <h2 className="sr-only">{title}</h2>;
    return (
      <header className={cn('mb-5 flex min-h-9 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="sr-only">{title}</h2>
          {badge}
          {description && <p className="max-w-3xl text-sm text-ink-500">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
    );
  }

  return (
    <header className={cn('mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="min-w-0">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-1.5 flex flex-wrap items-center gap-1 text-[12.5px] text-ink-500">
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={crumb.label}>
                {index > 0 && <ChevronRight className="size-3 text-ink-300" aria-hidden="true" />}
                {crumb.to ? <Link to={crumb.to} className="hover:text-ink-800">{crumb.label}</Link> : <span aria-current="page" className="text-ink-700">{crumb.label}</span>}
              </Fragment>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-ink-900">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
