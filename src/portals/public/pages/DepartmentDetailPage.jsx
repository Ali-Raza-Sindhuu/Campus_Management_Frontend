import { useParams } from 'react-router-dom';
import { FlaskConical, Mail, Phone, UserRound, Users } from 'lucide-react';
import { useDepartment } from '@/features/academic/queries';
import { Card, ErrorState, Skeleton } from '@/shared/ui';
import { PageHero, Section, SectionHeading } from '@/shared/ui/public';
import { humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { ProgramCard } from '../components/Cards';
import NotFoundPage from './NotFoundPage';

/** P-03 Department detail — docs/12. Labs come from Campus rooms owned by the department. */
export default function DepartmentDetailPage() {
  const { code } = useParams();
  const { data: department, isPending, isError, error, refetch } = useDepartment(code);
  useDocumentTitle(department?.name);
  if (isPending) return <div className="container-page py-16"><Skeleton className="h-72" /></div>;
  if (isError) return error.status === 404 ? <NotFoundPage /> : <div className="container-page py-16"><ErrorState error={error} onRetry={refetch} /></div>;
  return (
    <>
      <PageHero title={department.name} description={department.summary} image={department.heroImageUrl} breadcrumbs={[{ label: 'Departments', to: '/academics/departments' }, { label: department.code }]} />
      <Section>
        <div className="grid gap-10 lg:grid-cols-[2fr_1fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-600">{department.facultyName}</p>
            <p className="mt-4 text-lg leading-8 text-ink-600">{department.description}</p>
          </div>
          <Card className="space-y-4 self-start p-6">
            <p className="flex items-center gap-3"><UserRound className="size-5 text-brand-600" aria-hidden="true" /><span><span className="block text-sm text-ink-500">Head of department</span><span className="font-semibold">{department.hodName}</span></span></p>
            {department.email && <p className="flex items-center gap-3"><Mail className="size-5 text-brand-600" aria-hidden="true" /><a className="font-medium hover:text-brand-700" href={`mailto:${department.email}`}>{department.email}</a></p>}
            {department.phone && <p className="flex items-center gap-3"><Phone className="size-5 text-brand-600" aria-hidden="true" />{department.phone}</p>}
          </Card>
        </div>
      </Section>
      <Section tone="subtle">
        <SectionHeading title="Programmes offered" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{department.programs.map((program) => <ProgramCard key={program.code} program={program} />)}</div>
      </Section>
      {department.facilities.length > 0 && (
        <Section>
          <SectionHeading title="Laboratories" description="Specialist spaces owned by the department." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {department.facilities.map((room) => (
              <Card key={room.code} className="p-5">
                <FlaskConical className="size-6 text-brand-600" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{room.name}</h3>
                <p className="text-sm text-ink-500">{room.buildingName} · <span className="font-mono">{room.code}</span></p>
                <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-600"><Users className="size-4" aria-hidden="true" />{room.capacity} seats · {humanize(room.roomType)}</p>
              </Card>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
