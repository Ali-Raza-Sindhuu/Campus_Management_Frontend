import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar as CalendarIcon, Clock, Tag } from 'lucide-react';
import { PageHero } from '@/components/shared/PageHero';
import { getPublicCalendarEvents } from '@/services/publicContentService';

export function AcademicCalendarPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const eventsQuery = useQuery({ queryKey: ['public-academic-calendar'], queryFn: getPublicCalendarEvents, retry: false });
  const categories = ['All', ...new Set((eventsQuery.data ?? []).map((event) => event.eventType))];

  const filtered = (eventsQuery.data ?? []).filter(
    (ev) => selectedCategory === 'All' || ev.eventType === selectedCategory
  );

  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Academic Calendar"
        subtitle="Key academic dates, registration periods, examination schedules, and institutional milestones for the 2026–2027 academic sessions."
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 mt-12 space-y-8">
        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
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
          {eventsQuery.isLoading ? <p role="status" className="rounded-2xl bg-white p-6 text-sm">Loading academic calendar…</p> : eventsQuery.isError ? <p role="alert" className="rounded-2xl bg-rose-50 p-6 text-sm text-rose-800">Unable to load the academic calendar.</p> : filtered.length === 0 ? <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">No academic calendar events are published.</p> : filtered.map((event) => (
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
                  <span className="font-bold text-sm text-slate-900">{new Date(event.startsOn).toLocaleDateString()}</span>
                </div>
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
