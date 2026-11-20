import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Phone, Mail } from 'lucide-react';
import { paths } from '@/routes/paths';
import { university } from '@/data/university';
import { Input } from '@/components/ui/input';

const columns = [
  {
    title: 'Programmes',
    links: [
      ['Explore programmes', paths.programs],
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
      ['Apply online', paths.admissionsApply],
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
  const [subscribed, setSubscribed] = useState(false);

  function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubscribed(true);
  }

  return (
    <footer className="bg-slate-950 text-slate-100 border-t border-slate-800/80">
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
            <address className="mt-6 space-y-3 text-sm not-italic text-slate-300">
              <p className="flex gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" /><span>{university.address.line1}, {university.address.line2}</span></p>
              <a href={`tel:${university.contact.phone.replace(/[^\d+]/g, '')}`} className="flex min-h-11 items-center gap-3 hover:text-white"><Phone className="h-4 w-4 shrink-0 text-amber-400" />{university.contact.phone}</a>
              <a href={`mailto:${university.contact.generalEmail}`} className="flex min-h-11 items-center gap-3 hover:text-white"><Mail className="h-4 w-4 shrink-0 text-amber-400" />{university.contact.generalEmail}</a>
            </address>
            <div className="mt-5 flex gap-2">
              {[
                { label: 'LinkedIn', short: 'in' },
                { label: 'Instagram', short: 'ig' },
                { label: 'Facebook', short: 'f' },
              ].map(({ label, short }) => (
                <span key={label} role="img" aria-label={`${label} profile link to be provided`} title={`${label} profile coming soon`} className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-xs font-bold text-slate-400 hover:text-white transition-colors">
                  {short}
                </span>
              ))}
            </div>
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

        <div className="grid gap-8 py-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-lg font-semibold">A little NorthBridge in your inbox</h2>
            <p className="mt-1 text-sm text-white/65">University news, events, and application updates—sent occasionally.</p>
          </div>
          <form onSubmit={subscribe} className="flex w-full max-w-md gap-2">
            <Input required type="email" aria-label="Email address for newsletter" placeholder="Your email address" className="h-12 border-white/20 bg-white/10 text-white placeholder:text-white/50 focus-visible:ring-primary" />
            <button type="submit" className="flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
              Subscribe<ArrowRight className="h-4 w-4" />
            </button>
            {subscribed && <span role="status" className="sr-only">Thank you for subscribing.</span>}
          </form>
          {subscribed && <p role="status" className="text-xs text-white/70 md:col-span-2">Thank you for your interest. Newsletter sign-up will be available soon.</p>}
        </div>

        <div className="flex flex-col gap-4 border-t border-white/15 pt-6 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NorthBridge University. All rights reserved.</p>
          <nav aria-label="Policies" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to={paths.faqs} className="min-h-11 inline-flex items-center hover:text-white">Privacy</Link>
            <Link to={paths.faqs} className="min-h-11 inline-flex items-center hover:text-white">Terms of use</Link>
            <Link to={paths.contact} className="min-h-11 inline-flex items-center hover:text-white">Accessibility</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
