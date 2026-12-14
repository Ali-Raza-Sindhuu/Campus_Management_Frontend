import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, Clock, GraduationCap, MapPin } from 'lucide-react';
import { Badge, Card, CoverArt } from '@/shared/ui';
import { dateParts, formatDate, formatTime } from '@/shared/lib/format';

export function ProgramCard({ program }) {
  return (
    <Card as="article" interactive className="group flex h-full flex-col overflow-hidden">
      <div className="relative h-36 overflow-hidden">
        <CoverArt src={program.heroImageUrl} seed={program.code} label={program.shortName ?? program.code} className="transition duration-500 group-hover:scale-105" />
        <div className="absolute left-4 top-4 flex gap-2">
          <Badge intent="neutral" className="bg-white/95 ring-0">{program.levelCode}</Badge>
          {program.isAdmissionOpen && <Badge intent="success" dot className="bg-white/95 ring-0">Admissions open</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-600">{program.departmentName.replace('Department of ', '')}</p>
        <h3 className="mt-2 text-lg font-bold leading-snug">
          <Link to={`/academics/programs/${program.code}`} className="after:absolute after:inset-0 focus:outline-none">{program.name}</Link>
        </h3>
        {program.summary && <p className="mt-2 line-clamp-2 text-[15px] text-ink-500">{program.summary}</p>}
        <dl className="mt-auto flex flex-wrap gap-x-5 gap-y-2 border-t border-ink-100 pt-4 text-sm text-ink-600">
          <div className="flex items-center gap-1.5"><Clock className="size-4 text-ink-400" aria-hidden="true" /><dt className="sr-only">Duration</dt><dd>{program.durationYears} years</dd></div>
          <div className="flex items-center gap-1.5"><BookOpen className="size-4 text-ink-400" aria-hidden="true" /><dt className="sr-only">Credit hours</dt><dd>{program.totalCreditHours} credit hrs</dd></div>
          <div className="flex items-center gap-1.5 capitalize"><GraduationCap className="size-4 text-ink-400" aria-hidden="true" /><dt className="sr-only">Mode</dt><dd>{program.mode}</dd></div>
        </dl>
      </div>
    </Card>
  );
}

export function PostCard({ post }) {
  return (
    <Card as="article" interactive className="group relative flex h-full flex-col overflow-hidden">
      <div className="h-48 overflow-hidden">
        <CoverArt src={post.coverImageUrl} seed={post.slug} icon={post.postType === 'notice' ? CalendarDays : BookOpen} className="transition duration-500 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3 text-sm text-ink-500">
          <Badge intent={post.postType === 'notice' ? 'gold' : 'brand'}>{post.postType === 'notice' ? 'Notice' : 'News'}</Badge>
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </div>
        <h3 className="mt-3 text-lg font-bold leading-snug">
          <Link to={`/news/${post.slug}`} className="after:absolute after:inset-0 focus:outline-none group-hover:text-brand-700">{post.title}</Link>
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-[15px] text-ink-500">{post.excerpt}</p>}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-brand-600">Read more <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" /></span>
      </div>
    </Card>
  );
}

export function EventRow({ event }) {
  const { day, month, weekday } = dateParts(event.eventStartsAt);
  return (
    <article className="group relative flex gap-5 rounded-xl border border-ink-200 bg-white p-4 transition hover:border-brand-200 hover:shadow-raised sm:p-5">
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-50 py-2 text-brand-700">
        <span className="text-[11px] font-semibold tracking-[0.12em]">{month}</span>
        <span className="font-display text-3xl font-extrabold leading-none">{day}</span>
        <span className="text-[11px] text-brand-600">{weekday}</span>
      </div>
      <div className="min-w-0">
        <h3 className="font-display text-lg font-bold leading-snug">
          <Link to={`/events/${event.slug}`} className="after:absolute after:inset-0 focus:outline-none group-hover:text-brand-700">{event.title}</Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-500">
          <span className="flex items-center gap-1.5"><Clock className="size-4" aria-hidden="true" />{formatTime(event.eventStartsAt)}{event.eventEndsAt ? ` – ${formatTime(event.eventEndsAt)}` : ''}</span>
          {event.venueText && <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden="true" />{event.venueText}</span>}
        </p>
      </div>
    </article>
  );
}

export function IconTile({ icon: Icon, title, text, to }) {
  const content = (
    <>
      <span className="flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="size-6" aria-hidden="true" /></span>
      <span className="mt-4 block font-display text-lg font-bold text-ink-900">{title}</span>
      {text && <span className="mt-1 block text-[15px] text-ink-500">{text}</span>}
    </>
  );
  return to ? <Link to={to} className="group block rounded-xl border border-ink-200 bg-white p-6 transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-raised">{content}</Link>
    : <div className="group rounded-xl border border-ink-200 bg-white p-6">{content}</div>;
}
