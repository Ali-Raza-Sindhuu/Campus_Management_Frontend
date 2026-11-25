import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Building2, Calendar, UserCheck, ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/shared/PageHero';
import { paths } from '@/routes/paths';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';
import { getPublicDepartments } from '@/services/publicContentService';

export function DepartmentsPage() {
  const departmentsQuery = useQuery({ queryKey: ['public-departments'], queryFn: getPublicDepartments, retry: false });
  const departmentsData = departmentsQuery.data ?? [];
  return (
    <div className="font-sans bg-slate-50 min-h-screen pb-16">
      <PageHero
        title="Academic Departments"
        subtitle="Specialized centers of learning and research preparing students for impactful careers and academic breakthroughs."
      />

      <div className="public-container mt-12 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {departmentsQuery.isLoading ? <p role="status" className="col-span-full rounded-2xl bg-white p-6 text-sm">Loading departments…</p> : departmentsQuery.isError ? <p role="alert" className="col-span-full rounded-2xl bg-rose-50 p-6 text-sm text-rose-800">Unable to load departments.</p> : departmentsData.length === 0 ? <p className="col-span-full rounded-2xl bg-white p-6 text-sm">No departments are published.</p> : departmentsData.map((dept) => (
            <div
              key={dept.id}
              className="public-lift overflow-hidden bg-white rounded-2xl shadow-xs border border-line hover:shadow-md transition-all flex flex-col justify-between"
            >
              <UniversityImage src={[publicImages.laboratory, publicImages.research, publicImages.students, publicImages.library][departmentsData.indexOf(dept) % 4]} alt={`${dept.name} academic spaces`} className="aspect-[16/7]" />
              <div className="p-6 sm:p-8">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                      {dept.code}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 mt-1">{dept.name}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  </div>
                </div>

                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{dept.description ?? '—'}</p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-slate-400" />
                    <span>Department code: <strong className="text-slate-800">{dept.code}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Published by the academic office</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Offered Degrees</p>
                  <div className="flex flex-wrap gap-2">
                    {[] .map((p, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-primary-soft text-primary text-xs font-medium"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                <Link
                  to={paths.degreePrograms}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary"
                >
                  <span>Explore curriculum</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
