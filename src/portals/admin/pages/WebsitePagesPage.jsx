import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ExternalLink, FileText, Plus } from 'lucide-react';
import { createPage, errorsOf, usePages, useWebsiteMutation } from '@/features/website/api';
import { Photo } from '@/features/website/components/WebsiteUi';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Badge, Button, Dialog, EmptyState, Field, Input, PageHeader, QueryState } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '@/shared/lib/format';

const count = (n) => `${n} ${n === 1 ? 'block' : 'blocks'}`;
/** A-901 Pages — docs/13 §13.0. */
export default function WebsitePagesPage() {
  useDocumentTitle('Website pages');
  const query = usePages(); const { data: me } = useMe();
  const [adding, setAdding] = useState(false);
  return (
    <div>
      <PageHeader title="Pages" description="The text pages of the public website. Changes stay in a draft until you publish them." actions={hasPermission(me, 'content.pages.create') && <Button onClick={() => setAdding(true)}><Plus className="size-4" />New page</Button>} />
      <QueryState query={query}>
        {(pages) => (pages.length ? (
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs">
            {pages.map((page) => (
              <li key={page.id} className="relative flex items-center gap-4 p-4 transition hover:bg-ink-50 focus-within:bg-ink-50">
                <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg max-sm:hidden"><Photo src={page.heroImageUrl} /></div>
                <div className="min-w-0 flex-1"><Link to={`/admin/website/pages/${page.id}`} className="font-semibold text-ink-900 outline-none after:absolute after:inset-0">{page.title}</Link><p className="mt-0.5 truncate text-[13px] text-ink-500"><span className="font-mono text-[12.5px]">{page.path}</span>, {count(page.blocks)}</p></div>
                <div className="shrink-0 text-right text-[13px]"><div className="flex justify-end gap-1.5">{page.hasDraft && page.status === 'published' && <Badge intent="warning">Unpublished changes</Badge>}<Badge intent={page.status === 'published' ? 'success' : 'neutral'} dot>{page.status === 'published' ? 'Online' : 'Not online'}</Badge></div><p className="mt-1.5 text-ink-500 max-sm:hidden">{page.hasDraft && page.draftAt ? `Edited ${formatDateTime(page.draftAt)}${page.draftByName ? ` by ${page.draftByName}` : ''}` : `Published ${formatDate(page.publishedAt ?? page.updatedAt)}`}</p></div>
                {page.status === 'published' && <a href={page.path} target="_blank" rel="noreferrer" aria-label={`See ${page.title} on the website`} className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900"><ExternalLink className="size-4" /></a>}
              </li>
            ))}
          </ul>
        ) : <EmptyState icon={FileText} title="No pages" description="Add the first page of the website." />)}
      </QueryState>
      {adding && <NewPage onClose={() => setAdding(false)} />}
    </div>
  );
}
function NewPage({ onClose }) {
  const navigate = useNavigate(); const create = useWebsiteMutation(createPage);
  const [form, setForm] = useState({ title: '', slug: '' }); const errors = errorsOf(create.error);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="New page" description="It is not online until you publish it." className="max-w-md">
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); create.mutate(form, { onSuccess: ({ data }) => navigate(`/admin/website/pages/${data.id}`), onError: (error) => { if (!error.errors?.length) toast.error(error.message); } }); }}>
        <Field label="Title" required error={errors.title}>{(field) => <Input {...field} autoFocus value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={190} required />}</Field>
        <Field label="Address" error={errors.slug} helper="Made from the title when empty. It cannot be changed later.">{(field) => <Input {...field} className="font-mono" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="student-societies" maxLength={110} />}</Field>
        <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={create.isPending}>Add page</Button></div>
      </form>
    </Dialog>
  );
}
