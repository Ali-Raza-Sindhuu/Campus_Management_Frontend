import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { useApplicantHome } from '@/features/applicant/queries';
import { applicationStatusLabel } from '@/features/admissions/components/ApplicationTimeline';
import { StageTracker, admissionStages } from '@/features/admissions/components/StageTracker';
import { Button, QueryState, Skeleton } from '@/shared/ui';
import { Section } from '@/shared/ui/public';
import { formatDate, plural } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AccountHead } from './ApplicantShell';
import { nextWords } from './next';

/** `/apply/home` — every application with the one next thing to do. */
export default function ApplicantHomePage() {
  useDocumentTitle('My applications');
  const home = useApplicantHome();
  return (
    <Section>
      <AccountHead title="My applications" />
      <QueryState query={home} loading={<Skeleton className="h-72 rounded-md" />}>
        {({ applications, openCycle }) => (
          <div className="space-y-6">
            {applications.map((row) => <ApplicationCard key={row.publicId} row={row} />)}
            {openCycle && (
              <div className="flex flex-wrap items-center justify-between gap-5 rounded-md bg-ink-50 p-6 sm:p-8">
                <div>
                  <h2 className="text-[22px] font-medium text-ink-950">{openCycle.name} is open</h2>
                  <p className="mt-1 text-[15px] text-ink-600">{plural(openCycle.programs, 'programme')}, apply by {formatDate(openCycle.closesAt)}</p>
                </div>
                <Button asChild variant="public-cta" size="lg"><Link to="/apply">Start application</Link></Button>
              </div>
            )}
          </div>
        )}
      </QueryState>
    </Section>
  );
}

function ApplicationCard({ row }) {
  const words = nextWords(row.next, row);
  const urgent = !['wait', 'closed', 'enrolled'].includes(row.next.key);
  return (
    <article className="public-card overflow-hidden rounded-md border border-ink-200 bg-white">
      <div className="grid lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 p-6 sm:p-8">
          <p className="text-[14px] text-ink-500"><span className="font-semibold tabular-nums text-ink-800">{row.applicationNo}</span>, sent {formatDate(row.submittedAt)}</p>
          <h2 className="mt-2 text-[26px] font-medium leading-tight text-ink-950">{row.programs[0]}</h2>
          {row.programs.length > 1 && <p className="mt-1 text-[14px] text-ink-600">Then {row.programs.slice(1).join(', ')}</p>}
          <StageTracker compact className="mt-6" stages={admissionStages({ status: row.status, feeStatus: row.feeStatus })} />
          {row.lastEvent && <p className="mt-5 flex items-start gap-2 text-[13.5px] text-ink-600"><CalendarClock className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" /><span>{formatDate(row.lastEvent.createdAt)}: {row.lastEvent.note ?? applicationStatusLabel(row.lastEvent.toStatus)}</span></p>}
        </div>
        <div className={urgent ? 'flex flex-col bg-brand-600 p-6 text-night-0 sm:p-8' : 'flex flex-col bg-ink-50 p-6 sm:p-8'}>
          <p className="font-display text-[22px] font-medium leading-tight">{words.title}</p>
          <p className={`mt-2 text-[14.5px] leading-6 ${urgent ? 'text-white/90' : 'text-ink-600'}`}>{words.text}</p>
          <Button asChild variant="secondary" size="lg" className="mt-6 self-start lg:mt-auto"><Link to={`/apply/applications/${row.publicId}`}>Open application<ArrowRight aria-hidden="true" /></Link></Button>
        </div>
      </div>
      <span className="card-line absolute inset-x-0 bottom-0 h-[3px] bg-brand-600" aria-hidden="true" />
    </article>
  );
}
