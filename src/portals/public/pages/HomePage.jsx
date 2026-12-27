import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { useHome } from '@/features/content/queries';
import { useBuildings } from '@/features/campus/queries';
import { Button, ErrorState, Skeleton } from '@/shared/ui';
import { Section, SectionHeading } from '@/shared/ui/public';
import { daysUntil, formatDate, plural } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { resolveMediaUrl } from '@/shared/lib/media';
import { EventRow, PostCard, ProgramCard } from '../components/Cards';
import { FacultyBrowser } from '../components/home/FacultyBrowser';
import { Figures } from '../components/home/Figures';
import { Hero } from '../components/home/Hero';
import { Voices } from '../components/home/Voices';

// The two 3D pieces load after the page.
const PhotoStack = lazy(() => import('../components/PhotoStack'));
const CampusModel = lazy(() => import('../components/CampusModel'));

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-[460px] rounded-none" />
      <div className="container-page py-16"><Skeleton className="h-32 w-full" /></div>
    </div>
  );
}

function QuickLinks({ openCycle, stats }) {
  const links = [
    ['Admissions', openCycle ? `Open until ${formatDate(openCycle.closesAt)}` : 'Dates and how to apply', '/admissions'],
    ['Programmes', `${stats.programs} to choose from`, '/academics/programs'],
    ['Fee structure', 'What each semester costs', '/admissions/fee-structure'],
    ['Scholarships', 'Merit and need-based', '/admissions/scholarships'],
  ];
  return (
    <nav aria-label="Popular pages" className="border-b border-ink-200 bg-white">
      <ul className="container-page grid grid-cols-2 lg:grid-cols-4">
        {links.map(([title, text, to]) => (
          <li key={to} className="border-ink-200 lg:border-l lg:last:border-r">
            <Link to={to} className="group block h-full px-1 py-5 transition-colors hover:bg-brand-600 focus-visible:shadow-focus focus-visible:outline-none sm:px-6">
              <span className="block font-display text-[21px] font-medium text-ink-950 transition-colors group-hover:text-white">{title}</span>
              <span className="mt-0.5 block text-[14px] text-ink-600 transition-colors group-hover:text-white">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Campus() {
  const buildings = useBuildings();
  if (!buildings.data?.length) return null;
  return (
    <Section tone="dark" className="md:py-12">
      <Suspense fallback={<div className="h-[460px]" />}>
        <CampusModel buildings={buildings.data} heading={<h2 className="text-[30px] font-medium leading-[1.12] text-white md:text-[38px]">Walk around the campus</h2>}
          action={<Button asChild variant="public-light" size="lg"><Link to="/campus/facilities">All facilities</Link></Button>} />
      </Suspense>
    </Section>
  );
}

/** P-01 Home — docs/12, look in docs/10 §13. */
export default function HomePage() {
  useDocumentTitle();
  const { data, isPending, isError, error, refetch } = useHome();
  if (isPending) return <HomeSkeleton />;
  if (isError) return <div className="container-page py-20"><ErrorState error={error} onRetry={refetch} /></div>;

  const { banners, stats, highlights, faculties, featuredPrograms, news, events, notices, testimonials, buildings, openCycle } = data;
  const institution = data.institution ?? { name: 'Northbridge University', tagline: 'A connected campus for ambitious learners.', about: '' };
  const daysLeft = openCycle ? daysUntil(openCycle.closesAt) : 0;
  const photos = buildings.filter((item) => item.photoUrl).slice(1, 3).map((item) => ({ src: resolveMediaUrl(item.photoUrl), alt: item.name }));

  return (
    <>
      <Hero banners={banners} />
      <QuickLinks openCycle={openCycle} stats={stats} />

      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Suspense fallback={<div className="aspect-[4/3] w-full rounded-md bg-ink-100" />}>
            <PhotoStack main={{ src: resolveMediaUrl('/media/site/team-meeting.jpg'), alt: 'Students working together' }} others={photos} />
          </Suspense>
          <div>
            <h2 className="text-[30px] font-medium leading-[1.12] text-ink-950 md:text-[38px]">{institution.tagline}</h2>
            <p className="mt-5 text-[16.5px] leading-8 text-ink-700">{institution.about}</p>
            <dl className="mt-6 grid gap-5 border-t border-ink-300 pt-5 sm:grid-cols-3">
              {highlights.map((item) => <div key={item.title}><dt className="font-display text-[20px] font-medium leading-tight text-brand-600">{item.title}</dt><dd className="mt-1.5 text-[13.5px] leading-5 text-ink-600">{item.text}</dd></div>)}
            </dl>
            <Button asChild variant="public-outline" size="lg" className="mt-7"><Link to="/about">Our story</Link></Button>
          </div>
        </div>
        <div className="mt-12"><Figures items={[['Students', stats.students, '+'], ['Teachers', stats.faculty, '+'], ['Programmes', stats.programs], ['Buildings', stats.buildings]]} /></div>
      </Section>

      <Section tone="subtle">
        <SectionHeading title={`${WORDS[faculties.length] ?? faculties.length} faculties`} action={<Button asChild variant="public-outline"><Link to="/academics/faculties">All faculties</Link></Button>} />
        <FacultyBrowser faculties={faculties} />
      </Section>

      <Section>
        <SectionHeading title="Programmes students love" action={<Button asChild variant="public-outline"><Link to="/academics/programs">Find your programme</Link></Button>} />
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{featuredPrograms.slice(0, 3).map((program) => <ProgramCard key={program.code} program={program} />)}</div>
      </Section>

      {openCycle && (
        <Section tone="brand" className="md:py-12">
          <div className="flex flex-wrap items-center justify-between gap-8">
            <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
              {daysLeft > 0 && <p className="font-display text-[84px] font-medium leading-none">{daysLeft}<span className="ml-3 text-[24px]">{daysLeft === 1 ? 'day left' : 'days left'}</span></p>}
              <div>
                <h2 className="text-[26px] font-medium leading-tight text-white md:text-[32px]">Applications close {formatDate(openCycle.closesAt)}</h2>
                <p className="mt-1.5 text-[15.5px] text-white">{plural(openCycle.programCount, 'programme')} open, admission test on {formatDate(openCycle.testDate)}</p>
              </div>
            </div>
            <Button asChild variant="public-light" size="lg"><Link to="/admissions">Start your application</Link></Button>
          </div>
        </Section>
      )}

      <Campus />

      <Section>
        <SectionHeading title="News and events" action={<div className="flex gap-3"><Button asChild variant="public-outline"><Link to="/news">All news</Link></Button><Button asChild variant="public-outline"><Link to="/events">All events</Link></Button></div>} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-14">
          <div className="grid content-start gap-x-6 gap-y-10 sm:grid-cols-2">{news.slice(0, 2).map((post) => <PostCard key={post.slug} post={post} />)}</div>
          <div className="-mt-4">{events.slice(0, 4).map((event) => <EventRow key={event.slug} event={event} />)}</div>
        </div>
        {notices.length > 0 && (
          <ul className="mt-10 grid gap-4 md:grid-cols-2">
            {notices.slice(0, 2).map((notice) => (
              <li key={notice.slug}><Link to={`/news/${notice.slug}`} className="flex h-full items-center justify-between gap-4 rounded-md bg-ink-100 px-5 py-4 text-[15px] font-semibold text-ink-900 transition-colors hover:bg-brand-600 hover:text-white">{notice.title}<span className="shrink-0 text-[13px] font-medium">{formatDate(notice.publishedAt)}</span></Link></li>
            ))}
          </ul>
        )}
      </Section>

      {testimonials.length > 0 && <Section tone="subtle"><SectionHeading title="In their own words" /><Voices testimonials={testimonials} /></Section>}
    </>
  );
}
