import { Mail, Award, BookOpen } from 'lucide-react';
import { leadershipData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';

export function LeadershipPage() {
  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="University Leadership"
        subtitle="Dedicated scholars and administrators guiding the academic vision, research standard, and community integrity of NorthBridge University."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {leadershipData.map((leader) => (
            <div
              key={leader.id}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200/80 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{leader.name}</h3>
                  <p className="text-sm font-semibold text-primary mt-1">{leader.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{leader.office}</p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{leader.qualification}</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{leader.bio}</p>
                <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <a href={`mailto:${leader.email}`} className="text-primary hover:underline">
                    {leader.email}
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
