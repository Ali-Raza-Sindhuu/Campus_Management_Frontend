import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Award, BookOpenCheck, Building2, CalendarClock, ChevronLeft, ChevronRight, GraduationCap, HandCoins, Quote, Receipt } from 'lucide-react';
import { useHome } from '@/features/content/queries';
import { Button, CoverArt, ErrorState, Section, SectionHeading, Skeleton } from '@/shared/ui';
import { daysUntil, formatDate, formatNumber, humanize } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { EventRow, IconTile, PostCard, ProgramCard } from '../components/Cards';

/** P-01 Home — docs/12. */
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

  return (
    <section className="relative isolate min-h-[560px] overflow-hidden bg-brand-900 md:min-h-[640px]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label="Highlights">
      {banners.map((item, itemIndex) => (
        <img key={item.title} src={item.imageUrl} alt="" className={`absolute inset-0 -z-20 h-full w-full object-cover transition-opacity duration-1000 ${itemIndex === index ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(95deg,#4f0716_10%,rgb(79_7_22/0.82)_45%,rgb(17_24_39/0.25))]" aria-hidden="true" />
      <div className="container-page flex min-h-[560px] flex-col justify-center py-20 md:min-h-[640px]">
        <motion.div key={banner.title} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="max-w-3xl">
          {banner.eyebrow && <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-semibold text-gold-300 backdrop-blur"><span className="size-1.5 rounded-full bg-gold-300" />{banner.eyebrow}</p>}
          <h1 className="text-balance text-5xl font-extrabold leading-[1.05] text-white md:text-[68px]">{banner.title}</h1>
          {banner.subtitle && <p className="mt-6 max-w-2xl text-lg leading-8 text-white/80 md:text-xl">{banner.subtitle}</p>}
          <div className="mt-9 flex flex-wrap gap-4">
            {banner.ctaLabel && <Button asChild variant="public-cta" size="xl"><Link to={banner.ctaUrl}>{banner.ctaLabel}<ArrowRight className="transition group-hover/button:translate-x-1" aria-hidden="true" /></Link></Button>}
            {banner.secondaryCtaLabel && <Button asChild variant="public-outline-light" size="xl"><Link to={banner.secondaryCtaUrl}>{banner.secondaryCtaLabel}</Link></Button>}
          </div>
        </motion.div>
        {banners.length > 1 && (
          <div className="mt-14 flex items-center gap-4">
            <Button variant="public-outline-light" size="icon-md" onClick={() => setIndex((index - 1 + banners.length) % banners.length)} aria-label="Previous slide"><ChevronLeft /></Button>
            <div className="flex gap-2">
              {banners.map((item, itemIndex) => (
                <button key={item.title} type="button" onClick={() => setIndex(itemIndex)} aria-label={`Show slide ${itemIndex + 1}`} aria-current={itemIndex === index}
                  className={`h-1.5 rounded-full transition-all ${itemIndex === index ? 'w-10 bg-white' : 'w-5 bg-white/40 hover:bg-white/70'}`} />
              ))}
            </div>
            <Button variant="public-outline-light" size="icon-md" onClick={() => setIndex((index + 1) % banners.length)} aria-label="Next slide"><ChevronRight /></Button>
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

function Stats({ stats }) {
  const items = [
    ['Students', stats.students, '+'], ['Programmes', stats.programs, ''], ['Faculty members', stats.faculty, '+'], ['Buildings on campus', stats.buildings, ''],
  ];
  return (
    <div className="relative z-10 -mt-14 container-page">
      <div className="grid grid-cols-2 overflow-hidden rounded-2xl bg-white shadow-overlay ring-1 ring-ink-200 md:grid-cols-4">
        {items.map(([label, value, suffix], index) => (
          <div key={label} className={`p-6 md:p-8 ${index > 0 ? 'border-ink-100 md:border-l' : ''} ${index % 2 ? 'border-l' : ''} ${index > 1 ? 'border-t md:border-t-0' : ''}`}>
            <p className="font-display text-3xl font-extrabold text-brand-700 tabular-nums md:text-[44px]"><CountUp value={value} />{suffix}</p>
            <p className="mt-1 text-sm font-medium text-ink-500 md:text-base">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-[560px] rounded-none" />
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

  return (
    <>
      <Hero banners={banners} />
      <Stats stats={stats} />

      <Section className="pb-0 md:pb-0">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <IconTile icon={GraduationCap} title="Admissions" text={openCycle ? `${openCycle.name} — open now` : 'Dates and how to apply'} to="/admissions" />
          <IconTile icon={BookOpenCheck} title="Programmes" text={`${stats.programs} undergraduate & graduate programmes`} to="/academics/programs" />
          <IconTile icon={Receipt} title="Fee structure" text="Transparent, semester-wise fees" to="/admissions/fee-structure" />
          <IconTile icon={HandCoins} title="Scholarships" text="Merit, need-based and external aid" to="/admissions/scholarships" />
        </div>
      </Section>

      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative">
            <div className="overflow-hidden rounded-2xl shadow-overlay"><img src="/images/students.png" alt="Students on the Northbridge campus" className="aspect-[4/3] w-full object-cover" loading="lazy" /></div>
            <div className="absolute -bottom-6 -right-4 hidden rounded-xl bg-white p-5 shadow-overlay ring-1 ring-ink-200 sm:block">
              {establishedYear ? <><p className="font-display text-3xl font-extrabold text-brand-700">Since {establishedYear}</p><p className="text-sm text-ink-500">Educating leaders for {new Date().getFullYear() - establishedYear} years</p></> : <p className="font-display text-2xl font-extrabold text-brand-700">Welcome to Northbridge</p>}
            </div>
          </div>
          <div>
            <SectionHeading eyebrow="About Northbridge" title={institution.tagline} className="mb-6 md:mb-6" />
            <p className="text-lg leading-8 text-ink-600">{institution.about}</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-3">
              {highlights.map((highlight) => (
                <li key={highlight.title} className="rounded-xl border border-ink-200 p-4">
                  <Award className="size-5 text-gold-500" aria-hidden="true" />
                  <p className="mt-2 font-display font-bold">{highlight.title}</p>
                  <p className="mt-1 text-sm text-ink-500">{highlight.text}</p>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild variant="public-outline" size="lg"><Link to="/about">Our story</Link></Button>
              <Button asChild variant="link" size="lg"><Link to="/about/leadership">Message from the Vice-Chancellor <ArrowRight aria-hidden="true" /></Link></Button>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="subtle">
        <SectionHeading eyebrow="Academics" title="Five faculties, one connected campus" description="Choose from undergraduate, graduate and doctoral programmes taught by experienced faculty." action={<Button asChild variant="public-outline"><Link to="/academics/faculties">All faculties</Link></Button>} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {faculties.map((faculty) => (
            <Link key={faculty.code} to={`/academics/faculties/${faculty.code}`} className="group relative flex min-h-64 flex-col justify-end overflow-hidden rounded-xl p-5 text-white shadow-card transition hover:-translate-y-1 hover:shadow-overlay">
              <CoverArt src={faculty.heroImageUrl} seed={faculty.code} className="absolute inset-0 -z-0 transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="relative">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">{faculty.programCount} programmes</p>
                <h3 className="mt-1 font-display text-lg font-bold leading-snug text-white">{faculty.name.replace('Faculty of ', '')}</h3>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-gold-300">Explore <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Featured programmes" title="Programmes students love" action={<Button asChild variant="public-outline"><Link to="/academics/programs">Programme finder</Link></Button>} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredPrograms.slice(0, 6).map((program) => <ProgramCard key={program.code} program={program} />)}
        </div>
      </Section>

      {openCycle && (
        <section className="bg-brand-700">
          <div className="container-page flex flex-col items-start gap-8 py-14 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <span className="hidden size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-gold-300 sm:flex"><CalendarClock className="size-7" aria-hidden="true" /></span>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-gold-300">{openCycle.name}</p>
                <h2 className="mt-2 text-3xl font-extrabold text-white md:text-4xl">Applications close {formatDate(openCycle.closesAt)}</h2>
                <p className="mt-2 text-white/75">{openCycle.programCount} programmes open · Admission test on {formatDate(openCycle.testDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              {daysLeft > 0 && <div className="text-center text-white"><p className="font-display text-5xl font-extrabold tabular-nums">{daysLeft}</p><p className="text-sm text-white/70">days left</p></div>}
              <Button asChild variant="public-outline-light" size="xl"><Link to="/admissions">Start your application</Link></Button>
            </div>
          </div>
        </section>
      )}

      <Section tone="subtle">
        <SectionHeading eyebrow="Campus" title="Spaces built for learning and living" description="Every lab, lecture hall and hostel room is part of one campus — and it keeps growing." action={<Button asChild variant="public-outline"><Link to="/campus/facilities">Explore facilities</Link></Button>} />
        <div className="grid auto-rows-[200px] gap-4 md:grid-cols-4">
          {buildings.map((building, index) => (
            <Link key={building.code} to="/campus/facilities" className={`group relative overflow-hidden rounded-xl ${index === 0 ? 'md:col-span-2 md:row-span-2' : ''} ${index === 3 ? 'md:col-span-2' : ''}`}>
              <CoverArt src={building.photoUrl} seed={building.code} icon={Building2} className="transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-0 p-5 text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">{humanize(building.buildingType)}</p>
                <h3 className="font-display text-lg font-bold text-white">{building.name}</h3>
                <p className="text-sm text-white/70">{building.roomCount} rooms · {building.totalFloors} floors</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <SectionHeading eyebrow="Latest news" title="What’s happening at Northbridge" action={<Button asChild variant="link"><Link to="/news">All news <ArrowRight aria-hidden="true" /></Link></Button>} className="md:mb-8" />
            <div className="grid gap-6 sm:grid-cols-2">{news.slice(0, 2).map((post) => <PostCard key={post.slug} post={post} />)}</div>
            {notices.length > 0 && (
              <div className="mt-6 rounded-xl border border-gold-300 bg-gold-100/60 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">Notices</p>
                <ul className="mt-3 space-y-2">
                  {notices.map((notice) => <li key={notice.slug}><Link to={`/news/${notice.slug}`} className="font-medium text-ink-800 hover:text-brand-700">{notice.title}</Link> <span className="text-sm text-ink-500">· {formatDate(notice.publishedAt)}</span></li>)}
                </ul>
              </div>
            )}
          </div>
          <div>
            <SectionHeading eyebrow="Upcoming events" title="Join us on campus" action={<Button asChild variant="link"><Link to="/events">All events <ArrowRight aria-hidden="true" /></Link></Button>} className="md:mb-8" />
            <div className="space-y-4">{events.map((event) => <EventRow key={event.slug} event={event} />)}</div>
          </div>
        </div>
      </Section>

      {testimonials.length > 0 && (
        <Section tone="dark" className="relative overflow-hidden">
          <SectionHeading eyebrow="Student voices" title="In their own words" light align="center" />
          <div className="grid gap-6 md:grid-cols-3">
            {testimonials.map((testimonial) => (
              <figure key={testimonial.name} className="flex flex-col rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
                <Quote className="size-8 text-gold-300" aria-hidden="true" />
                <blockquote className="mt-4 flex-1 text-lg leading-8 text-white/85">“{testimonial.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-full bg-brand-600 font-display font-bold text-white">{testimonial.name.split(' ').map((part) => part[0]).join('')}</span>
                  <span><span className="block font-semibold text-white">{testimonial.name}</span><span className="block text-sm text-white/60">{testimonial.programLabel}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}

      <section className="relative isolate overflow-hidden bg-brand-600">
        <div className="absolute -right-24 -top-24 -z-10 size-96 rounded-full bg-brand-500/60" aria-hidden="true" />
        <div className="absolute -bottom-32 left-1/3 -z-10 size-80 rounded-full bg-brand-700/60" aria-hidden="true" />
        <div className="container-page flex flex-col items-center py-20 text-center">
          <h2 className="max-w-3xl text-balance text-4xl font-extrabold text-white md:text-5xl">Your future starts on this campus</h2>
          <p className="mt-4 max-w-xl text-lg text-white/80">Talk to our admissions team, visit during an open house, or start your application today.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button asChild variant="public-outline-light" size="xl" className="bg-white text-brand-700 hover:bg-brand-50 hover:text-brand-800"><Link to="/admissions">Apply now</Link></Button>
            <Button asChild variant="public-outline-light" size="xl"><Link to="/admissions/inquiry">Ask a question</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}
