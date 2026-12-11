import type { ReactNode } from 'react';
import { Breadcrumbs, type AcademicBreadcrumbItem } from '@/admin/academic/shared/Breadcrumbs';
import { paths } from '@/routes/paths';
import { CycleSelector } from './CycleSelector';
import '@/admin/academic/academic-design.css';

export function AdmissionPageShell({
  title,
  description,
  tabLabel,
  showCycleSelector = true,
  actions,
  aboveBody,
  children,
}: {
  title: string;
  description: string;
  tabLabel?: string;
  showCycleSelector?: boolean;
  actions?: ReactNode;
  aboveBody?: ReactNode;
  children: ReactNode;
}) {
  const breadcrumbItems: AcademicBreadcrumbItem[] = [
    { label: 'Admission Module', href: paths.admin.admission.cycles },
    ...(tabLabel ? [{ label: title }, { label: tabLabel }] : [{ label: title }]),
  ];

  return (
    <div className="academic-page">
      <header className="academic-page-header">
        <Breadcrumbs items={breadcrumbItems} />
        <div className="academic-page-heading">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Admission Module</p>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {showCycleSelector ? <CycleSelector /> : null}
            {actions}
          </div>
        </div>
      </header>

      <div className="academic-page-body academic-stack">
        {aboveBody}
        {children}
      </div>
    </div>
  );
}
