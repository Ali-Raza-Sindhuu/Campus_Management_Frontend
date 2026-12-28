import { useEffect, useMemo, useRef } from 'react';
import { Camera, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/shared/ui';
import { ticketPhotoUrl } from '../admin';

export const PHOTO_LIMIT = 4;
const MAX_BYTES = 4 * 1024 * 1024;

/** A button that takes one or more photos from the device (on a phone also from the camera). */
export function PhotoButton({ room, loading, onPick, children = 'Add photo' }) {
  const input = useRef(null);
  if (room < 1) return null;
  const take = (event) => {
    const files = [...(event.target.files ?? [])]; event.target.value = '';
    const fitting = files.filter((file) => file.size <= MAX_BYTES);
    if (fitting.length < files.length) toast.error('A photo can be 4 MB at most.');
    if (fitting.length) onPick(fitting.slice(0, room));
  };
  return (
    <>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Photos" onChange={take} />
      <Button type="button" size="sm" variant="secondary" loading={loading} onClick={() => input.current?.click()}><Camera className="size-4" />{children}</Button>
    </>
  );
}

const frame = 'relative block aspect-square overflow-hidden rounded-lg border border-ink-200 bg-ink-100';

/** Chosen photos that are not sent yet. */
export function PhotoDraft({ files, onChange }) {
  const urls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls]);
  return (
    <div className="space-y-3">
      {urls.length > 0 && <ul className="grid max-w-md grid-cols-4 gap-3">{urls.map((url, index) => (
        <li key={url} className={frame}><img src={url} alt={`Photo ${index + 1}`} className="size-full object-cover" />
          <button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => onChange(files.filter((_, at) => at !== index))} className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-md bg-side-900 text-night-0 focus-visible:shadow-focus focus-visible:outline-none"><X className="size-4" aria-hidden="true" /></button></li>
      ))}</ul>}
      <PhotoButton room={PHOTO_LIMIT - files.length} onPick={(more) => onChange([...files, ...more])} />
    </div>
  );
}

/** Photos of a request; a click opens the full picture. */
export function PhotoRow({ ticketId, photos, label }) {
  if (!photos.length) return null;
  return <ul className="grid grid-cols-4 gap-3" aria-label={label}>{photos.map((photo, index) => <li key={photo.id}><a href={ticketPhotoUrl(ticketId, photo.id)} target="_blank" rel="noreferrer" className={`${frame} transition hover:border-brand-600 focus-visible:shadow-focus focus-visible:outline-none`}><img src={ticketPhotoUrl(ticketId, photo.id)} alt={`${label} ${index + 1}`} loading="lazy" className="size-full object-cover" /></a></li>)}</ul>;
}
