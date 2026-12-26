import { resolveMediaUrl } from '@/shared/lib/media';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock, MapPin } from 'lucide-react';
import { CoverArt } from '@/shared/ui/public';
import { dateParts, formatDate, formatTime, humanize } from '@/shared/lib/format';

/*
 * Public cards — v3.0 (docs/12 building blocks). Framed media (p-2 inset), hairline meta rows,
 * neutral labels; red is kept for the one action or accent per card.
 */

export function ProgramCard({ program }) {
  return (
    <article className="public-card group relative flex h-full flex-col rounded-xl border border-ink-200 bg-white p-2 transition duration-200 hover:border-ink-300 hover:shadow-raised">
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg">
        <CoverArt src={program.heroImageUrl} seed={program.code} label={program.shortName ?? program.code} className="transition duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-medium text-ink-800">{program.levelCode}</span>
          {program.isAdmissionOpen && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-medium text-ink-800"><span className="size-1.5 rounded-full bg-brand-600" aria-hidden="true" />Admissions open</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <p className="flex items-center justify-between gap-3 text-[12.5px] text-ink-500">
          <span className="truncate">{program.departmentName?.replace('Department of ', '')}</span>
          <span className="font-mono text-[11.5px] text-ink-400">{program.code}</span>
        </p>
        <h3 className="mt-1.5 text-[19px] font-medium leading-snug text-ink-950">
          <Link to={`/academics/programs/${program.code}`} className="after:absolute after:inset-0 focus:outline-none">{program.name}</Link>
        </h3>
        {program.summary && <p className="mt-2 line-clamp-2 text-[14.5px] leading-6 text-ink-500">{program.summary}</p>}
        <dl className="mt-auto grid grid-cols-3 gap-3 border-t border-ink-100 pt-4 text-[13px]">
          <div><dt className="text-ink-400">Duration</dt><dd className="mt-0.5 font-medium text-ink-800">{program.durationYears} years</dd></div>
          <div><dt className="text-ink-400">Credits</dt><dd className="mt-0.5 font-medium tabular-nums text-ink-800">{program.totalCreditHours}</dd></div>
          <div><dt className="text-ink-400">Timing</dt><dd className="mt-0.5 font-medium text-ink-800">{humanize(program.mode)}</dd></div>
        </dl>
      </div>
    </article>
  );
}

export function PostCard({ post }) {
  const notice = post.postType === 'notice';
  return (
    <article className="public-card group relative flex h-full flex-col rounded-xl border border-ink-200 bg-white p-2 transition duration-200 hover:border-ink-300 hover:shadow-raised">
      <div className="aspect-[16/10] overflow-hidden rounded-lg">
        <CoverArt src={post.coverImageUrl} seed={post.slug} icon={notice ? CalendarDays : BookOpen} className="transition duration-500 group-hover:scale-[1.03]" />
      </div>
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <p className="flex items-center gap-2 text-[12.5px] text-ink-500">
          <span className={notice ? 'font-medium text-brand-700' : 'font-medium text-ink-800'}>{notice ? 'Notice' : 'News'}</span>
          <span className="size-1 rounded-full bg-ink-300" aria-hidden="true" />
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </p>
        <h3 className="mt-2 text-[18px] font-medium leading-snug text-ink-950">
          <Link to={`/news/${post.slug}`} className="after:absolute after:inset-0 focus:outline-none">{post.title}</Link>
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-[14.5px] leading-6 text-ink-500">{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[13.5px] font-medium text-ink-900">Read story <ArrowRight className="size-4 text-brand-600 transition group-hover:translate-x-1" aria-hidden="true" /></span>
      </div>
    </article>
  );
}

export function EventRow({ event }) {
  const { day, month, weekday } = dateParts(event.eventStartsAt);
  return (
    <article className="public-card group relative flex items-center gap-5 rounded-xl border border-ink-200 bg-white p-4 transition duration-200 hover:border-ink-300 hover:shadow-raised">
      <div className="flex w-14 shrink-0 flex-col items-center border-r border-ink-100 pr-5">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-brand-600">{month}</span>
        <span className="font-display text-[30px] font-medium leading-none tabular-nums text-ink-950">{day}</span>
        <span className="mt-1 text-[11px] text-ink-400">{weekday}</span>
      </div>
      {event.coverImageUrl && <div className="hidden h-[72px] w-[108px] shrink-0 overflow-hidden rounded-lg bg-ink-100 sm:block"><img src={resolveMediaUrl(event.coverImageUrl)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" /></div>}
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-[16.5px] font-medium leading-snug text-ink-950">
          <Link to={`/events/${event.slug}`} className="after:absolute after:inset-0 focus:outline-none">{event.title}</Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-500">
          <span className="flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden="true" />{formatTime(event.eventStartsAt)}{event.eventEndsAt ? ` – ${formatTime(event.eventEndsAt)}` : ''}</span>
          {event.venueText && <span className="flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden="true" />{event.venueText}</span>}
        </p>
      </div>
      <ArrowUpRight className="size-4 shrink-0 self-start text-ink-300 transition group-hover:text-brand-600" aria-hidden="true" />
    </article>
  );
}

/** Grey tile with an index label, icon, arrow and title (Caerwyn "research focus" tile). */
export function IconTile({ icon: Icon, title, text, to, index }) {
  const content = (
    <>
      <span className="flex items-start justify-between">
        <span className="flex size-10 items-center justify-center rounded-lg bg-white text-ink-800 ring-1 ring-ink-200 transition group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600"><Icon className="size-[18px]" aria-hidden="true" /></span>
        {index ? <span className="font-display text-[12.5px] tabular-nums text-ink-400">{index}</span> : null}
      </span>
      <span className="mt-10 flex items-end justify-between gap-3">
        <span>
          <span className="block font-display text-[17px] font-medium text-ink-950">{title}</span>
          {text && <span className="mt-1 block text-[14px] leading-6 text-ink-500">{text}</span>}
        </span>
        {to && <ArrowUpRight className="size-5 shrink-0 text-ink-300 transition group-hover:text-brand-600" aria-hidden="true" />}
      </span>
    </>
  );
  const base = 'group flex h-full flex-col justify-between rounded-xl bg-ink-50 p-5 ring-1 ring-inset ring-transparent transition duration-200';
  return to
    ? <Link to={to} className={`${base} hover:bg-white hover:shadow-raised hover:ring-ink-200`}>{content}</Link>
    : <div className={base}>{content}</div>;
}
