import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface PageBreadcrumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  breadcrumbs?: PageBreadcrumb[];
  actions?: ReactNode;
  icon?: LucideIcon;
  /** Small muted number shown after the title, e.g. total records. */
  count?: number | string;
  className?: string;
}

export function PageHeader({
  title,
  description,
  eyebrow,
  breadcrumbs = [],
  actions,
  icon: Icon,
  count,
  className,
}: PageHeaderProps) {
  return (
    <header className={`nb-page-header mb-5 border-b border-slate-200 pb-4 ${className ?? ""}`}>
      {eyebrow && (
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">{eyebrow}</p>
      )}
      {breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted"
        >
          {breadcrumbs.map((item, index) => (
            <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
              {index > 0 && <ChevronRight aria-hidden="true" className="size-3" />}
              {item.href && index < breadcrumbs.length - 1 ? (
                <Link className="transition-colors hover:text-primary" to={item.href}>
                  {item.label}
                </Link>
              ) : (
                <span aria-current={index === breadcrumbs.length - 1 ? 'page' : undefined}>
                  {item.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {Icon && <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Icon aria-hidden="true" className="size-5" /></span>}
          <div className="min-w-0">
            <h1 className="text-[22px] font-semibold tracking-tight text-ink">
              {title}
              {count !== undefined && (
                <span className="ml-2 align-middle text-sm font-medium tracking-normal text-ink-subtle">{count}</span>
              )}
            </h1>
            {description && <p className="mt-1 max-w-3xl text-[13px] leading-5 text-ink-muted">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
