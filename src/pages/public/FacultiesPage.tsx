import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Wrench, Briefcase, Atom, GraduationCap } from 'lucide-react';
import { facultiesData } from '@/data/universityData';
import { PageHero } from '@/components/shared/PageHero';
import { paths } from '@/routes/paths';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';

const icons: Record<string, React.ElementType> = {
  Cpu,
  Wrench,
  Briefcase,
  Atom,
};

export function FacultiesPage() {
  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Academic Faculties"
        subtitle="Explore our vibrant academic divisions offering undergraduate and postgraduate education across technology, engineering, business, and natural sciences."
      />

      <div className="public-container mt-12 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {facultiesData.map((faculty) => {
            const Icon = icons[faculty.iconName] || GraduationCap;
            return (
              <div
                key={faculty.id}
                className="public-lift overflow-hidden bg-white rounded-2xl shadow-xs border border-line transition-all flex flex-col justify-between"
              >
                <UniversityImage src={[publicImages.laboratory, publicImages.research, publicImages.students, publicImages.library][facultiesData.indexOf(faculty)]} alt={`${faculty.name} learning and research`} className="aspect-[16/7]" />
                <div className="p-6 sm:p-8">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900">{faculty.name}</h3>
                      <p className="text-xs text-slate-500 font-medium">Dean: {faculty.dean}</p>
                    </div>
                    </div>
                  </div>

                  <p className="mt-4 text-sm text-slate-600 leading-relaxed">{faculty.description}</p>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                      Constituent Departments
                    </p>
                    <ul className="space-y-1.5">
                      {faculty.departments.map((dept, idx) => (
                        <li key={idx} className="text-sm font-medium text-slate-700 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                          <span>{dept}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">
                    {faculty.programsCount} Degree Programmes Available
                  </span>
                  <Link
                    to={paths.degreePrograms}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary"
                  >
                    <span>View programmes</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
