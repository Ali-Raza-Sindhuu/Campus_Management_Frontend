import { Link } from 'react-router-dom';
import { BookOpen, CalendarDays } from 'lucide-react';
import { CoverArt } from '@/shared/ui/public';
import { dateParts, formatDate, formatTime, humanize } from '@/shared/lib/format';

/* Public cards — docs/10 §13. A clear photograph, a serif title, one line of facts; the crimson line answers the pointer. */
const Photo = ({ className = 'aspect-[16/10]', ...cover }) => (
  <div className={`relative overflow-hidden rounded-md ${className}`}>
    <CoverArt {...cover} className="transition duration-500 group-hover:scale-[1.04]" />
    <span className="card-line absolute inset-x-0 bottom-0 h-1 bg-brand-600" aria-hidden="true" />
  </div>
);
const cardLink = 'after:absolute after:inset-0 group-hover:text-brand-600 focus:outline-none focus-visible:underline';

export function ProgramCard({ program }) {
  return (
    <article className="public-card group flex h-full flex-col">
      <Photo src={program.heroImageUrl} seed={program.code} label={program.shortName ?? program.code} />
      <h3 className="mt-4 text-[21px] font-medium leading-snug text-ink-950">
        <Link to={`/academics/programs/${program.code}`} className={cardLink}>{program.name}</Link>
      </h3>
      {program.summary && <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-6 text-ink-600">{program.summary}</p>}
      <p className="mt-3 text-[13.5px] font-semibold text-ink-800">
        {program.durationYears} years, {program.totalCreditHours} credits, {humanize(program.mode).toLowerCase()}
        {!program.isAdmissionOpen && <span className="block font-medium text-ink-500">Admissions closed</span>}
      </p>
    </article>
  );
}

export function PostCard({ post }) {
  const notice = post.postType === 'notice';
  return (
    <article className="public-card group flex h-full flex-col">
      <Photo src={post.coverImageUrl} seed={post.slug} icon={notice ? CalendarDays : BookOpen} />
      <time dateTime={post.publishedAt} className="mt-4 text-[13px] font-medium text-ink-500">{notice ? 'Notice, ' : ''}{formatDate(post.publishedAt)}</time>
      <h3 className="mt-1 text-[20px] font-medium leading-snug text-ink-950"><Link to={`/news/${post.slug}`} className={cardLink}>{post.title}</Link></h3>
      {post.excerpt && <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-6 text-ink-600">{post.excerpt}</p>}
    </article>
  );
}

export function EventRow({ event }) {
  const { day, month } = dateParts(event.eventStartsAt);
  return (
    <article className="public-card group flex items-center gap-5 border-b border-ink-200 py-4 last:border-b-0">
      <div className="flex size-[68px] shrink-0 flex-col items-center justify-center rounded-md bg-ink-100 transition-colors group-hover:bg-brand-600 group-hover:text-white">
        <span className="font-display text-[27px] font-medium leading-none">{day}</span>
        <span className="mt-1 text-[12px] font-semibold">{month.charAt(0) + month.slice(1).toLowerCase()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-[18px] font-medium leading-snug text-ink-950"><Link to={`/events/${event.slug}`} className={cardLink}>{event.title}</Link></h3>
        <p className="mt-1 text-[13.5px] text-ink-600">{formatTime(event.eventStartsAt)}{event.eventEndsAt ? ` to ${formatTime(event.eventEndsAt)}` : ''}{event.venueText ? `, ${event.venueText}` : ''}</p>
      </div>
    </article>
  );
}

/** A plain link tile: icon, title and one short fact. */
export function IconTile({ icon: Icon, title, text, to }) {
  const content = (
    <>
      {Icon && <Icon className="size-6 text-brand-600 transition-colors group-hover:text-white" strokeWidth={1.75} aria-hidden="true" />}
      <span className="mt-6 block font-display text-[19px] font-medium">{title}</span>
      {text && <span className="mt-1 block text-[14px] leading-6 text-ink-600 transition-colors group-hover:text-white">{text}</span>}
    </>
  );
  const base = 'group flex h-full flex-col rounded-md bg-ink-100 p-5';
  return to
    ? <Link to={to} className={`${base} transition-colors hover:bg-brand-600 hover:text-white focus-visible:shadow-focus focus-visible:outline-none`}>{content}</Link>
    : <div className={base.replace('group ', '')}>{content}</div>;
}
