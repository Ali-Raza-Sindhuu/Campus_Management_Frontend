import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, BookOpenCheck, Building2, ChevronLeft, ChevronRight, GraduationCap, HandCoins, Quote, Receipt } from 'lucide-react';
import { useHome } from '@/features/content/queries';
import { Button, ErrorState, Skeleton } from '@/shared/ui';
import { CoverArt, Section, SectionHeading } from '@/shared/ui/public';
import { daysUntil, formatDate, formatNumber, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { resolveMediaUrl } from '@/shared/lib/media';
import { EventRow, IconTile, PostCard, ProgramCard } from '../components/Cards';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// 3D only here, loaded after the page: the flat photo underneath is the still fallback.
const PhotoStack = lazy(() => import('../components/PhotoStack'));

/** P-01 Home — docs/12 (v3.0 "Swiss editorial" layout). */
function Hero({ banners }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || banners.length < 2) return undefined;
    const timer = setInterval(() => setIndex((current) => (current + 1) % banners.length), 7000);
    return () => clearInterval(timer);
  }, [paused, banners.length]);
  const banner = banners[index];
  if (!banner) return null;
  const pad = (value) => String(value).padStart(2, '0');

  return (
    <section className="relative isolate overflow-hidden bg-night-950" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label="Highlights">
      {banners.map((item, itemIndex) => (
        <img key={item.title} src={resolveMediaUrl(item.imageUrl)} alt="" className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-1000 ${itemIndex === index ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(11_12_15/0.95)_0%,rgb(11_12_15/0.55)_45%,rgb(11_12_15/0.2)_100%)]" aria-hidden="true" />
      <div className="container-page flex min-h-[600px] flex-col justify-end pb-12 pt-28 md:min-h-[680px]">
        <motion.div key={banner.title} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            {banner.eyebrow && <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white backdrop-blur"><span className="size-1.5 rounded-full bg-brand-500" aria-hidden="true" />{banner.eyebrow}</p>}
            <h1 className="text-balance text-[52px] font-medium leading-[0.98] text-white md:text-[84px]">{banner.title}</h1>
          </div>
          <div className="lg:pb-2">
            {banner.subtitle && <p className="max-w-md text-[17px] leading-7 text-white/75">{banner.subtitle}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              {banner.ctaLabel && <Button asChild variant="public-cta" size="lg"><Link to={banner.ctaUrl}>{banner.ctaLabel}<ArrowRight className="transition group-hover/button:translate-x-0.5" aria-hidden="true" /></Link></Button>}
              {banner.secondaryCtaLabel && <Button asChild variant="public-outline-light" size="lg"><Link to={banner.secondaryCtaUrl}>{banner.secondaryCtaLabel}</Link></Button>}
            </div>
          </div>
        </motion.div>
        {banners.length > 1 && (
          <div className="mt-14 flex items-center gap-5 border-t border-white/15 pt-5">
            <span className="font-display text-[13px] tabular-nums text-white/60"><span className="text-white">{pad(index + 1)}</span> / {pad(banners.length)}</span>
            <div className="flex flex-1 gap-2">
              {banners.map((item, itemIndex) => (
                <button key={item.title} type="button" onClick={() => setIndex(itemIndex)} aria-label={`Show slide ${itemIndex + 1}`} aria-current={itemIndex === index}
                  className={`h-[3px] flex-1 rounded-full transition-colors ${itemIndex === index ? 'bg-white' : 'bg-white/25 hover:bg-white/50'}`} />
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="public-outline-light" size="icon-md" onClick={() => setIndex((index - 1 + banners.length) % banners.length)} aria-label="Previous slide"><ChevronLeft /></Button>
              <Button variant="public-outline-light" size="icon-md" onClick={() => setIndex((index + 1) % banners.length)} aria-label="Next slide"><ChevronRight /></Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function CountUp({ value }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!value) return undefined;
    const started = performance.now();
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / 1400);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{formatNumber(shown)}</>;
}

/** Dark stats band directly under the hero — four quiet tiles (Caerwyn pattern). */
function Stats({ stats }) {
  const items = [
    ['Students', stats.students, '+'], ['Programmes', stats.programs, ''], ['Faculty members', stats.faculty, '+'], ['Buildings on campus', stats.buildings, ''],
  ];
  return (
    <section className="bg-night-950 pb-14">
      <div className="container-page grid grid-cols-2 gap-2 md:grid-cols-4">
        {items.map(([label, value, suffix]) => (
          <div key={label} className="public-tile rounded-xl bg-white/[0.05] p-5 md:p-6">
            <p className="font-display text-[34px] font-medium leading-none tabular-nums text-white md:text-[44px]"><CountUp value={value} />{suffix}</p>
            <p className="mt-3 text-[13.5px] text-white/55">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-[600px] rounded-none" />
      <div className="container-page py-16"><Skeleton className="h-32 w-full" /></div>
    </div>
  );
}

export default function HomePage() {
  useDocumentTitle();
  const { data, isPending, isError, error, refetch } = useHome();
  if (isPending) return <HomeSkeleton />;
  if (isError) return <div className="container-page py-20"><ErrorState error={error} onRetry={refetch} /></div>;

  const { banners, stats, highlights, faculties, featuredPrograms, news, events, notices, testimonials, buildings, openCycle } = data;
  const institution = data.institution ?? { name: 'Northbridge University', tagline: 'A connected campus for ambitious learners.', about: 'Northbridge University brings academic excellence, opportunity and community together.', establishedYear: null };
  const establishedYear = institution.establishedYear ? Number(institution.establishedYear) : null;
  const daysLeft = openCycle ? daysUntil(openCycle.closesAt) : null;
  const facultyWord = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][faculties.length] ?? String(faculties.length);

  return (
    <>
      <Hero banners={banners} />
      <Stats stats={stats} />

      {/* Quick links — four grey tiles */}
      <Section className="pb-0 md:pb-0">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <IconTile index="A.01" icon={GraduationCap} title="Admissions" text={openCycle ? `${openCycle.name} — open now` : 'Dates and how to apply'} to="/admissions" />
          <IconTile index="A.02" icon={BookOpenCheck} title="Programmes" text={`${stats.programs} undergraduate & graduate programmes`} to="/academics/programs" />
          <IconTile index="A.03" icon={Receipt} title="Fee structure" text="Transparent, semester-wise fees" to="/admissions/fee-structure" />
          <IconTile index="A.04" icon={HandCoins} title="Scholarships" text="Merit, need-based and external aid" to="/admissions/scholarships" />
        </div>
      </Section>

      {/* About */}
      <Section>
        <SectionHeading index="01" eyebrow="About Northbridge" title={institution.tagline} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="relative">
            <Suspense fallback={<div className="aspect-[4/3] w-full rounded-xl bg-ink-100" />}>
              <PhotoStack main={{ src: '/images/students.png', alt: 'Students on the Northbridge campus' }} others={buildings.filter((item) => item.photoUrl).slice(0, 2).map((item) => ({ src: resolveMediaUrl(item.photoUrl), alt: item.name }))} />
            </Suspense>
            <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-4 py-3 backdrop-blur">
              {establishedYear
                ? <><p className="font-display text-[22px] font-medium leading-none text-ink-950">Since {establishedYear}</p><p className="mt-1.5 text-[12.5px] text-ink-500">Educating leaders for {new Date().getFullYear() - establishedYear} years</p></>
                : <p className="font-display text-lg font-medium text-ink-950">Welcome to Northbridge</p>}
            </div>
          </div>
          <div className="flex flex-col">
            <p className="text-[19px] leading-8 text-ink-700">{institution.about}</p>
            <ul className="mt-10 grid gap-x-6 sm:grid-cols-3">
              {highlights.map((highlight, index) => (
                <li key={highlight.title} className="border-t border-ink-200 py-4">
                  <span className="font-display text-[12.5px] tabular-nums text-brand-600">{String(index + 1).padStart(2, '0')}</span>
                  <p className="mt-3 font-display text-[16px] font-medium text-ink-950">{highlight.title}</p>
                  <p className="mt-1 text-[14px] leading-6 text-ink-500">{highlight.text}</p>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center gap-5 pt-8">
              <Button asChild variant="public-outline" size="lg"><Link to="/about">Our story</Link></Button>
              <Link to="/about/leadership" className="group inline-flex items-center gap-1.5 text-[14.5px] font-medium text-ink-900">Message from the Vice-Chancellor <ArrowRight className="size-4 text-brand-600 transition group-hover:translate-x-1" aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </Section>

      {/* Faculties — numbered list on night (Paxton pattern) */}
      <Section tone="dark">
        <SectionHeading light index="02" eyebrow="Academics" title={`${facultyWord} faculties, one connected campus`}
          action={<Button asChild variant="public-outline-light"><Link to="/academics/faculties">All faculties</Link></Button>} />
        <ol className="border-b border-white/10">
          {faculties.map((faculty, index) => (
            <li key={faculty.code}>
              <Link to={`/academics/faculties/${faculty.code}`} className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-4 border-t border-white/10 py-5 md:grid-cols-[48px_minmax(0,1.1fr)_minmax(0,1fr)_auto_auto] md:gap-8">
                <span className="font-display text-[13px] tabular-nums text-white/45">{String(index + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="block font-display text-[20px] font-medium leading-snug text-white md:text-[24px]">{faculty.name.replace('Faculty of ', '')}</span>
                  <span className="mt-1 block text-[13px] text-white/50 md:hidden">{plural(faculty.departmentCount, 'department')} · {plural(faculty.programCount, 'programme')}</span>
                </span>
                <span className="hidden text-[14px] leading-6 text-white/55 md:line-clamp-2">{faculty.summary}</span>
                <span className="hidden gap-1.5 whitespace-nowrap md:flex">
                  <span className="rounded-full border border-white/15 px-2.5 py-1 text-[12px] text-white/70">{plural(faculty.departmentCount, 'department')}</span>
                  <span className="rounded-full border border-white/15 px-2.5 py-1 text-[12px] text-white/70">{plural(faculty.programCount, 'programme')}</span>
                </span>
                <span className="flex size-10 items-center justify-center rounded-full border border-white/15 text-white transition group-hover:border-brand-600 group-hover:bg-brand-600"><ArrowUpRight className="size-4" aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      {/* Featured programmes */}
      <Section>
        <SectionHeading index="03" eyebrow="Featured programmes" title="Programmes students love" action={<Button asChild variant="public-outline"><Link to="/academics/programs">Programme finder</Link></Button>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredPrograms.slice(0, 6).map((program) => <ProgramCard key={program.code} program={program} />)}
        </div>

        {openCycle && (
          <div className="mt-16 grid gap-8 rounded-2xl border border-ink-200 bg-ink-50 p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
            <div>
              <p className="inline-flex items-center gap-2 text-[13px] font-medium text-brand-700"><span className="size-1.5 rounded-full bg-brand-600" aria-hidden="true" />{openCycle.name}</p>
              <h2 className="mt-3 text-[28px] font-medium leading-tight text-ink-950 md:text-[36px]">Applications close {formatDate(openCycle.closesAt)}</h2>
              <p className="mt-2 text-[15px] text-ink-500">{openCycle.programCount} programmes open · Admission test on {formatDate(openCycle.testDate)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              {daysLeft > 0 && <div className="rounded-xl bg-white px-6 py-4 text-center ring-1 ring-ink-200"><p className="font-display text-[44px] font-medium leading-none tabular-nums text-brand-600">{daysLeft}</p><p className="mt-1.5 text-[12.5px] text-ink-500">days left</p></div>}
              <Button asChild variant="public-cta" size="lg"><Link to="/admissions">Start your application<ArrowRight aria-hidden="true" /></Link></Button>
            </div>
          </div>
        )}
      </Section>

      {/* Campus mosaic */}
      <Section tone="subtle">
        <SectionHeading index="04" eyebrow="Campus" title="Spaces built for learning and living" action={<Button asChild variant="public-outline"><Link to="/campus/facilities">Explore facilities</Link></Button>} />
        <div className="grid auto-rows-[210px] gap-3 md:grid-cols-4">
          {buildings.map((building, index) => (
            <Link key={building.code} to="/campus/facilities" className={`group relative overflow-hidden rounded-xl ${index === 0 ? 'md:col-span-2 md:row-span-2' : ''} ${index >= 3 ? 'md:col-span-2' : ''}`}>
              <CoverArt src={building.photoUrl} seed={building.code} icon={Building2} className="transition duration-500 group-hover:scale-[1.03]" />
              <div className="absolute inset-0 bg-gradient-to-t from-night-950/85 via-night-950/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
                <div>
                  <p className="text-[12px] text-white/60">{humanize(building.buildingType)}</p>
                  <h3 className="font-display text-[17px] font-medium text-white">{building.name}</h3>
                  <p className="text-[12.5px] text-white/60">{plural(building.roomCount, 'room')} · {plural(building.totalFloors, 'floor')}</p>
                </div>
                <ArrowUpRight className="size-5 shrink-0 text-white/60 transition group-hover:text-white" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </Section>

      {/* News + events */}
      <Section>
        <SectionHeading index="05" eyebrow="News & events" title="What’s happening at Northbridge"
          action={<div className="flex gap-2"><Button asChild variant="public-outline"><Link to="/news">All news</Link></Button><Button asChild variant="public-outline"><Link to="/events">All events</Link></Button></div>} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div>
            <div className="grid gap-4 sm:grid-cols-2">{news.slice(0, 2).map((post) => <PostCard key={post.slug} post={post} />)}</div>
            {notices.length > 0 && (
              <div className="mt-8">
                <p className="pub-index">Notices</p>
                <ul className="mt-3 divide-y divide-ink-100 border-y border-ink-100">
                  {notices.map((notice) => (
                    <li key={notice.slug}>
                      <Link to={`/news/${notice.slug}`} className="group flex items-center justify-between gap-4 py-3.5">
                        <span className="font-medium text-ink-800 group-hover:text-ink-950">{notice.title}</span>
                        <span className="shrink-0 text-[13px] text-ink-400">{formatDate(notice.publishedAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <div>
            <p className="pub-index mb-3">Upcoming events</p>
            <div className="space-y-3">{events.map((event) => <EventRow key={event.slug} event={event} />)}</div>
          </div>
        </div>
      </Section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <Section tone="subtle">
          <SectionHeading index="06" eyebrow="Student voices" title="In their own words" />
          <div className="grid gap-4 md:grid-cols-3">
            {testimonials.map((testimonial) => (
              <figure key={testimonial.name} className="flex flex-col rounded-xl bg-white p-7 ring-1 ring-ink-200">
                <Quote className="size-6 text-brand-600" aria-hidden="true" />
                <blockquote className="mt-5 flex-1 text-[17px] leading-8 text-ink-800">“{testimonial.quote}”</blockquote>
                <figcaption className="mt-8 flex items-center gap-3 border-t border-ink-100 pt-5">
                  {testimonial.photoUrl
                    ? <img src={resolveMediaUrl(testimonial.photoUrl)} alt="" loading="lazy" className="size-11 rounded-full object-cover object-top ring-1 ring-ink-200" />
                    : <span className="flex size-10 items-center justify-center rounded-full bg-ink-900 font-display text-[13px] font-medium text-white">{testimonial.name.split(' ').map((part) => part[0]).join('')}</span>}
                  <span><span className="block text-[14.5px] font-medium text-ink-950">{testimonial.name}</span><span className="block text-[13px] text-ink-500">{testimonial.programLabel}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
