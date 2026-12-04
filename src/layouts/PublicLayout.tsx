import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { setMobileNavOpen } from '@/store/slices/uiSlice';
import { useAppDispatch } from '@/store/hooks';
import { bodyFont } from '@/lib/theme';
import { paths } from '@/routes/paths';
import '@/styles/public.css';

const pageMetadata: Record<string, { title: string; description: string }> = {
  [paths.home]: { title: 'NorthBridge University | Learn, Discover, Lead', description: 'Explore study, research, admissions, and campus life at NorthBridge University.' },
  [paths.about]: { title: 'About NorthBridge University', description: 'Approved university profile content is not yet published.' },
  [paths.leadership]: { title: 'University Leadership', description: 'View published university leadership profiles.' },
  [paths.faculties]: { title: 'Faculties | NorthBridge University', description: 'Explore the faculties and academic communities at NorthBridge University.' },
  [paths.departments]: { title: 'Departments | NorthBridge University', description: 'Find departments, programmes, and academic expertise across the university.' },
  [paths.degreePrograms]: { title: 'Degree Programmes | NorthBridge University', description: 'Browse degree options and find a programme to match your goals.' },
  [paths.programs]: { title: 'Programmes | NorthBridge University', description: 'Explore undergraduate and postgraduate programmes at NorthBridge University.' },
  [paths.shortCourses]: { title: 'Short Courses | NorthBridge University', description: 'Explore practical short courses at NorthBridge University.' },
  [paths.admissions]: { title: 'Admissions | NorthBridge University', description: 'Review how to apply, entry guidance, key dates, fees, and admissions support.' },
  [paths.internationalStudents]: { title: 'International Students | NorthBridge University', description: 'Plan your application and university experience as an international student.' },
  [paths.scholarships]: { title: 'Scholarships | NorthBridge University', description: 'Explore scholarship and financial assistance opportunities.' },
  [paths.tuitionFees]: { title: 'Tuition & Fees | NorthBridge University', description: 'Published public fee schedules are not available yet.' },
  [paths.academicCalendar]: { title: 'Academic Calendar | NorthBridge University', description: 'See important academic dates, registration periods, and university events.' },
  [paths.research]: { title: 'Research & Innovation | NorthBridge University', description: 'View published research centres and opportunities.' },
  [paths.campusLife]: { title: 'Campus Life | NorthBridge University', description: 'View published student life and campus activity information.' },
  [paths.campusFacilities]: { title: 'Campus Facilities | NorthBridge University', description: 'View published campus facility information.' },
  [paths.newsAnnouncements]: { title: 'University News | NorthBridge University', description: 'Read the latest university stories, research updates, and announcements.' },
  [paths.events]: { title: 'Events | NorthBridge University', description: 'Find upcoming lectures, workshops, community events, and campus activities.' },
  [paths.careers]: { title: 'Careers | NorthBridge University', description: 'Explore career opportunities and join the NorthBridge University community.' },
  [paths.contact]: { title: 'Contact NorthBridge University', description: 'Contact admissions and university teams for guidance and support.' },
  [paths.faqs]: { title: 'Frequently Asked Questions | NorthBridge University', description: 'Find answers about admissions, programmes, fees, campus life, and international study.' },
};

export function PublicLayout() {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const [showTop, setShowTop] = useState(false);
  const [showApply, setShowApply] = useState(false);

  const metadata = pageMetadata[pathname] ?? (pathname.startsWith(`${paths.programs}/`)
    ? { title: 'Programme | NorthBridge University', description: 'Published programme information and curriculum details.' }
    : pathname.startsWith(`${paths.shortCourses}/`)
      ? { title: 'Short Course | NorthBridge University', description: 'Published short-course information.' }
      : {
        title: 'NorthBridge University',
        description: 'Learn, discover, and lead at NorthBridge University.',
      });

  useEffect(() => {
    dispatch(setMobileNavOpen(false));
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.title = metadata.title;
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = metadata.description;
  }, [pathname, dispatch, metadata.title, metadata.description]);

  useEffect(() => {
    function updateScrollButton() {
      setShowTop(window.scrollY > 420);
      setShowApply(window.scrollY > 420);
    }
    window.addEventListener('scroll', updateScrollButton, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollButton);
  }, []);

  return (
    <div className={`public-site flex min-h-dvh flex-col bg-white text-ink ${bodyFont}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow-lg"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
        {showApply && <Link to={paths.student.register} className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-xl hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:hidden">Apply now</Link>}
        {showTop && (
          <button type="button" aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white shadow-xl hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <ArrowUp className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}
