import { useEffect, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ExternalLink } from 'lucide-react';
import { deletePage, errorsOf, pageAction, savePage, usePage, useWebsiteMutation } from '@/features/website/api';
import { BlockEditor } from '@/features/website/components/BlockEditor';
import { PhotoField, PreviewFrame } from '@/features/website/components/WebsiteUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { CmsSections } from '@/portals/public/components/CmsSections';
import { Badge, Button, ConfirmDialog, Field, Input, PageHeader, QueryState, RowActions, Tabs, Textarea } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDateTime } from '@/shared/lib/format';

/** A-901 Page builder — docs/13 §13.0, WB4: blocks on the left, the real page on the right. */
export default function WebsitePagePage() {
  const { id } = useParams();
  const query = usePage(id);
  useDocumentTitle(query.data?.content.title ?? 'Page');
  return <QueryState query={query}>{(page) => <Editor key={page.version} page={page} />}</QueryState>;
}

function Editor({ page }) {
  const navigate = useNavigate(); const { data: me } = useMe();
  const canEdit = hasPermission(me, 'content.pages.update'); const canPublish = hasPermission(me, 'content.pages.publish');
  const [content, setContent] = useState(page.content);
  const [asking, setAsking] = useState(null);
  const save = useWebsiteMutation(savePage); const act = useWebsiteMutation(pageAction); const remove = useWebsiteMutation(deletePage);
  const errors = errorsOf(save.error);
  const changed = JSON.stringify(content) !== JSON.stringify(page.content);
  const set = (key) => (event) => setContent({ ...content, [key]: event.target.value });
  const problem = (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message);
  const saveDraft = async () => (await save.mutateAsync({ id: page.id, version: page.version, ...content })).data.version;
  const run = async (action, message, extra) => { try { const version = action === 'publish' && changed ? await saveDraft() : page.version; await act.mutateAsync({ id: page.id, action, version, ...extra }); toast.success(message); setAsking(null); } catch (error) { setAsking(null); problem(error); } };
  const busy = save.isPending || act.isPending;
  const blocker = useBlocker(({ currentLocation, nextLocation }) => changed && !busy && !remove.isPending && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => { if (!changed) return undefined; const warn = (event) => event.preventDefault(); window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [changed]);
  const online = page.status === 'published';
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'Pages', to: '/admin/website/pages' }, { label: page.content.title }]} title={page.content.title} badge={<span className="flex gap-1.5"><Badge intent={online ? 'success' : 'neutral'} dot>{online ? 'Online' : 'Not online'}</Badge>{(page.hasDraft || changed) && online && <Badge intent="warning">{changed ? 'Not saved' : 'Unpublished changes'}</Badge>}</span>}
        description={page.hasDraft && page.draftAt ? `Draft saved ${formatDateTime(page.draftAt)}${page.draftByName ? ` by ${page.draftByName}` : ''}` : page.publishedAt ? `Published ${formatDateTime(page.publishedAt)}` : undefined}
        actions={<>
          {online && <Button variant="ghost" asChild><a href={page.path} target="_blank" rel="noreferrer"><ExternalLink className="size-4" />See it online</a></Button>}
          {canEdit && <Button variant="secondary" disabled={!changed || busy} loading={save.isPending} onClick={() => saveDraft().then(() => toast.success('Draft saved')).catch(problem)}>Save draft</Button>}
          {canPublish && <Button disabled={busy || (online && !changed && !page.hasDraft)} loading={act.isPending} onClick={() => run('publish', 'The page is online')}>Publish</Button>}
          <RowActions label="More actions" items={[
            { label: 'Remove the draft', onSelect: () => setAsking('discard'), hidden: !canEdit || !page.hasDraft || !online },
            { label: 'Take off the website', onSelect: () => setAsking('unpublish'), hidden: !canPublish || !online || page.isFixed },
            { label: 'Delete page', danger: true, onSelect: () => setAsking('delete'), hidden: page.isFixed || !hasPermission(me, 'content.pages.delete') },
          ]} />
        </>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <fieldset disabled={!canEdit} className="min-w-0">
          <Tabs label="Page parts" tabs={[
            { value: 'blocks', label: 'Content', content: <BlockEditor blocks={content.sections} errors={errors} onChange={(sections) => setContent({ ...content, sections })} /> },
            { value: 'top', label: 'Top and search', content: (
              <div className="space-y-5 rounded-2xl border border-ink-200 bg-white p-5">
                <Field label="Title" required error={errors.title}>{(field) => <Input {...field} value={content.title} onChange={set('title')} maxLength={190} />}</Field>
                <Field label="Line under the title" error={errors.subtitle}>{(field) => <Textarea {...field} rows={2} value={content.subtitle ?? ''} onChange={set('subtitle')} maxLength={300} />}</Field>
                <PhotoField label="Photo at the top" value={content.heroImageUrl} error={errors.heroImageUrl} onChange={(heroImageUrl) => setContent({ ...content, heroImageUrl })} />
                <div className="border-t border-ink-100 pt-5"><h3 className="mb-3 text-[14px] font-semibold text-ink-900">In search results</h3>
                  <div className="mb-4 rounded-lg bg-ink-50 p-3"><p className="truncate text-[15px] text-info-700">{content.seoTitle || content.title}</p><p className="truncate text-[12.5px] text-success-700">{window.location.host}{page.path}</p><p className="line-clamp-2 text-[13px] text-ink-600">{content.seoDescription || content.subtitle || 'Add a description so people know what they will find.'}</p></div>
                  <div className="space-y-4"><Field label="Search title" error={errors.seoTitle} helper={`${(content.seoTitle ?? '').length} of about 60 letters`}>{(field) => <Input {...field} value={content.seoTitle ?? ''} onChange={set('seoTitle')} maxLength={190} />}</Field><Field label="Search description" error={errors.seoDescription} helper={`${(content.seoDescription ?? '').length} of about 155 letters`}>{(field) => <Textarea {...field} rows={3} value={content.seoDescription ?? ''} onChange={set('seoDescription')} maxLength={300} />}</Field></div></div>
              </div>
            ) },
            { value: 'versions', label: 'Earlier versions', content: page.versions.length ? <ol className="divide-y divide-ink-100 rounded-2xl border border-ink-200 bg-white">{page.versions.map((version, index) => <li key={version.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><p className="text-[14px] font-medium text-ink-900">{formatDateTime(version.publishedAt)}</p><p className="text-[12.5px] text-ink-500">{version.publishedByName ?? 'Before this editor'}{index === 0 && online ? ', online now' : ''}</p></div>{canEdit && <Button size="sm" variant="secondary" disabled={busy || changed} title={changed ? 'Save or leave your changes first' : undefined} onClick={() => run('restore', 'That version is in the draft. Publish it to put it online.', { versionId: version.id })}>Use again</Button>}</li>)}</ol> : <p className="rounded-2xl border border-ink-200 bg-white p-5 text-[13.5px] text-ink-600">Each time you publish, the version is kept here so you can go back.</p> },
          ]} />
        </fieldset>
        <div className="xl:sticky xl:top-48 xl:self-start">
          <PreviewFrame title="How it looks" height={600}>
            <PageHero title={content.title} description={content.subtitle} image={content.heroImageUrl} breadcrumbs={[{ label: content.title }]} />
            <Section>{content.sections.length ? <CmsSections sections={content.sections} /> : <p className="py-16 text-center text-ink-500">Add the first block.</p>}</Section>
          </PreviewFrame>
        </div>
      </div>
      <ConfirmDialog open={asking === 'discard'} onOpenChange={() => setAsking(null)} title="Remove the draft?" description="The page online stays as it is. The unpublished changes are lost." confirmLabel="Remove draft" loading={act.isPending} onConfirm={() => run('discard', 'Draft removed')} />
      <ConfirmDialog open={asking === 'unpublish'} onOpenChange={() => setAsking(null)} title="Take this page off the website?" description="Visitors with the link see a not-found page. You can publish it again." confirmLabel="Take off" loading={act.isPending} onConfirm={() => run('unpublish', 'The page is no longer online')} />
      <ConfirmDialog open={asking === 'delete'} onOpenChange={() => setAsking(null)} title={`Delete ${page.content.title}?`} description="The page and its earlier versions are removed for good." confirmLabel="Delete page" loading={remove.isPending} onConfirm={() => remove.mutate(page.id, { onSuccess: () => { toast.success('Page deleted'); navigate('/admin/website/pages', { replace: true }); }, onError: problem })} />
      <ConfirmDialog open={blocker.state === 'blocked'} onOpenChange={(open) => !open && blocker.reset?.()} title="Leave without saving?" description="Your last changes to this page are not saved." confirmLabel="Leave" onConfirm={() => blocker.proceed?.()} />
    </div>
  );
}
