import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar as CalendarIcon, Clock, Tag } from 'lucide-react';
import { PageHero } from '@/components/shared/PageHero';
import { getPublicCalendarEvents } from '@/services/publicContentService';
import { Pagination } from '@/components/ui/data-table/Pagination';

const pageSize = 20;
const categories = [
  'All',
  'ADMISSION_DEADLINE',
  'REGISTRATION',
  'ORIENTATION',
  'CLASSES_BEGIN',
  'MIDTERM_EXAM',
  'FINAL_EXAM',
  'RESULT_ANNOUNCEMENT',
  'HOLIDAY',
  'UNIVERSITY_EVENT',
  'OTHER',
];

export function AcademicCalendarPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('startsAt');
  const [page, setPage] = useState(1);
  const eventsQuery = useQuery({
    queryKey: ['public-academic-calendar', page, search.trim(), sort, selectedCategory],
    queryFn: () => getPublicCalendarEvents(page, pageSize, search.trim(), sort, selectedCategory === 'All' ? undefined : selectedCategory),
    retry: false,
  });
  const events = eventsQuery.data?.rows ?? [];

  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Academic Calendar"
        subtitle="Published academic dates, registration periods, examination schedules, and institutional milestones."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 mt-12 space-y-8">
        <div className="mb-6 flex flex-wrap gap-3">
          <label className="flex-1 text-xs font-medium text-ink-muted">Search events
            <input className="mt-1 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </label>
          <label className="w-full text-xs font-medium text-ink-muted sm:w-48">Sort by
            <select className="mt-1 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
              <option value="startsAt">Date (earliest first)</option>
              <option value="-startsAt">Date (latest first)</option>
              <option value="title">Title (A to Z)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => { setSelectedCategory(cat); setPage(1); }}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Timeline / Event Cards */}
        <div className="space-y-4">
          {eventsQuery.isLoading ? <p role="status" className="rounded-2xl bg-white p-6 text-sm">Loading academic calendar…</p> : eventsQuery.isError ? <p role="alert" className="rounded-2xl bg-rose-50 p-6 text-sm text-rose-800">Unable to load the academic calendar.</p> : events.length === 0 ? <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">{search || selectedCategory !== 'All' ? 'No published events match those filters.' : 'No academic calendar events are published.'}</p> : events.map((event) => (
            <div
              key={event.id}
              className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs hover:border-primary-soft transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-primary-soft text-primary text-xs font-semibold flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    {event.eventType}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{event.title}</h3>
                <p className="text-sm text-slate-600">{event.description ?? '—'}</p>
              </div>

              <div className="sm:text-right shrink-0 p-3 sm:p-0 bg-slate-50 sm:bg-transparent rounded-xl">
                <div className="flex sm:flex-col items-center sm:items-end gap-2 text-xs font-semibold text-slate-800">
                  <div className="flex items-center gap-1.5 text-primary">
                    <CalendarIcon className="w-4 h-4" />
                    <span>Date:</span>
                  </div>
                  <span className="font-bold text-sm text-slate-900">{new Date(event.startsAt).toLocaleDateString()}</span>
                </div>
                {!eventsQuery.isPending && !eventsQuery.isError && <div className="mt-6"><Pagination page={page} pageSize={pageSize} totalCount={eventsQuery.data?.total ?? 0} onPageChange={setPage} /></div>}
              </div>
            </div>
          ))}
        </div>

        {/* Note */}
        <div className="p-4 rounded-xl bg-primary-soft/70 border border-primary-soft text-xs text-ink flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>
            Please note that examination dates and gazetted holidays are subject to statutory notifications by the Academic Council and local government advisories. Official students should check their university notifications for real-time updates.
          </p>
        </div>
      </div>
    </div>
  );
}
