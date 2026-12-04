import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/errors';
import { getApiErrorMessage } from '@/services/apiErrors';
import {
  catalogPageAction,
  deleteCatalogPageBanner,
  getMissingCatalogTargets,
  getCatalogPagePreview,
  getProgramOfferingEvents,
  listCatalogPages,
  listProgramOfferings,
  saveCatalogPage,
  saveProgramOffering,
  transitionProgramOffering,
  uploadCatalogPageBanner,
} from '../api/catalogApi';
import type { CatalogPageRecord, ProgramOffering } from '../types/catalog';

type OfferingAction = Extract<ProgramOffering['status'], 'ACADEMIC_REVIEW' | 'MARKETING_REVIEW' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED'>;

function RequestError({ error }: { error: unknown }) {
  const details = error instanceof ApiError ? error.errors : [];
  return <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
    <p>{getApiErrorMessage(error, 'The operation failed.')}</p>
    {details.length > 0 ? <ul className="mt-2 list-disc space-y-1 pl-5">{details.map((item, index) => {
      const detail = item as { field?: string; message?: string };
      return <li key={`${detail.field ?? 'error'}-${index}`}>{detail.field ? `${detail.field}: ` : ''}{detail.message ?? 'Publishing condition failed.'}</li>;
    })}</ul> : null}
  </div>;
}

function OfferingWorkspace({ queueOnly }: { queueOnly: boolean }) {
  const queryClient = useQueryClient();
  const offerings = useQuery({
    queryKey: ['academic-program-offerings'],
    queryFn: () => listProgramOfferings(),
  });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [events, setEvents] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState<unknown>(null);
  const [draft, setDraft] = useState({
    programId: '',
    intakeSemesterId: '',
    seats: '30',
    applicationOpenDate: '',
    applicationCloseDate: '',
    feeAmount: '',
    mode: 'ON_CAMPUS',
    eligibilityText: '',
  });
  const create = useMutation({
    mutationFn: () => saveProgramOffering({
      programId: Number(draft.programId),
      intakeSemesterId: Number(draft.intakeSemesterId),
      seats: Number(draft.seats),
      applicationOpenDate: draft.applicationOpenDate,
      applicationCloseDate: draft.applicationCloseDate,
      feeAmount: draft.feeAmount ? Number(draft.feeAmount) : null,
      mode: draft.mode,
      eligibilityText: draft.eligibilityText || null,
    }),
    onSuccess: async () => {
      setError(null);
      setDraft({ programId: '', intakeSemesterId: '', seats: '30', applicationOpenDate: '', applicationCloseDate: '', feeAmount: '', mode: 'ON_CAMPUS', eligibilityText: '' });
      await queryClient.invalidateQueries({ queryKey: ['academic-program-offerings'] });
    },
    onError: setError,
  });
  const transition = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OfferingAction }) => transitionProgramOffering(id, status),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['academic-program-offerings'] });
    },
    onError: setError,
  });

  const rows = (offerings.data ?? []).filter((item) => !queueOnly || ['ACADEMIC_REVIEW', 'MARKETING_REVIEW'].includes(item.status));
  const nextStatus: Partial<Record<ProgramOffering['status'], OfferingAction>> = {
    DRAFT: 'ACADEMIC_REVIEW',
    ACADEMIC_REVIEW: 'MARKETING_REVIEW',
    MARKETING_REVIEW: 'PUBLISHED',
    PUBLISHED: 'CLOSED',
  };

  async function showEvents(id: number) {
    setSelectedId(id);
    setError(null);
    try {
      setEvents(await getProgramOfferingEvents(id));
    } catch (cause) {
      setError(cause);
    }
  }

  return <div className="space-y-6">
    <header>
      <h1 className="text-2xl font-semibold">{queueOnly ? 'Publishing queue' : 'Program offerings'}</h1>
      <p className="mt-1 text-sm text-slate-600">{queueOnly ? 'Review submitted program offerings and inspect their publishing history.' : 'Manage program intake offers and their review-to-publish lifecycle.'}</p>
    </header>
    {!queueOnly ? <form className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-4" onSubmit={(event: FormEvent) => { event.preventDefault(); create.mutate(); }}>
      <h2 className="font-semibold md:col-span-4">Create program offering</h2>
      <label className="text-sm">Program ID<input required min="1" type="number" value={draft.programId} onChange={(event) => setDraft({ ...draft, programId: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <label className="text-sm">Intake term ID<input required min="1" type="number" value={draft.intakeSemesterId} onChange={(event) => setDraft({ ...draft, intakeSemesterId: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <label className="text-sm">Seats<input required min="0" type="number" value={draft.seats} onChange={(event) => setDraft({ ...draft, seats: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <label className="text-sm">Mode<select value={draft.mode} onChange={(event) => setDraft({ ...draft, mode: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3"><option>ON_CAMPUS</option><option>HYBRID</option><option>ONLINE</option></select></label>
      <label className="text-sm">Application opens<input required type="date" value={draft.applicationOpenDate} onChange={(event) => setDraft({ ...draft, applicationOpenDate: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <label className="text-sm">Application closes<input required type="date" value={draft.applicationCloseDate} onChange={(event) => setDraft({ ...draft, applicationCloseDate: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <label className="text-sm">Fee amount<input min="0" type="number" value={draft.feeAmount} onChange={(event) => setDraft({ ...draft, feeAmount: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <label className="text-sm">Eligibility text<input value={draft.eligibilityText} onChange={(event) => setDraft({ ...draft, eligibilityText: event.target.value })} className="mt-1 block h-10 w-full rounded-md border px-3" /></label>
      <button disabled={create.isPending} className="min-h-10 rounded-md bg-primary px-4 font-medium text-white disabled:opacity-50 md:col-span-4">{create.isPending ? 'Saving…' : 'Create draft offering'}</button>
    </form> : null}
    {error ? <RequestError error={error} /> : null}
    {offerings.isError ? <RequestError error={offerings.error} /> : null}
    {offerings.isPending ? <p role="status">Loading program offerings…</p> : rows.length === 0 ? <p role="status" className="rounded-xl border bg-white p-6 text-sm text-slate-600">No matching program offerings.</p> : <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b bg-slate-50"><th className="p-3">Offering</th><th className="p-3">Program / intake IDs</th><th className="p-3">Dates</th><th className="p-3">Seats</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id} className="border-b last:border-0">
          <td className="p-3">#{row.id}</td><td className="p-3">{row.program_id} / {row.intake_semester_id}</td>
          <td className="p-3">{row.application_open_date} – {row.application_close_date}</td><td className="p-3">{row.seats}</td><td className="p-3">{row.status}</td>
          <td className="flex flex-wrap gap-2 p-3">
            {nextStatus[row.status] ? <button type="button" onClick={() => transition.mutate({ id: row.id, status: nextStatus[row.status]! })} className="min-h-9 rounded border px-3">{nextStatus[row.status] === 'PUBLISHED' ? 'Publish' : `Move to ${nextStatus[row.status]?.replace('_', ' ')}`}</button> : null}
            {row.status !== 'ARCHIVED' && row.status !== 'CLOSED' ? <button type="button" onClick={() => transition.mutate({ id: row.id, status: 'ARCHIVED' })} className="min-h-9 rounded border px-3">Archive</button> : null}
            <button type="button" onClick={() => void showEvents(row.id)} className="min-h-9 rounded border px-3">History</button>
          </td>
        </tr>)}</tbody>
      </table>
    </div>}
    {selectedId ? <section aria-label="Publishing history" className="rounded-xl border bg-white p-4">
      <h2 className="font-semibold">Offering #{selectedId} history</h2>
      {events.length ? <ol className="mt-3 space-y-2">{events.map((event, index) => <li key={`${String(event.created_at)}-${index}`} className="border-l-2 border-primary/30 pl-3 text-sm"><span className="font-medium">{String(event.from_status ?? 'Created')} → {String(event.to_status)}</span><span className="ml-2 text-slate-500">{String(event.created_at ?? '')}</span></li>)}</ol> : <p className="mt-2 text-sm text-slate-500">No publishing events have been recorded.</p>}
    </section> : null}
  </div>;
}

type PageForm = {
  targetType: 'PROGRAM' | 'COURSE';
  targetId: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  highlights: string;
  careerOutcomes: string;
  faqs: string;
  seoTitle: string;
  seoDescription: string;
};

const emptyPageForm: PageForm = {
  targetType: 'PROGRAM', targetId: '', slug: '', title: '', summary: '', description: '',
  highlights: '[]', careerOutcomes: '[]', faqs: '[]', seoTitle: '', seoDescription: '',
};

function formFromPage(page: CatalogPageRecord): PageForm {
  return {
    targetType: page.targetType,
    targetId: String(page.targetId),
    slug: page.slug,
    title: page.title ?? '',
    summary: page.summary ?? '',
    description: page.description ?? '',
    highlights: JSON.stringify(page.highlights ?? [], null, 2),
    careerOutcomes: JSON.stringify(page.careerOutcomes ?? [], null, 2),
    faqs: JSON.stringify(page.faqs ?? [], null, 2),
    seoTitle: page.seoTitle ?? '',
    seoDescription: page.seoDescription ?? '',
  };
}

function parseHighlights(value: string): NonNullable<CatalogPageRecord['highlights']> {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error('Highlights must be an array of objects with title and text.');
  return parsed.map((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error('Highlights must be an array of objects with title and text.');
    }
    const record = item as Record<string, unknown>;
    if (typeof record.title !== 'string' || typeof record.text !== 'string') {
      throw new Error('Highlights must be an array of objects with title and text.');
    }
    return { title: record.title, text: record.text };
  });
}

function parseCareerOutcomes(value: string): NonNullable<CatalogPageRecord['careerOutcomes']> {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed) || !parsed.every((item: unknown) => typeof item === 'string')) {
    throw new Error('Career outcomes must be an array of strings.');
  }
  return parsed.map((item: unknown) => String(item));
}

function parseFaqs(value: string): NonNullable<CatalogPageRecord['faqs']> {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error('FAQs must be an array of question, answer, and position objects.');
  return parsed.map((item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error('FAQs must be an array of question, answer, and position objects.');
    }
    const record = item as Record<string, unknown>;
    if (typeof record.question !== 'string' || typeof record.answer !== 'string' || !Number.isInteger(record.position)) {
      throw new Error('FAQs must be an array of question, answer, and position objects.');
    }
    return { question: record.question, answer: record.answer, position: Number(record.position) };
  });
}

function CatalogPageEditor() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [targetType, setTargetType] = useState('');
  const [selected, setSelected] = useState<CatalogPageRecord | null>(null);
  const [form, setForm] = useState<PageForm>(emptyPageForm);
  const [error, setError] = useState<unknown>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [fileError, setFileError] = useState('');
  const list = useQuery({
    queryKey: ['academic-catalog-pages', page, status, targetType],
    queryFn: () => listCatalogPages({
      page,
      pageSize: 20,
      ...(status ? { status } : {}),
      ...(targetType ? { targetType: targetType as 'PROGRAM' | 'COURSE' } : {}),
    }),
  });
  const missingTargets = useQuery({
    queryKey: ['academic-catalog-missing-targets'],
    queryFn: getMissingCatalogTargets,
  });
  const preview = useQuery({
    queryKey: ['academic-catalog-page-preview', selected?.id],
    queryFn: () => getCatalogPagePreview(selected!.id),
    enabled: previewOpen && Boolean(selected?.id),
  });
  const save = useMutation({
    mutationFn: () => {
      return saveCatalogPage({
        ...(selected ? {} : { targetType: form.targetType, targetId: Number(form.targetId) }),
        slug: form.slug,
        title: form.title,
        summary: form.summary,
        description: form.description,
        highlights: parseHighlights(form.highlights),
        careerOutcomes: parseCareerOutcomes(form.careerOutcomes),
        faqs: parseFaqs(form.faqs),
        seoTitle: form.seoTitle,
        seoDescription: form.seoDescription,
      }, selected?.id);
    },
    onSuccess: async (result) => {
      setSelected(result);
      setForm(formFromPage(result));
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['academic-catalog-pages'] });
      await queryClient.invalidateQueries({ queryKey: ['academic-catalog-missing-targets'] });
    },
    onError: setError,
  });
  const action = useMutation({
    mutationFn: (kind: 'publish' | 'unpublish' | 'archive') => catalogPageAction(selected!.id, kind),
    onSuccess: async (result) => {
      setSelected(result);
      setForm(formFromPage(result));
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['academic-catalog-pages'] });
    },
    onError: setError,
  });
  const upload = useMutation({
    mutationFn: (file: File) => uploadCatalogPageBanner(selected!.id, file),
    onSuccess: async (result) => {
      setSelected(result);
      setForm(formFromPage(result));
      setFileError('');
      await queryClient.invalidateQueries({ queryKey: ['academic-catalog-pages'] });
    },
    onError: setError,
  });
  const removeBanner = useMutation({
    mutationFn: () => deleteCatalogPageBanner(selected!.id),
    onSuccess: async () => {
      if (selected) setSelected({ ...selected, bannerFile: null });
      await queryClient.invalidateQueries({ queryKey: ['academic-catalog-pages'] });
    },
    onError: setError,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      parseHighlights(form.highlights);
      parseCareerOutcomes(form.careerOutcomes);
      parseFaqs(form.faqs);
      setError(null);
      save.mutate();
    } catch (cause) {
      setError(cause);
    }
  }

  function selectPage(item: CatalogPageRecord) {
    setSelected(item);
    setForm(formFromPage(item));
    setError(null);
    setPreviewOpen(false);
  }

  function handleBanner(file: File | undefined) {
    if (!file || !selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFileError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('Banner images must be 5 MB or smaller.');
      return;
    }
    setFileError('');
    upload.mutate(file);
  }

  return <div className="space-y-6">
    <header>
      <h1 className="text-2xl font-semibold">Program and course pages</h1>
      <p className="mt-1 text-sm text-slate-600">Edit public content, metadata, banners, previews, and page publishing status.</p>
    </header>
    <section className="flex flex-wrap gap-3 rounded-xl border bg-white p-4">
      <label className="text-sm">Status<select aria-label="Catalog page status filter" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="ml-2 h-10 rounded border px-3"><option value="">All statuses</option><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select></label>
      <label className="text-sm">Target type<select aria-label="Catalog page target filter" value={targetType} onChange={(event) => { setTargetType(event.target.value); setPage(1); }} className="ml-2 h-10 rounded border px-3"><option value="">All types</option><option value="PROGRAM">Program</option><option value="COURSE">Short course</option></select></label>
      <button type="button" onClick={() => { setSelected(null); setForm(emptyPageForm); setError(null); }} className="ml-auto min-h-10 rounded border px-4">New catalog page</button>
    </section>
    {error ? <RequestError error={error} /> : null}
    {list.isError ? <RequestError error={list.error} /> : null}
    {list.isPending ? <p role="status">Loading catalog pages…</p> : <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <section className="overflow-hidden rounded-xl border bg-white">
        <h2 className="border-b p-4 font-semibold">Catalog pages</h2>
        {list.data?.rows.length ? <ul className="divide-y">{list.data.rows.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 p-4">
          <div><p className="font-medium">{item.title || item.target?.name || item.slug}</p><p className="mt-1 text-xs text-slate-500">{item.targetType} · {item.status} · /{item.slug}</p></div>
          <button type="button" onClick={() => selectPage(item)} className="min-h-9 rounded border px-3">Edit</button>
        </li>)}</ul> : <p className="p-4 text-sm text-slate-500">No catalog pages match these filters.</p>}
        {list.data && list.data.totalPages > 1 ? <div className="flex justify-between border-t p-3"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="min-h-9 rounded border px-3 disabled:opacity-40">Previous</button><span className="self-center text-sm">Page {page} of {list.data.totalPages}</span><button type="button" disabled={page >= list.data.totalPages} onClick={() => setPage(page + 1)} className="min-h-9 rounded border px-3 disabled:opacity-40">Next</button></div> : null}
      </section>
      <section className="rounded-xl border bg-white p-4">
        <h2 className="font-semibold">{selected ? `Edit ${selected.targetType.toLowerCase()} page #${selected.id}` : 'Create catalog page'}</h2>
        <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
          {!selected ? <>
            <label className="text-sm">Target type<select value={form.targetType} onChange={(event) => setForm({ ...form, targetType: event.target.value as PageForm['targetType'], targetId: '' })} className="mt-1 h-10 w-full rounded border px-3"><option value="PROGRAM">Program</option><option value="COURSE">Short course</option></select></label>
            <label className="text-sm">Target<select required aria-label="Catalog page target" value={form.targetId} onChange={(event) => setForm({ ...form, targetId: event.target.value })} className="mt-1 h-10 w-full rounded border px-3">
              <option value="">{missingTargets.isPending ? 'Loading targets…' : 'Select a target'}</option>
              {(form.targetType === 'PROGRAM' ? missingTargets.data?.programs ?? [] : missingTargets.data?.shortCourses ?? []).map((target) => <option key={target.id} value={target.id}>{target.code} · {target.name}</option>)}
            </select></label>
            {missingTargets.isError ? <div className="sm:col-span-2"><RequestError error={missingTargets.error} /></div> : null}
          </> : null}
          <label className="text-sm">URL slug<input required value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} className="mt-1 h-10 w-full rounded border px-3" /></label>
          <label className="text-sm">Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-1 h-10 w-full rounded border px-3" /></label>
          <label className="text-sm sm:col-span-2">Summary<textarea value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} rows={2} className="mt-1 w-full rounded border px-3 py-2" /></label>
          <label className="text-sm sm:col-span-2">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={5} className="mt-1 w-full rounded border px-3 py-2" /></label>
          <label className="text-sm">Highlights (JSON)<textarea value={form.highlights} onChange={(event) => setForm({ ...form, highlights: event.target.value })} rows={4} className="mt-1 w-full rounded border px-3 py-2 font-mono text-xs" /></label>
          <label className="text-sm">Career outcomes (JSON)<textarea value={form.careerOutcomes} onChange={(event) => setForm({ ...form, careerOutcomes: event.target.value })} rows={4} className="mt-1 w-full rounded border px-3 py-2 font-mono text-xs" /></label>
          <label className="text-sm sm:col-span-2">FAQs (JSON)<textarea value={form.faqs} onChange={(event) => setForm({ ...form, faqs: event.target.value })} rows={4} className="mt-1 w-full rounded border px-3 py-2 font-mono text-xs" /></label>
          <label className="text-sm">SEO title<input value={form.seoTitle} onChange={(event) => setForm({ ...form, seoTitle: event.target.value })} className="mt-1 h-10 w-full rounded border px-3" /></label>
          <label className="text-sm">SEO description<textarea value={form.seoDescription} onChange={(event) => setForm({ ...form, seoDescription: event.target.value })} rows={2} className="mt-1 w-full rounded border px-3 py-2" /></label>
          <button disabled={save.isPending} className="min-h-10 rounded bg-primary px-4 font-medium text-white disabled:opacity-50 sm:col-span-2">{save.isPending ? 'Saving…' : 'Save catalog page'}</button>
        </form>
        {selected ? <div className="mt-4 space-y-3 border-t pt-4">
          <div className="flex flex-wrap gap-2">
            {selected.status === 'DRAFT' ? <button type="button" onClick={() => action.mutate('publish')} className="min-h-9 rounded border px-3">Publish</button> : null}
            {selected.status === 'PUBLISHED' ? <button type="button" onClick={() => action.mutate('unpublish')} className="min-h-9 rounded border px-3">Unpublish</button> : null}
            {selected.status !== 'ARCHIVED' ? <button type="button" onClick={() => action.mutate('archive')} className="min-h-9 rounded border px-3">Archive</button> : null}
            <button type="button" onClick={() => setPreviewOpen((value) => !value)} className="min-h-9 rounded border px-3">{previewOpen ? 'Hide preview' : 'Preview'}</button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm">Banner image<input type="file" accept="image/jpeg,image/png,image/webp" disabled={upload.isPending} onChange={(event) => handleBanner(event.target.files?.[0])} className="ml-2 max-w-full" /></label>
            {selected.bannerFile ? <><span className="text-xs text-slate-500">{selected.bannerFile.originalName} · {(selected.bannerFile.sizeBytes / 1024 / 1024).toFixed(2)} MB</span><button type="button" onClick={() => removeBanner.mutate()} className="min-h-9 rounded border px-3">Delete banner</button></> : null}
          </div>
          {fileError ? <p role="alert" className="text-sm text-rose-700">{fileError}</p> : null}
          {previewOpen ? <div className="rounded-lg border bg-slate-50 p-4">
            {preview.isPending ? <p role="status">Loading preview…</p> : preview.isError ? <RequestError error={preview.error} /> : <><p className="text-xs font-semibold uppercase text-primary">Preview</p><h3 className="mt-2 text-xl font-semibold">{String(preview.data?.title ?? form.title ?? selected.target?.name ?? '')}</h3><p className="mt-2 text-sm text-slate-600">{String(preview.data?.summary ?? form.summary)}</p><pre className="mt-3 max-h-48 overflow-auto rounded bg-white p-3 text-xs">{JSON.stringify(preview.data, null, 2)}</pre></>}
          </div> : null}
        </div> : null}
      </section>
    </div>}
  </div>;
}

export function CatalogPublishingWorkspacePage({ resource }: { resource: 'program-offerings' | 'catalog-pages' | 'publishing-queue' }) {
  if (resource === 'catalog-pages') return <CatalogPageEditor />;
  return <OfferingWorkspace queueOnly={resource === 'publishing-queue'} />;
}
