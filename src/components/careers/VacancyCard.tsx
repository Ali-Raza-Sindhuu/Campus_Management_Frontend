import { Link } from 'react-router-dom';
import { MapPin, CalendarDays, Briefcase } from 'lucide-react';
import type { Vacancy } from '@/types/careers';
import { formatDeadline } from '@/lib/dates';
import { displayFont } from '@/lib/theme';

export function VacancyCard({ vacancy }: { vacancy: Vacancy }) {
  return (
    <article className="my-4 flex flex-col justify-between gap-6 rounded-2xl border border-line bg-white p-6 md:flex-row md:items-start">
      <div className="max-w-2xl">
        <p className="text-sm text-ink-muted">{vacancy.department}</p>
        <h3 className={`${displayFont} mt-1 text-2xl leading-snug text-ink`}>{vacancy.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-ink/85">{vacancy.overview}</p>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
          <li className="flex items-center gap-2">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            {vacancy.employmentType} · {vacancy.positionType}
          </li>
          {vacancy.vacancyCount != null && (
            <li>{vacancy.vacancyCount} {vacancy.vacancyCount === 1 ? 'position' : 'positions'}</li>
          )}
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {vacancy.location}
          </li>
          <li className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Closes {formatDeadline(vacancy.deadline)}
          </li>
        </ul>
      </div>
      <Link
        to={`/careers/${vacancy.slug}`}
        aria-label={`View details: ${vacancy.title}, ${vacancy.department}`}
        className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-primary px-5 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        View details
      </Link>
    </article>
  );
}
