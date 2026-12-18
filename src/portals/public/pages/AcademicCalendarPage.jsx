import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Download } from 'lucide-react';
import { useCalendar } from '@/features/academic/queries';
import { Badge, Button, EmptyState, QueryState, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { dateParts, formatDate, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const categoryIntent = { holiday: 'success', exam: 'danger', registration: 'info', deadline: 'warning', event: 'brand' };

function toIcs(events) {
  const date = (value) => value.replaceAll('-', '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Northbridge University//Academic Calendar//EN'];
  events.forEach((event, index) => lines.push('BEGIN:VEVENT', `UID:nbu-${index}-${event.startsOn}@northbridge.edu.pk`, `DTSTART;VALUE=DATE:${date(event.startsOn)}`, `DTEND;VALUE=DATE:${date(event.endsOn ?? event.startsOn)}`, `SUMMARY:${event.title}`, 'END:VEVENT'));
  lines.push('END:VCALENDAR');
  return URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
}

/** P-03 Academic calendar — docs/12. */
export default function AcademicCalendarPage() {
  useDocumentTitle('Academic calendar');
  const [params, setParams] = useSearchParams();
  const term = params.get('term') ?? undefined;
  const query = useCalendar({ term });
  const tab = (active) => cn('rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition', active ? 'bg-ink-900 text-white ring-ink-900' : 'bg-white text-ink-700 ring-ink-200 hover:text-ink-950 hover:ring-ink-400');
  return (
    <>
      <PageHero title="Academic calendar" description="Term dates, examinations, registration windows and public holidays." breadcrumbs={[{ label: 'Academics', to: '/academics/programs' }, { label: 'Calendar' }]} />
      <Section>
        <QueryState query={query} loading={<Skeleton className="h-96" />}>
          {({ terms, events }) => (
            <>
              <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Term">
                  <button type="button" className={tab(!term)} onClick={() => setParams({})}>All terms</button>
                  {terms.map((item) => <button key={item.code} type="button" className={tab(term === item.code)} aria-pressed={term === item.code} onClick={() => setParams({ term: item.code })}>{item.name}</button>)}
                </div>
                {events.length > 0 && <Button asChild variant="secondary"><a href={toIcs(events)} download="northbridge-academic-calendar.ics"><Download aria-hidden="true" />Add to calendar (.ics)</a></Button>}
              </div>
              {events.length === 0 ? <EmptyState icon={CalendarDays} title="No events for this term yet" /> : (
                <ol className="space-y-3">
                  {events.map((event) => {
                    const { day, month } = dateParts(event.startsOn);
                    return (
                      <li key={`${event.title}-${event.startsOn}`} className="flex items-center gap-5 rounded-xl border border-ink-200 bg-white p-4">
                        <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-ink-50 py-1.5"><span className="text-[11px] font-semibold tracking-[0.1em] text-ink-500">{month}</span><span className="font-display text-2xl font-semibold">{day}</span></div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink-900">{event.title}</p>
                          <p className="text-sm text-ink-500">{formatDate(event.startsOn)}{event.endsOn ? ` – ${formatDate(event.endsOn)}` : ''}</p>
                        </div>
                        <Badge intent={categoryIntent[event.category] ?? 'neutral'}>{humanize(event.category)}</Badge>
                      </li>
                    );
                  })}
                </ol>
              )}
            </>
          )}
        </QueryState>
      </Section>
    </>
  );
}
