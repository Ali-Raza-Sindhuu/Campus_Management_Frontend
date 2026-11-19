import { Calendar, Clock, MapPin, Tag } from 'lucide-react';
import { eventsData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';

export function EventsPage() {
  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Upcoming University Events"
        subtitle="Conferences, industry job fairs, cultural evenings, and academic symposiums hosted across NorthBridge University."
      />

      <div className="public-container mt-12 space-y-6 pb-20 md:pb-24">
        {eventsData.map((event, index) => (
          <div
            key={event.id}
            className="public-lift overflow-hidden bg-white rounded-2xl border border-line shadow-xs transition-all md:grid md:grid-cols-[260px_1fr]"
          >
            <UniversityImage src={[publicImages.campusWalk, publicImages.research, publicImages.students][index % 3]} alt={`${event.title} at NorthBridge University`} className="aspect-[16/9] md:aspect-auto md:min-h-full" />
            <div className="flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2 max-w-2xl">
              <span className="px-2.5 py-0.5 rounded-md bg-primary-soft text-primary text-xs font-semibold inline-flex items-center gap-1">
                <Tag className="w-3 h-3" />
                {event.category}
              </span>
              <h3 className="text-xl font-bold text-slate-900">{event.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{event.description}</p>
              <p className="text-xs text-slate-400">Organized by: <strong className="text-slate-600">{event.organizer}</strong></p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 shrink-0 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-slate-700 font-semibold">
                <Calendar className="w-4 h-4 text-primary" />
                <span>{event.date}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Clock className="w-4 h-4 text-primary" />
                <span>{event.time}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{event.location}</span>
              </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
