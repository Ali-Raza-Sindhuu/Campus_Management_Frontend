import { ExternalLink, FileText, Lock, Megaphone, Pin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStudentTerms } from '@/features/registration/queries';
import { defaultTerm } from '@/features/registration/components/RegistrationUi';
import { formatDate, humanize } from '@/shared/lib/format';

/** Pieces used by several student pages. */
export function useCurrentTerm() {
  const terms = useStudentTerms();
  const id = defaultTerm(terms.data ?? [], 'current');
  return { terms, termId: id, term: terms.data?.find((row) => String(row.id) === id) };
}

/** Notices and materials of one or all courses. */
export function PostList({ posts, showCourse = false }) {
  return (
    <ul className="divide-y divide-ink-100">
      {posts.map((post) => (
        <li key={post.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700" title={post.kind === 'notice' ? 'Notice' : 'Material'}>{post.kind === 'notice' ? <Megaphone className="size-4" /> : <FileText className="size-4" />}</span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[14.5px] font-semibold text-ink-900">{post.title}{Boolean(post.isPinned) && <Pin className="size-3.5 shrink-0 text-brand-600" aria-label="Pinned" />}</p>
            <p className="text-[12.5px] text-ink-500">{showCourse && <><Link to={`/student/courses/${post.classSectionId}`} className="font-medium text-ink-700 hover:text-brand-700">{post.courseTitle}</Link>, </>}{post.postedByName}, {formatDate(post.createdAt)}</p>
            {post.body && <p className="mt-1.5 max-w-prose whitespace-pre-line text-[13.5px] text-ink-700">{post.body}</p>}
            {post.linkUrl && <a href={post.linkUrl} target="_blank" rel="noreferrer noopener" className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-[13.5px] font-medium text-brand-700 hover:underline"><ExternalLink className="size-3.5 shrink-0" /><span className="truncate">{post.linkUrl.replace(/^https?:\/\//, '')}</span></a>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function HoldNotice({ holds }) {
  if (!holds.length) return null;
  return (
    <div role="alert" className="rounded-2xl bg-danger-50 p-5 text-danger-700 ring-1 ring-danger-200">
      <p className="flex items-center gap-2 font-semibold"><Lock className="size-4" aria-hidden="true" />{holds.length === 1 ? 'A hold is on your record' : `${holds.length} holds are on your record`}</p>
      {holds.map((hold) => <p key={hold.id} className="mt-1.5 text-[13.5px]">{humanize(hold.holdType.toLowerCase())}: {hold.reason}. It blocks {hold.blocks.join(', ')}.</p>)}
      <p className="mt-2 text-[13px]">Contact the office that placed it. A fee hold lifts by itself once the voucher is paid.</p>
    </div>
  );
}
