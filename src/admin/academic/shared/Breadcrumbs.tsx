import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface AcademicBreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: AcademicBreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-xs text-ink-muted">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
          {index > 0 && <ChevronRight className="size-3" aria-hidden="true" />}
          {item.href && index < items.length - 1
            ? <Link to={item.href} className="hover:text-primary">{item.label}</Link>
            : <span aria-current={index === items.length - 1 ? 'page' : undefined}>{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
