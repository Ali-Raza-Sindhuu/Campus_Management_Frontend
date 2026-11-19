import { env } from '@/lib/env';
import { formatDeadline, isAcceptingApplications } from '@/lib/dates';
import type { Vacancy } from '@/types/careers';

const primaryButton =
  'inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-white hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function ApplicationPanel({ vacancy }: { vacancy: Vacancy }) {
  const open = isAcceptingApplications(vacancy.deadline);

  return (
    <aside aria-labelledby="application-heading" className="rounded-2xl border border-line bg-white p-6 shadow-sm md:p-8">
      <h2 id="application-heading" className="font-semibold text-lg">
        How to apply
      </h2>
      <p className="mt-4 text-sm leading-relaxed text-ink-muted">{vacancy.applicationInstructions}</p>

      {!open ? (
        <p role="status" className="mt-6 text-sm font-medium text-ink-muted">
          Applications for this vacancy closed on {formatDeadline(vacancy.deadline)}.
        </p>
      ) : env.careersApplicationEmail ? (
        <>
          <a
            href={`mailto:${env.careersApplicationEmail}?subject=${encodeURIComponent(`Application: ${vacancy.title} (${vacancy.department})`)}`}
            className={`${primaryButton} mt-6 w-full`}
          >
            Apply Now
          </a>
          <p className="mt-3 text-xs text-ink-muted">Opens your email application to the recruitment office.</p>
        </>
      ) : (
        <div className="mt-6 space-y-3">
          <button type="button" disabled className={`${primaryButton} w-full cursor-not-allowed opacity-60`} aria-describedby="apply-placeholder">
            Apply Now
          </button>
          <p id="apply-placeholder" role="note" className="text-sm leading-relaxed text-ink-muted">
            Demonstration only: online applications are not yet connected. No application is submitted or stored from this page.
          </p>
        </div>
      )}
    </aside>
  );
}
