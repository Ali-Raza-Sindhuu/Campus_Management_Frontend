import { FlaskConical, BookOpen, Layers, Award } from 'lucide-react';
import { researchCentersData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';

export function ResearchPage() {
  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Research & Innovation"
        subtitle="Addressing national and global challenges through multidisciplinary applied science, artificial intelligence research, and high-impact industrial partnerships."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-12 space-y-12">
        {/* Research Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 text-center shadow-xs">
            <span className="block text-3xl font-extrabold text-primary">180+</span>
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1 block">Annual Publications</span>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 text-center shadow-xs">
            <span className="block text-3xl font-extrabold text-primary">29</span>
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1 block">Active Funded Grants</span>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 text-center shadow-xs">
            <span className="block text-3xl font-extrabold text-primary">14</span>
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1 block">Patents Filed</span>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 text-center shadow-xs">
            <span className="block text-3xl font-extrabold text-primary">PKR 85M</span>
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider mt-1 block">Research Endowments</span>
          </div>
        </div>

        {/* Research Centers Grid */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Flagship Research Centers & Laboratories</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {researchCentersData.map((center) => (
              <div
                key={center.id}
                className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
                    <FlaskConical className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{center.title}</h3>
                  <p className="text-xs font-semibold text-primary mt-1">Lead Director: {center.director}</p>
                  <p className="text-xs text-slate-500 mt-0.5">Focus: {center.focusArea}</p>

                  <p className="mt-4 text-sm text-slate-600 leading-relaxed">{center.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                    <strong>{center.publicationsCount}</strong> Papers
                  </span>
                  <span className="flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    <strong>{center.projectsActive}</strong> Active Projects
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Commercialization and Ethics */}
        <div className="bg-slate-900 text-white p-8 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">Research &amp; Innovation</p>
            <h3 className="text-xl font-bold">Office of Research, Innovation &amp; Commercialization (ORIC)</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Fostering translational research by bridging faculty and student inventors with venture incubators, intellectual property protection, and corporate industry sponsors.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-amber-400" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Recognized ORIC Tier-1 Unit
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
