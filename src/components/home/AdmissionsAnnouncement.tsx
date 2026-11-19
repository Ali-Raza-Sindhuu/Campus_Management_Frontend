import { Link } from 'react-router-dom';
import { ctaSecondary, displayFont } from '@/lib/theme';

/**
 * Homepage admissions block. Live session details are loaded on the admissions
 * page; this public teaser deliberately has no duplicated admissions dataset.
 */
export function AdmissionsAnnouncement() {
  return (
    <section aria-labelledby="admissions-announcement-heading" className="page-container py-16">
      <div className="flex flex-col gap-6 border-y border-ink/15 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="admissions-announcement-heading" className={`${displayFont} text-3xl`}>
            Admissions and online applications
          </h2>
          <p className="mt-2 max-w-xl text-ink-muted">
            Your future begins here. Explore our academic programs and find the right path for your ambitions.
          </p>
        </div>
        <Link to="/admissions" className={ctaSecondary}>
          Explore Admissions
        </Link>
      </div>
    </section>
  );
}
