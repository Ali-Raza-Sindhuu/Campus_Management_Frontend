import { Link, useParams } from 'react-router-dom';
import { ArrowRight, UserRound } from 'lucide-react';
import { useFaculty } from '@/features/academic/queries';
import { Card, ErrorState, Skeleton } from '@/shared/ui';
import { PageHero, Section, SectionHeading } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { ProgramCard } from '../components/Cards';
import NotFoundPage from './NotFoundPage';
import { plural } from '@/shared/lib/format';

/** P-03 Faculty detail — docs/12. */
export default function FacultyDetailPage() {
  const { code } = useParams();
  const { data: faculty, isPending, isError, error, refetch } = useFaculty(code);
  useDocumentTitle(faculty?.name);
  if (isPending) return <div className="container-page py-16"><Skeleton className="h-72" /></div>;
  if (isError) return error.status === 404 ? <NotFoundPage /> : <div className="container-page py-16"><ErrorState error={error} onRetry={refetch} /></div>;
  return (
    <>
      <PageHero title={faculty.name} description={faculty.summary} image={faculty.heroImageUrl} breadcrumbs={[{ label: 'Faculties', to: '/academics/faculties' }, { label: faculty.name.replace('Faculty of ', '') }]} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <p className="text-lg leading-8 text-ink-600">{faculty.description}</p>
          <Card className="flex items-center gap-4 self-start p-6">
            <span className="flex size-14 items-center justify-center rounded-full bg-ink-50 text-ink-800 ring-1 ring-ink-200"><UserRound className="size-7" aria-hidden="true" /></span>
            <div><p className="text-sm text-ink-500">{faculty.deanTitle}</p><p className="font-display text-lg font-semibold">{faculty.deanName}</p></div>
          </Card>
        </div>
      </Section>
      <Section tone="subtle">
        <SectionHeading title="Departments" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {faculty.departments.map((department) => (
            <Link key={department.code} to={`/academics/departments/${department.code}`} className="group rounded-xl border border-ink-200 bg-white p-6 transition-colors hover:border-brand-600">
              <p className="font-mono text-xs font-semibold text-brand-600">{department.code}</p>
              <h3 className="mt-2 text-lg font-semibold group-hover:text-brand-700">{department.name}</h3>
              <p className="mt-2 text-sm text-ink-500">{plural(department.programCount, 'programme')}{department.hodName && `, led by ${department.hodName}`}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600">View department <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
            </Link>
          ))}
        </div>
      </Section>
      <Section>
        <SectionHeading title="Programmes" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{faculty.programs.map((program) => <ProgramCard key={program.code} program={program} />)}</div>
      </Section>
    </>
  );
}
