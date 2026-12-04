import { Link } from 'react-router-dom';
import { paths } from '@/routes/paths';

const columns = [
  {
    title: 'Programmes',
    links: [
      ['Explore programmes', paths.programs],
      ['Short courses', paths.shortCourses],
      ['Degree programmes', paths.degreePrograms],
      ['Faculties', paths.faculties],
      ['Research', paths.research],
      ['Academic calendar', paths.academicCalendar],
    ],
  },
  {
    title: 'Admissions',
    links: [
      ['How to apply', paths.admissions],
      ['Apply online', paths.student.register],
      ['Tuition & fees', paths.tuitionFees],
      ['Scholarships', paths.scholarships],
      ['International students', paths.internationalStudents],
    ],
  },
  {
    title: 'About',
    links: [
      ['Our university', paths.about],
      ['Leadership', paths.leadership],
      ['Campus life', paths.campusLife],
      ['News & events', paths.newsAnnouncements],
      ['Careers', paths.careers],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#30353d] text-slate-100 border-t border-[#414750]">
      <div className="public-container py-16 md:py-20">
        <div className="grid gap-12 border-b border-white/10 pb-12 lg:grid-cols-[1.25fr_2fr]">
          <div>
            <Link to={paths.home} className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                <span className="text-sm font-bold tracking-tight">NB</span>
              </span>
              <span className="text-lg font-semibold tracking-tight text-white">NorthBridge University</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">
              A community of learners and thinkers preparing to solve meaningful problems and shape a more thoughtful future.
            </p>
            <p className="mt-6 text-sm text-slate-300">Direct contact details have not been published.</p>
            <Link to={paths.contact} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-white hover:underline">Use the contact form</Link>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <h2 className="text-sm font-semibold text-white">{column.title}</h2>
                <ul className="mt-4 space-y-1">
                  {column.links.map(([label, path]) => (
                    <li key={path}>
                      <Link to={path} className="inline-flex min-h-10 items-center text-sm text-white/65 transition-colors hover:text-white">{label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="py-8">
          <div>
            <h2 className="text-lg font-semibold">Newsletter subscriptions</h2>
            <p className="mt-1 text-sm text-white/65">Newsletter sign-up is unavailable.</p>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/15 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NorthBridge University. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
