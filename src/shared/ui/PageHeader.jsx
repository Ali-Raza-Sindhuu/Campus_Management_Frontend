import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

/** PageHeader — docs/10 §5.3: breadcrumbs · title · description · actions (max 1 primary + 2 secondary). */
export function PageHeader({ title, description, breadcrumbs = [], actions, badge, className }) {
  return (
    <header className={cn('mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between', className)}>
      <div className="min-w-0">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap items-center gap-1 text-[13px] text-ink-500">
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={crumb.label}>
                {index > 0 && <ChevronRight className="size-3.5 text-ink-300" aria-hidden="true" />}
                {crumb.to ? <Link to={crumb.to} className="hover:text-ink-800">{crumb.label}</Link> : <span aria-current="page" className="text-ink-700">{crumb.label}</span>}
              </Fragment>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-ink-900">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
