import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Bold, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Trash2 } from 'lucide-react';
import { deletePost, errorsOf, fromLocalInput, previewText, savePost, toLocalInput, usePost, useWebsiteMutation } from '@/features/website/api';
import { PhotoField, PhotoLibraryDialog, POST_TYPES, PreviewFrame, StateBadge } from '@/features/website/components/WebsiteUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, ConfirmDialog, Field, Input, PageHeader, QueryState, SegmentedControl, Textarea, usePrompt } from '@/shared/ui';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { resolveMediaUrl } from '@/shared/lib/media';
import { formatDate, formatDateTime, formatTime } from '@/shared/lib/format';

/** A-902 Post editor — docs/13 §13.0, WB1–WB3, WB5. */
export default function WebsitePostPage() {
  const { id } = useParams(); const [search] = useSearchParams(); const query = usePost(id);
  useDocumentTitle(id === 'new' ? 'New post' : query.data?.title ?? 'Post');
  if (id === 'new') return <Editor post={{ postType: POST_TYPES[search.get('type')] ? search.get('type') : 'news', state: 'draft' }} />;
  return <QueryState query={query}>{(post) => <Editor key={`${post.id}-${post.version}`} post={post} />}</QueryState>;
}

function Editor({ post }) {
  const navigate = useNavigate(); const { data: me } = useMe();
  const canPublish = hasPermission(me, 'content.posts.publish'); const isNew = !post.id;
  const canEdit = hasPermission(me, isNew ? 'content.posts.create' : 'content.posts.update') && (canPublish || post.state === 'draft');
  const [form, setForm] = useState(() => ({ postType: post.postType, title: post.title ?? '', slug: post.slug ?? '', excerpt: post.excerpt ?? '', bodySource: post.bodySource ?? '', coverImageUrl: post.coverImageUrl ?? '', eventStartsAt: toLocalInput(post.eventStartsAt), eventEndsAt: toLocalInput(post.eventEndsAt), venueText: post.venueText ?? '', later: post.state === 'scheduled' ? toLocalInput(post.publishedAt) : '' }));
  const [when, setWhen] = useState(post.state === 'scheduled' ? 'later' : 'now'); const [removing, setRemoving] = useState(false);
  const save = useWebsiteMutation(savePost); const remove = useWebsiteMutation(deletePost);
  const errors = errorsOf(save.error); const event = form.postType === 'event';
  const set = (key) => (input) => setForm({ ...form, [key]: input.target.value });
  const send = (publish, message) => save.mutate({ ...(isNew ? {} : { id: post.id, version: post.version }), postType: form.postType, title: form.title, slug: form.slug, excerpt: form.excerpt, bodySource: form.bodySource, coverImageUrl: form.coverImageUrl, eventStartsAt: event ? fromLocalInput(form.eventStartsAt) : '', eventEndsAt: event ? fromLocalInput(form.eventEndsAt) : '', venueText: event ? form.venueText : '', venueRoomId: event && form.venueText === (post.venueText ?? '') ? post.venueRoomId ?? '' : '', publish },
    { onSuccess: ({ data }) => { toast.success(message); if (isNew) navigate(`/admin/website/posts/${data.id}`, { replace: true }); }, onError: (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message) });
  const publish = () => (when === 'later' ? form.later ? send(fromLocalInput(form.later), 'The post is scheduled') : toast.error('Choose the day and time.') : send('now', post.state === 'live' ? 'Changes are online' : 'The post is online'));
  return (
    <div>
      <PageHeader breadcrumbs={[{ label: 'News and events', to: '/admin/website/posts' }, { label: isNew ? 'New post' : post.title }]} title={isNew ? 'New post' : post.title} badge={!isNew && <StateBadge state={post.state} />} description={!isNew && post.publishedAt ? `${post.state === 'scheduled' ? 'Goes online' : 'Online since'} ${formatDateTime(post.publishedAt)}` : undefined}
        actions={canEdit && <>
          {!isNew && hasPermission(me, 'content.posts.delete') && <Button variant="ghost" onClick={() => setRemoving(true)}><Trash2 className="size-4" />Delete</Button>}
          <Button variant="secondary" disabled={save.isPending} onClick={() => send('draft', post.state === 'draft' ? 'Draft saved' : 'The post is no longer online')}>{post.state === 'draft' ? 'Save draft' : 'Take offline'}</Button>
          {canPublish && <Button loading={save.isPending} onClick={publish}>{when === 'later' ? 'Schedule' : post.state === 'live' ? 'Save changes' : 'Publish'}</Button>}
        </>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        <fieldset disabled={!canEdit} className="min-w-0 space-y-6">
          <section className="space-y-5 rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
            <SegmentedControl label="Type" value={form.postType} onChange={(postType) => setForm({ ...form, postType })} items={Object.entries(POST_TYPES).map(([value, label]) => ({ value, label }))} />
            <Field label="Title" required error={errors.title}>{(field) => <Input {...field} value={form.title} onChange={set('title')} maxLength={220} className="h-11 text-[16px]" />}</Field>
            {event && <div className="grid gap-5 sm:grid-cols-2"><Field label="Starts" required error={errors.eventStartsAt}>{(field) => <Input {...field} type="datetime-local" value={form.eventStartsAt} onChange={set('eventStartsAt')} />}</Field><Field label="Ends" error={errors.eventEndsAt}>{(field) => <Input {...field} type="datetime-local" min={form.eventStartsAt} value={form.eventEndsAt} onChange={set('eventEndsAt')} />}</Field><Field label="Place" required error={errors.venueText} className="sm:col-span-2">{(field) => <Input {...field} value={form.venueText} onChange={set('venueText')} maxLength={190} placeholder="Main Auditorium" />}</Field></div>}
            <Field label="Summary" error={errors.excerpt} helper="One or two sentences for lists and the home page.">{(field) => <Textarea {...field} rows={2} value={form.excerpt} onChange={set('excerpt')} maxLength={400} />}</Field>
            <TextEditor value={form.bodySource} onChange={(bodySource) => setForm((current) => ({ ...current, bodySource }))} error={errors.bodySource} />
          </section>
          <section className="grid gap-5 rounded-2xl border border-ink-200 bg-white p-5 shadow-xs sm:grid-cols-2">
            <PhotoField label="Cover photo" value={form.coverImageUrl} error={errors.coverImageUrl} onChange={(coverImageUrl) => setForm({ ...form, coverImageUrl })} />
            <div className="space-y-5">
              {canPublish && post.state !== 'live' && <div><p className="mb-2 text-[13px] font-medium text-ink-700">When it goes online</p><SegmentedControl size="sm" label="When" value={when} onChange={setWhen} items={[{ value: 'now', label: 'When I publish' }, { value: 'later', label: 'Later' }]} />{when === 'later' && <Input type="datetime-local" aria-label="Goes online at" className="mt-3" value={form.later} onChange={set('later')} />}</div>}
              <Field label="Address" error={errors.slug} helper={post.state === 'live' ? 'People may have shared it, so it stays.' : 'Made from the title when empty.'}>{(field) => <Input {...field} className="font-mono text-[13px]" value={form.slug} onChange={set('slug')} disabled={post.state === 'live'} maxLength={110} />}</Field>
            </div>
          </section>
        </fieldset>
        <div className="xl:sticky xl:top-48 xl:self-start"><Preview form={form} /></div>
      </div>
      <ConfirmDialog open={removing} onOpenChange={setRemoving} title="Delete this post?" description={post.state === 'live' ? 'It is online now. Links people have shared will stop working.' : 'The post is removed for good.'} confirmLabel="Delete post" loading={remove.isPending} onConfirm={() => remove.mutate(post.id, { onSuccess: () => { toast.success('Post deleted'); navigate('/admin/website/posts', { replace: true }); }, onError: (error) => { setRemoving(false); toast.error(error.message); } })} />
    </div>
  );
}

function Preview({ form }) {
  const source = useDebouncedValue(form.bodySource, 400); const [html, setHtml] = useState('');
  // The server makes the HTML, so the preview is exactly what will be published.
  useEffect(() => { let current = true; previewText(source).then((result) => current && setHtml(result)).catch(() => {}); return () => { current = false; }; }, [source]);
  return (
    <PreviewFrame title="How it looks" height={600}>
      <article className="mx-auto max-w-3xl px-5 py-10">
        <p className="text-[13px] font-medium text-brand-600">{POST_TYPES[form.postType]}{form.postType === 'event' && form.eventStartsAt ? `, ${formatDate(fromLocalInput(form.eventStartsAt))}, ${formatTime(fromLocalInput(form.eventStartsAt))}` : ''}</p>
        <h1 className="mt-3 text-[34px] font-medium leading-tight">{form.title || 'Title'}</h1>
        {form.postType === 'event' && form.venueText && <p className="mt-2 text-ink-600">{form.venueText}</p>}
        {form.excerpt && <p className="mt-4 text-lg text-ink-600">{form.excerpt}</p>}
        {form.coverImageUrl && <img src={resolveMediaUrl(form.coverImageUrl)} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />}
        <div className="prose-cms mt-8" dangerouslySetInnerHTML={{ __html: html }} />
      </article>
    </PreviewFrame>
  );
}

/** Plain text with a few marks. The buttons write the marks around the selection. */
export function TextEditor({ value, onChange, error }) {
  const area = useRef(null); const [ask, prompt] = usePrompt(); const [picking, setPicking] = useState(false);
  const replace = (build) => {
    const { selectionStart: from, selectionEnd: to } = area.current; const { text, select } = build(value.slice(from, to), value.slice(0, from), value.slice(to));
    onChange(value.slice(0, from) + text + value.slice(to));
    requestAnimationFrame(() => { area.current?.focus(); area.current?.setSelectionRange(from + (select?.[0] ?? text.length), from + (select?.[1] ?? text.length)); });
  };
  const wrap = (mark, word) => () => replace((selected) => { const inner = selected || word; return { text: `${mark}${inner}${mark}`, select: [mark.length, mark.length + inner.length] }; });
  /** A block mark needs its own paragraph: add the empty lines around it when they are missing. */
  const block = (text, before, after) => `${!before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'}${text}${!after || after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n'}`;
  const lines = (mark, word) => () => replace((selected, before, after) => ({ text: block((selected || word).split('\n').filter(Boolean).map((line, index) => `${typeof mark === 'function' ? mark(index) : mark}${line}`).join('\n'), before, after) }));
  const link = async () => {
    const { selectionStart: from, selectionEnd: to } = area.current;
    const values = await ask({ title: 'Add a link', submitLabel: 'Add link', fields: [{ name: 'label', label: 'Text', required: true, defaultValue: value.slice(from, to) }, { name: 'url', label: 'Link', required: true, helper: 'https://… or a page of this website, such as /admissions' }] });
    if (values) onChange(`${value.slice(0, from)}[${values.label}](${values.url.trim()})${value.slice(to)}`);
  };
  const tools = [[Heading2, 'Heading', lines('## ', 'Heading')], [Bold, 'Bold', wrap('**', 'bold text')], [Italic, 'Italic', wrap('*', 'italic text')], [Link2, 'Link', link], [List, 'List', lines('- ', 'First line')], [ListOrdered, 'Numbered list', lines((index) => `${index + 1}. `, 'First line')], [Quote, 'Quote', lines('> ', 'Quote')], [ImagePlus, 'Photo', () => setPicking(true)]];
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <>
      <Field label="Text" error={error} helper={`${words} ${words === 1 ? 'word' : 'words'}. Leave an empty line between paragraphs.`}>
        {(field) => (
          <div className="overflow-hidden rounded-lg border border-ink-300 focus-within:border-brand-600 focus-within:shadow-focus">
            <div role="toolbar" aria-label="Text style" className="flex flex-wrap gap-0.5 border-b border-ink-200 bg-ink-50 p-1">{tools.map(([Icon, label, action]) => <Button key={label} type="button" size="icon-sm" variant="ghost" aria-label={label} title={label} onClick={action}><Icon /></Button>)}</div>
            <textarea ref={area} id={field.id} aria-describedby={field.describedBy} aria-invalid={field.invalid || undefined} value={value} onChange={(event) => onChange(event.target.value)} rows={14} maxLength={60000} className="block w-full resize-y bg-white px-4 py-3 text-[15px] leading-7 text-ink-900 focus:outline-none" />
          </div>
        )}
      </Field>
      {prompt}
      {picking && <PhotoLibraryDialog onClose={() => setPicking(false)} onPick={(file) => { setPicking(false); replace((_, before, after) => ({ text: block(`![${file.title.replace(/[[\]]/g, '')}](${file.url})`, before, after) })); }} />}
    </>
  );
}
