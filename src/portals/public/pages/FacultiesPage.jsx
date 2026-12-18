import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useFaculties } from '@/features/academic/queries';
import { QueryState } from '@/shared/ui';
import { CoverArt, PageHero, Section } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** P-03 Faculties — docs/12. */
export default function FacultiesPage() {
  useDocumentTitle('Faculties');
  const query = useFaculties();
  return (
    <>
      <PageHero title="Faculties" description="Our five faculties bring together departments, research centres and programmes under one roof." breadcrumbs={[{ label: 'Academics', to: '/academics/programs' }, { label: 'Faculties' }]} />
      <Section>
        <QueryState query={query}>
          {(faculties) => (
            <div className="grid gap-6 md:grid-cols-2">
              {faculties.map((faculty) => (
                <Link key={faculty.code} to={`/academics/faculties/${faculty.code}`} className="group flex overflow-hidden rounded-xl border border-ink-200 bg-white transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-raised">
                  <div className="w-36 shrink-0 overflow-hidden sm:w-48"><CoverArt src={faculty.heroImageUrl} seed={faculty.code} label={faculty.code} className="transition duration-500 group-hover:scale-105" /></div>
                  <div className="flex flex-col p-6">
                    <h2 className="text-xl font-semibold group-hover:text-brand-700">{faculty.name}</h2>
                    <p className="mt-2 line-clamp-2 text-ink-500">{faculty.summary}</p>
                    <p className="mt-4 text-sm text-ink-600"><span className="font-semibold text-ink-900">{faculty.departmentCount}</span> departments · <span className="font-semibold text-ink-900">{faculty.programCount}</span> programmes</p>
                    <p className="mt-1 text-sm text-ink-500">Dean: {faculty.deanName}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand-600">Explore faculty <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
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
