import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Download, Plus } from 'lucide-react';
import { Button } from './button';

export interface PageBreadcrumb {
  label: string;
  route?: string;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: PageBreadcrumb[];
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  showExport?: boolean;
  onExport?: () => void;
  exportDisabled?: boolean;
  extraActions?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs = [],
  primaryActionLabel,
  onPrimaryAction,
  showExport = true,
  onExport,
  exportDisabled,
  extraActions,
  children,
  className,
}: PageHeaderProps) {
  const hasActions = Boolean(extraActions || children || showExport || primaryActionLabel);

  return (
    <header className={`nb-page-header mb-5 border-b border-line pb-4 ${className ?? ''}`}>
      {breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumbs" className="mb-2">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            {breadcrumbs.map((item, index) => {
              const isLast = index === breadcrumbs.length - 1;
              return (
                <li key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
                  {index > 0 && <ChevronRight aria-hidden="true" className="size-3.5 text-ink-subtle" />}
                  {item.route && !isLast ? (
                    <Link
                      className="transition-colors hover:text-primary hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      to={item.route}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current={isLast ? 'page' : undefined}>
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-[30px] font-medium leading-9 tracking-[-0.01em] text-ink">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 max-w-3xl text-sm font-normal leading-5 text-ink-muted">
              {subtitle}
            </p>
          )}
        </div>
        {hasActions && (
          <div className="flex w-full shrink-0 flex-col gap-2 md:w-auto md:flex-row md:items-center [&>[data-slot=button]]:w-full md:[&>[data-slot=button]]:w-auto">
            {extraActions}
            {children}
            {showExport && (
              <Button type="button" variant="outline" disabled={exportDisabled} onClick={onExport}>
                <Download className="size-4" aria-hidden="true" />
                Export
              </Button>
            )}
            {primaryActionLabel && (
              <Button type="button" onClick={onPrimaryAction}>
                <Plus className="size-4" aria-hidden="true" />
                {primaryActionLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
