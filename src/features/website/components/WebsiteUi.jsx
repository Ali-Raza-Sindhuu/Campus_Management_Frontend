import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MemoryRouter, UNSAFE_LocationContext as LocationContext } from 'react-router-dom';
import { toast } from 'sonner';
import { ImagePlus, Upload } from 'lucide-react';
import { resolveMediaUrl } from '@/shared/lib/media';
import { Badge, Button, Dialog, Field, Input, Pagination, SearchInput, SegmentedControl, Skeleton } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { hasPermission, useMe } from '@/features/identity/queries';
import { uploadPhoto, useMedia, useWebsiteMutation } from '../api';

export const POST_TYPES = { news: 'News', notice: 'Notice', event: 'Event' };
export const POST_STATE = { draft: ['Draft', 'neutral'], scheduled: ['Scheduled', 'info'], live: ['Online', 'success'] };
export const StateBadge = ({ state }) => <Badge intent={POST_STATE[state][1]} dot>{POST_STATE[state][0]}</Badge>;
export const Photo = ({ src, alt = '', className }) => (src ? <img src={resolveMediaUrl(src)} alt={alt} loading="lazy" className={cn('size-full object-cover', className)} /> : <span className={cn('flex size-full items-center justify-center bg-ink-100 text-ink-400', className)}><ImagePlus className="size-5" aria-hidden="true" /></span>);

/** Upload button: the photo goes to the library and is returned. */
export function UploadButton({ onUploaded, children = 'Upload photo', ...props }) {
  const input = useRef(null);
  const upload = useWebsiteMutation(uploadPhoto);
  const pick = (event) => {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { toast.error('The photo is larger than 4 MB. Choose a smaller one.'); return; }
    upload.mutate({ file, title: file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') }, { onSuccess: ({ data }) => { toast.success('Photo added'); onUploaded?.(data); }, onError: (error) => toast.error(error.errors?.[0]?.message ?? error.message) });
  };
  return <><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pick} /><Button type="button" loading={upload.isPending} onClick={() => input.current.click()} {...props}><Upload className="size-4" />{children}</Button></>;
}

export function PhotoLibraryDialog({ onPick, onClose }) {
  const { data: me } = useMe();
  const [params, setParams] = useState({ q: '', page: 1, pageSize: 24 });
  const media = useMedia(params);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Choose a photo" description="Real photos only. JPG, PNG or WEBP, up to 4 MB." className="max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><SearchInput value={params.q} onChange={(q) => setParams({ ...params, q, page: 1 })} placeholder="Search photos" />{hasPermission(me, 'content.media.create') && <UploadButton onUploaded={onPick} />}</div>
      <ul className="grid max-h-[52vh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
        {media.isLoading ? Array.from({ length: 8 }, (_, index) => <li key={index}><Skeleton className="aspect-[4/3]" /></li>) : media.data?.rows.map((file) => <li key={file.id}><button type="button" onClick={() => onPick(file)} className="group block w-full rounded-lg text-left focus-visible:shadow-focus focus-visible:outline-none"><span className="block aspect-[4/3] overflow-hidden rounded-lg ring-1 ring-ink-200 transition group-hover:ring-2 group-hover:ring-brand-600"><Photo src={file.url} /></span><span className="mt-1.5 block truncate text-[12.5px] text-ink-700">{file.title}</span></button></li>)}
      </ul>
      {media.data?.rows.length === 0 && <p className="py-8 text-center text-[14px] text-ink-600">No photo matches.</p>}
      <Pagination meta={media.data?.meta} onPageChange={(page) => setParams({ ...params, page })} />
    </Dialog>
  );
}

/** A photo value in a form: shows it, and opens the library to change it. */
export function PhotoField({ label = 'Photo', value, onChange, required, error, helper, ratio = 'aspect-[16/9]', className }) {
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} required={required} error={error} helper={helper} className={className}>
      {(field) => (
        <div>
          <button id={field.id} aria-describedby={field.describedBy} type="button" onClick={() => setOpen(true)} className={cn('group relative block w-full overflow-hidden rounded-xl border bg-ink-50 focus-visible:shadow-focus focus-visible:outline-none', ratio, error ? 'border-danger-700' : 'border-ink-200')}>
            {value ? <><Photo src={value} /><span className="absolute inset-x-0 bottom-0 bg-ink-900/70 py-1.5 text-center text-[12.5px] font-medium text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">Change photo</span></> : <span className="flex size-full flex-col items-center justify-center gap-1.5 text-[13px] text-ink-600"><ImagePlus className="size-5" aria-hidden="true" />Choose a photo</span>}
          </button>
          {value && !required && <Button type="button" size="sm" variant="ghost" className="-ml-3 mt-1" onClick={() => onChange('')}>Remove photo</Button>}
          {open && <PhotoLibraryDialog onClose={() => setOpen(false)} onPick={(file) => { onChange(file.url); setOpen(false); }} />}
        </div>
      )}
    </Field>
  );
}

/**
 * Shows website content at a real screen width: the content renders into an iframe with the page's own styles, so phone layout
 * rules apply. The desktop width is scaled down to fit the column.
 */
export function PreviewFrame({ children, height = 640, title = 'Preview' }) {
  const [device, setDevice] = useState('desktop');
  const [body, setBody] = useState(null);
  const [width, setWidth] = useState(600);
  const frame = useRef(null); const box = useRef(null);
  useEffect(() => { const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width)); observer.observe(box.current); return () => observer.disconnect(); }, []);
  const load = () => {
    const doc = frame.current?.contentDocument; if (!doc) return;
    doc.head.innerHTML = [...document.head.querySelectorAll('style, link[rel="stylesheet"]')].map((node) => node.outerHTML).join('');
    doc.documentElement.className = 'light'; doc.documentElement.lang = 'en'; doc.body.className = 'bg-white';
    // A link in the preview must not leave the editor.
    doc.addEventListener('click', (event) => { if (event.target.closest?.('a')) event.preventDefault(); }, true);
    setBody(doc.body);
  };
  const screen = device === 'desktop' ? 1200 : 390; const scale = Math.min(1, width / screen);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-[14px] font-semibold text-ink-900">{title}</h2><SegmentedControl size="sm" label="Screen" value={device} onChange={setDevice} items={[{ value: 'desktop', label: 'Computer' }, { value: 'phone', label: 'Phone' }]} /></div>
      <div ref={box} className="flex justify-center overflow-hidden rounded-xl border border-ink-200 bg-white" style={{ height }}>
        <iframe ref={frame} title={title} srcDoc="<!doctype html><html><head></head><body></body></html>" onLoad={load} style={{ width: screen, height: height / scale, transform: `scale(${scale})`, transformOrigin: 'top center', flexShrink: 0, border: 0 }} />
      </div>
      {body && createPortal(<LocationContext.Provider value={null}><MemoryRouter>{children}</MemoryRouter></LocationContext.Provider>, body)}
    </div>
  );
}

export function PhotoMeta({ form, setForm, errors = {} }) {
  return <><Field label="Title" required error={errors.title} helper="Helps to find the photo.">{(field) => <Input {...field} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={160} />}</Field><Field label="Credit" error={errors.credit} helper="Photographer and licence, if the photo is not ours.">{(field) => <Input {...field} value={form.credit} onChange={(event) => setForm({ ...form, credit: event.target.value })} maxLength={200} />}</Field></>;
}
