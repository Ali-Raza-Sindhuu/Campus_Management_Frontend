import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDepartments, useFaculties } from '@/features/academic/queries';
import { PageHero, QueryState, Section } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-03 Departments — docs/12. Filter synced to the URL. */
export default function DepartmentsPage() {
  useDocumentTitle('Departments');
  const [params, setParams] = useSearchParams();
  const faculty = params.get('faculty') ?? undefined;
  const faculties = useFaculties();
  const departments = useDepartments({ faculty });
  const chip = (active) => cn('rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition', active ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-ink-700 ring-ink-300 hover:ring-brand-300 hover:text-brand-700');
  return (
    <>
      <PageHero title="Departments" description="Teaching and research units across our five faculties." breadcrumbs={[{ label: 'Academics', to: '/academics/programs' }, { label: 'Departments' }]} />
      <Section>
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filter by faculty">
          <button type="button" className={chip(!faculty)} onClick={() => setParams({})}>All faculties</button>
          {(faculties.data ?? []).map((item) => <button key={item.code} type="button" className={chip(faculty === item.code)} aria-pressed={faculty === item.code} onClick={() => setParams({ faculty: item.code })}>{item.name.replace('Faculty of ', '')}</button>)}
        </div>
        <QueryState query={departments}>
          {(list) => (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((department) => (
                <Link key={department.code} to={`/academics/departments/${department.code}`} className="group flex flex-col rounded-xl border border-ink-200 bg-white p-6 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-raised">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">{department.facultyName.replace('Faculty of ', '')}</p>
                  <h2 className="mt-2 text-lg font-bold group-hover:text-brand-700">{department.name}</h2>
                  <p className="mt-2 line-clamp-2 text-sm text-ink-500">{department.summary}</p>
                  <p className="mt-4 text-sm text-ink-600">{department.programCount} programmes · Head: {department.hodName}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand-600">View department <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          )}
        </QueryState>
      </Section>
    </>
  );
}
