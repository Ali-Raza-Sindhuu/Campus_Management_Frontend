import { Link } from 'react-router-dom';
import { ctaSecondary, displayFont } from '@/lib/theme';

/** Self-contained homepage block. Remove or replace this file to change the announcement. */
export function RecruitmentAnnouncement() {
  return (
    <section aria-labelledby="hiring-heading" className="page-container py-16">
      <div className="flex flex-col gap-6 border-y border-ink/15 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="hiring-heading" className={`${displayFont} text-3xl text-ink`}>
            We’re hiring
          </h2>
          <p className="mt-2 max-w-xl text-ink-muted">
            Explore opportunities to teach, research, and contribute to our academic community.
          </p>
        </div>
        <Link to="/careers" className={ctaSecondary}>
          Explore Careers
        </Link>
      </div>
    </section>
  );
}
