import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Camera, Trash2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { removePhoto, studentPhotoUrl, uploadPhoto } from '../api';
import { useStudentMutation } from '../queries';

const initials = (name = '') => name.split(' ').map((part) => part[0]).filter(Boolean).slice(0, 2).join('');

/** Round avatar from the private photo, falling back to initials (docs/13 ST19). */
export function StudentAvatar({ student, src, className }) {
  const [failed, setFailed] = useState(false);
  const url = src ?? (student.hasPhoto ? studentPhotoUrl(student.id, student.photoVersion) : null);
  return (
    <span className={cn('flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 font-display text-lg font-semibold text-brand-700', className)}>
      {url && !failed ? <img src={url} alt={`Photo of ${student.fullName}`} className="size-full object-cover" onError={() => setFailed(true)} /> : <span aria-hidden="true">{initials(student.fullName)}</span>}
    </span>
  );
}

/** Avatar with upload / replace / remove for staff who can edit the record. JPG, PNG or WEBP up to 4 MB. */
export function EditableStudentPhoto({ student, canEdit }) {
  const input = useRef(null);
  const upload = useStudentMutation(uploadPhoto);
  const remove = useStudentMutation(removePhoto);
  const choose = (file) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { toast.error('The photo must be 4 MB or smaller.'); return; }
    upload.mutate({ id: student.id, file }, { onSuccess: () => toast.success('Photo saved'), onError: (error) => toast.error(error.message) });
  };
  if (!canEdit) return <StudentAvatar student={student} className="size-20" />;
  return (
    <div className="group relative">
      <StudentAvatar student={student} className="size-20" />
      <button type="button" onClick={() => input.current?.click()} disabled={upload.isPending} aria-label={student.hasPhoto ? 'Replace photo' : 'Upload photo'}
        className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full bg-brand-600 text-night-0 shadow-xs ring-2 ring-white hover:bg-brand-700 disabled:opacity-60">
        <Camera className="size-4" aria-hidden="true" />
      </button>
      {student.hasPhoto && (
        <button type="button" onClick={() => remove.mutate({ id: student.id }, { onSuccess: () => toast.success('Photo removed'), onError: (error) => toast.error(error.message) })} aria-label="Remove photo"
          className="absolute -left-1 -top-1 hidden size-7 items-center justify-center rounded-full bg-white text-danger-700 shadow-xs ring-1 ring-ink-200 group-hover:flex group-focus-within:flex">
          <Trash2 className="size-3.5" aria-hidden="true" />
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }} />
    </div>
  );
}
