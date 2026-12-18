import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDepartments, useFaculties } from '@/features/academic/queries';
import { QueryState } from '@/shared/ui';
import { CoverArt, PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-03 Departments — docs/12. Filter synced to the URL. */
export default function DepartmentsPage() {
  useDocumentTitle('Departments');
  const [params, setParams] = useSearchParams();
  const faculty = params.get('faculty') ?? undefined;
  const faculties = useFaculties();
  const departments = useDepartments({ faculty });
  const chip = (active) => cn('rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition', active ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200 hover:text-ink-950 hover:ring-ink-400');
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
                <Link key={department.code} to={`/academics/departments/${department.code}`} className="group flex flex-col rounded-xl border border-ink-200 bg-white p-2 transition hover:-translate-y-1 hover:border-ink-300 hover:shadow-raised">
                  <div className="aspect-[16/9] overflow-hidden rounded-lg"><CoverArt src={department.heroImageUrl} seed={department.code} label={department.code} className="transition duration-500 group-hover:scale-[1.03]" /></div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">{department.facultyName.replace('Faculty of ', '')}</p>
                    <h2 className="mt-2 text-lg font-semibold group-hover:text-brand-700">{department.name}</h2>
                    <p className="mt-2 line-clamp-2 text-sm text-ink-500">{department.summary}</p>
                    <p className="mt-4 text-sm text-ink-600">{department.programCount} {department.programCount === 1 ? 'programme' : 'programmes'} · Head: {department.hodName}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand-600">View department <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </QueryState>
      </Section>
    </>
  );
}
