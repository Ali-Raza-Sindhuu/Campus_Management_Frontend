import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Building2, ChevronRight, ClipboardList, GraduationCap, Library, ScrollText, UserCog, Users, Wallet } from 'lucide-react';
import { useReports } from '@/features/reports/queries';
import { EmptyState, PageHeader, QueryState, SearchInput, Skeleton } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const ICONS = { Academics: GraduationCap, Registration: ClipboardList, Examinations: ScrollText, Admissions: BadgeCheck, Students: Users, Finance: Wallet, 'Human resources': UserCog, Campus: Building2, 'Campus services': Library };

/** A-921 Reports — docs/13: the reports a person may open, by module. */
export default function ReportsPage() {
  useDocumentTitle('Reports');
  const query = useReports();
  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  return (
    <>
      <PageHeader title="Reports" actions={<SearchInput label="Find a report" placeholder="Find a report" value={search} onChange={setSearch} className="w-64" />} />
      <QueryState query={query} loading={<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-44 rounded-2xl" />)}</div>}>
        {(reports) => {
          const found = reports.filter((report) => !words || `${report.module} ${report.title}`.toLowerCase().includes(words));
          const modules = [...new Set(found.map((report) => report.module))];
          if (!modules.length) return <EmptyState title={words ? 'No report with these words' : 'No reports are open to you'} />;
          return (
            <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
              {modules.map((module) => {
                const Icon = ICONS[module] ?? ScrollText;
                return (
                  <section key={module} className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-ink-200 bg-white">
                    <h2 className="flex items-center gap-2.5 border-b border-ink-100 px-5 py-3.5 text-[15px] font-semibold text-ink-900"><Icon className="size-[18px] text-brand-600" aria-hidden="true" />{module}</h2>
                    <ul className="p-2">
                      {found.filter((report) => report.module === module).map((report) => (
                        <li key={report.key}>
                          <Link to={`/admin/reports/${report.key}`} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] text-ink-800 hover:bg-ink-50 hover:text-ink-900 focus-visible:shadow-focus focus-visible:outline-none">
                            <span className="flex-1">{report.title}</span><ChevronRight className="size-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden="true" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          );
        }}
      </QueryState>
    </>
  );
}
