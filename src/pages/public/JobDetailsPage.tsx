import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, CalendarDays, Briefcase } from 'lucide-react';
import { useVacancy } from '@/hooks/useVacancies';
import { formatDeadline } from '@/lib/dates';
import { ApplicationPanel } from '@/components/careers/ApplicationPanel';
import { PageHero } from '@/components/shared/PageHero';

function Section({ title, items }: { title: string; items?: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <section className="border-t border-ink/15 py-8">
      <h2 className="font-semibold text-lg">{title}</h2>
      <ul className="mt-4 list-disc space-y-3 pl-5 text-ink-muted">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function JobDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: vacancy, isPending, isError } = useVacancy(id);

  if (isPending) {
    return (
      <div className="public-container py-24">
        <p role="status" className="text-ink-muted">Loading vacancy…</p>
      </div>
    );
  }

  if (isError || !vacancy) {
    return (
      <>
      <PageHero title="Vacancy not found" description="This vacancy may have been removed, or the link may be incorrect." />
      <div className="public-container py-12">
        <Link to="/careers" className="inline-flex min-h-11 items-center rounded-full border border-primary px-5 text-sm font-medium text-primary hover:bg-primary hover:text-white">
          Back to careers
        </Link>
      </div>
      </>
    );
  }

  return (
    <>
    <PageHero eyebrow={vacancy.department} title={vacancy.title} description={vacancy.overview} />
    {vacancy.attachments?.find((item) => item.type === 'BANNER') && <img src={vacancy.attachments.find((item) => item.type === 'BANNER')?.url} alt="" className="mx-auto max-h-80 w-full max-w-6xl object-cover px-6 pt-8" />}
    <article className="public-container py-16 md:py-24">
      <Link to="/careers" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to all vacancies
      </Link>

      <div className="mt-10 grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-sm text-ink-muted">{vacancy.department}</p>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-muted">
            <li className="flex items-center gap-2">
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              {vacancy.employmentType} · {vacancy.positionType}
            </li>
            {vacancy.positionCode && <li className="flex items-center gap-2">Position: {vacancy.positionCode}</li>}
            {vacancy.facultyName && <li className="flex items-center gap-2">Faculty: {vacancy.facultyName}</li>}
            {vacancy.vacancyCount != null && <li className="flex items-center gap-2">{vacancy.vacancyCount} {vacancy.vacancyCount === 1 ? 'position' : 'positions'}</li>}
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {vacancy.location}
            </li>
            {vacancy.preferredJoiningDate && <li className="flex items-center gap-2">Preferred joining date {formatDeadline(vacancy.preferredJoiningDate)}</li>}
            <li className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Closes {formatDeadline(vacancy.deadline)}
            </li>
          </ul>

          <section className="mt-12 border-t border-ink/15 pt-8">
            <h2 className="font-semibold text-lg">Job overview</h2>
            <p className="mt-4 leading-relaxed text-ink-muted">{vacancy.overview}</p>
          </section>

          <Section title="Responsibilities" items={vacancy.responsibilities} />
          <Section title="Required qualifications" items={vacancy.qualifications} />
          <Section title="Required experience" items={vacancy.experience} />
          <Section title="Required skills" items={vacancy.requiredSkills} />
          <Section title="Preferred qualifications" items={vacancy.preferredQualifications} />
          {vacancy.salaryInformation && <section className="border-t border-ink/15 py-8"><h2 className="font-semibold text-lg">Salary information</h2><p className="mt-4 text-ink-muted">{vacancy.salaryInformation}</p></section>}
          {vacancy.requiredDocuments && <section className="border-t border-ink/15 py-8"><h2 className="font-semibold text-lg">Required documents</h2><p className="mt-4 whitespace-pre-line text-ink-muted">{vacancy.requiredDocuments}</p></section>}
          {vacancy.attachments?.filter((item) => item.type !== 'BANNER').length ? <section className="border-t border-ink/15 py-8"><h2 className="font-semibold text-lg">Public documents</h2><ul className="mt-4 space-y-2">{vacancy.attachments.filter((item) => item.type !== 'BANNER').map((item) => <li key={item.id}><a className="text-primary underline" href={item.url} target="_blank" rel="noreferrer">{item.name}</a></li>)}</ul></section> : null}
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <ApplicationPanel vacancy={vacancy} />
          </div>
        </div>
      </div>
    </article>
    </>
  );
}
