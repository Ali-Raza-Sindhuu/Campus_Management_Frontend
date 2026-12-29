import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Minimize, Presentation, Printer } from 'lucide-react';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Button } from '@/shared/ui/Button';
import { QueryState, Skeleton } from '@/shared/ui/States';
import { cn } from '@/shared/lib/cn';
import { hasPermission, useMe } from '@/features/identity/queries';
import { useManual } from '../api';
import { CHAPTERS } from '../chapters';
import { usePresent } from '../usePresent';
import { useManualUrl } from '../useManualUrl';
import { ShowMe } from './ShowMe';
import '@/styles/manual.css';

/** The bar under a presentation: every chapter the person may open, previous and next. Page Up and Page Down work too. */
function PresentBar({ slug, onLeave }) {
  const { data: me } = useMe(); const navigate = useNavigate();
  const chapters = CHAPTERS.filter((chapter) => hasPermission(me, chapter.permission));
  const at = chapters.findIndex((chapter) => chapter.slug === slug);
  const before = chapters[at - 1]?.to; const after = chapters[at + 1]?.to;
  useEffect(() => {
    const onKey = (event) => { const to = { PageDown: after, PageUp: before }[event.key]; if (to) { event.preventDefault(); navigate(to); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [after, before, navigate]);
  return (
    <nav className="manual-present-bar manual-screen-only" aria-label="Chapters">
      <button type="button" className="manual-control" aria-label="Previous chapter" title="Previous chapter" disabled={!before} onClick={() => navigate(before)}><ChevronLeft className="size-4" aria-hidden="true" /></button>
      <ol>{chapters.map((chapter) => <li key={chapter.slug}><Link to={chapter.to} aria-current={chapter.slug === slug ? 'page' : undefined}>{chapter.title}</Link></li>)}</ol>
      <button type="button" className="manual-control" aria-label="Next chapter" title="Next chapter" disabled={!after} onClick={() => navigate(after)}><ChevronRight className="size-4" aria-hidden="true" /></button>
      <button type="button" className="manual-control" aria-label="End the presentation" title="End the presentation" onClick={onLeave}><Minimize className="size-4" aria-hidden="true" /></button>
    </nav>
  );
}

/** What the five chapters share: title, tools, print, presentation, "Show me" (`?form=`) and the printed footer. */
export function ManualShell({ slug, tools, children, showShellActions = true, description, pageClassName }) {
  const query = useManual(slug);
  const { params, go } = useManualUrl();
  const [presenting, togglePresent] = usePresent();
  const { title } = CHAPTERS.find((chapter) => chapter.slug === slug);
  useEffect(() => { document.title = `${title} · User manual · Northbridge University`; }, [title]);
  return (
    <div className={cn('user-manual', pageClassName, presenting && 'is-presenting')}>
      <PageHeader
        title={title}
        description={description}
        className={cn('mb-4', pageClassName === 'manual-features-page' && 'manual-feature-page-header')}
        actions={(
          <div className="manual-screen-only flex items-center gap-2">
            {query.data && tools?.(query.data)}
            {showShellActions && <Button variant="secondary" size="icon-md" aria-label="Print or save as PDF" title="Print or save as PDF" disabled={!query.data} onClick={() => window.print()}><Printer aria-hidden="true" /></Button>}
            {showShellActions && !presenting && document.fullscreenEnabled !== false && <Button disabled={!query.data} onClick={togglePresent}><Presentation aria-hidden="true" />Present</Button>}
          </div>
        )}
      />
      <QueryState query={query} loading={<Skeleton className="manual-stage" />}>
        {(data) => (
          <>
            {children(data)}
            <p className="manual-print-only manual-footer">Northbridge University, user manual, {title}, {data.revision}</p>
          </>
        )}
      </QueryState>
      {presenting && <PresentBar slug={slug} onLeave={togglePresent} />}
      <ShowMe id={params.get('form')} onClose={() => go({ form: null })} />
    </div>
  );
}
