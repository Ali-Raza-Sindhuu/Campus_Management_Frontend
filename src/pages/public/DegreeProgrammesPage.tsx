import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Award, BookOpen, ArrowRight, Search, CheckCircle2 } from 'lucide-react';
import { degreeProgrammesData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';
import { paths } from '@/routes/paths';

export function DegreeProgrammesPage() {
  const [levelFilter, setLevelFilter] = useState<'All' | 'Undergraduate' | 'Postgraduate'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = degreeProgrammesData.filter((item) => {
    const matchesLevel = levelFilter === 'All' || item.level === levelFilter;
    const matchesQuery =
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.faculty.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLevel && matchesQuery;
  });

  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Degree Programmes"
        subtitle="Discover world-class accredited undergraduate and graduate degrees designed for intellectual rigor and high-impact career pathways."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-10">
        {/* Search and Filters */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by degree title, code, or faculty..."
              className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            {(['All', 'Undergraduate', 'Postgraduate'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setLevelFilter(level)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  levelFilter === level
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          {filtered.map((deg) => (
            <div
              key={deg.id}
              className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200/80 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="px-2.5 py-1 rounded-md bg-primary-soft text-primary text-xs font-bold uppercase tracking-wider">
                      {deg.code} · {deg.level}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 mt-2">{deg.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{deg.faculty} — {deg.department}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{deg.description}</p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-6 p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block font-medium">Duration</span>
                    <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      {deg.duration}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Credit Hours</span>
                    <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                      <Award className="w-3.5 h-3.5 text-primary" />
                      {deg.creditHours} Credits
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Fee / Semester</span>
                    <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                      <BookOpen className="w-3.5 h-3.5 text-primary" />
                      {deg.feePerSemester}
                    </strong>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <strong className="text-slate-800 block mb-1">Eligibility Criteria:</strong>
                    <p className="text-slate-600 leading-normal">{deg.eligibility}</p>
                  </div>

                  <div>
                    <strong className="text-slate-800 block mb-1">Career Pathways:</strong>
                    <div className="flex flex-wrap gap-1.5">
                      {deg.careers.map((career, idx) => (
                        <span key={idx} className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          <CheckCircle2 className="w-3 h-3 text-primary" />
                          <span>{career}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={paths.admissionsApply}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors"
                >
                  <span>Apply for this Degree</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={paths.admissions}
                  className="text-xs font-semibold text-slate-600 hover:text-primary"
                >
                  Admissions Guide
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
