import { Link } from 'react-router-dom';
import { Users, Trophy, Heart, Coffee, ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/shared/PageHero';
import { paths } from '@/routes/paths';

export function CampusLifePage() {
  const societies = [
    { title: 'ACM Student Chapter', category: 'Technical', desc: 'Coding contests, developer meetups, and robotics hackathons.' },
    { title: 'Debating & Literary Guild', category: 'Arts & Culture', desc: 'Parliamentary debates, poetry symposiums, and public speaking.' },
    { title: 'Sports & Adventure Club', category: 'Sports', desc: 'Annual cricket championships, trekking expeditions, and badminton tournaments.' },
    { title: 'Community Welfare Society', category: 'Social', desc: 'Blood donation camps, education drives, and eco-sustainability workshops.' },
  ];

  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Campus Life & Student Societies"
        subtitle="Experience a vibrant, diverse university culture with over 30 student-led clubs, competitive athletics, artistic showcases, and wellbeing networks."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-12 space-y-12">
        {/* Life Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Clubs & Societies</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Find like-minded peers across technology, entrepreneurship, arts, community service, and cultural groups.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <Trophy className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Competitive Sports</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Inter-university leagues in cricket, football, table tennis, and swimming at our multipurpose sports complex.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Health & Wellbeing</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Confidential mental health counseling, primary medical care, and fitness conditioning classes.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <Coffee className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Dining & Cafeterias</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Multiple hygienic campus cafeterias and coffee kiosks offering nutritious, affordable student meals.
            </p>
          </div>
        </div>

        {/* Featured Societies */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Featured Student Organizations</h2>
            <Link to={paths.campusFacilities} className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
              <span>View campus facilities</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {societies.map((soc, idx) => (
              <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs">
                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider">
                  {soc.category}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-2">{soc.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{soc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
