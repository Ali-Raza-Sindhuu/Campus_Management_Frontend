import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { ownPhotoUrl } from '@/features/students/api';
import { BrandMark, initials } from '@/portals/admin/components/Brand';
import { tiltStyle, useTilt } from '@/shared/hooks/useTilt';

const face = 'absolute inset-0 flex flex-col overflow-hidden rounded-2xl [backface-visibility:hidden]';

/** The student's own card on the home page (docs/14 S-01): it turns towards the pointer, and a press shows the back. */
export function StudentCard({ student, standing }) {
  const tilt = useTilt(12);
  const [back, setBack] = useState(false);
  const details = [['Semester', student.currentSemester || '—'], ['Batch', student.batchCode ?? 'Not placed yet'], ['Admitted', student.admissionTermCode ?? '—'], ['Standing', standing]].filter(([, value]) => value);
  return (
    <div className="mx-auto w-full max-w-[340px]" onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
      <div ref={tilt.ref} style={tiltStyle}>
        <button type="button" onClick={() => setBack((value) => !value)} aria-pressed={back} aria-label={back ? 'Student card, back. Press to see the front.' : 'Student card, front. Press to see the back.'}
          className="relative block aspect-[1.586] w-full rounded-2xl text-left shadow-overlay outline-none transition-transform duration-500 ease-out [transform-style:preserve-3d] focus-visible:shadow-focus" style={{ transform: back ? 'rotateY(180deg)' : 'none' }}>
          <span className={`${face} bg-white`} aria-hidden={back}>
            <span className="flex items-center gap-2.5 bg-side-900 px-4 py-2.5"><BrandMark onColour className="size-7" /><span className="text-[13px] font-semibold text-side-strong">Northbridge University</span></span>
            <span className="flex flex-1 items-center gap-4 px-4">
              {student.hasPhoto
                ? <img src={ownPhotoUrl(student.photoVersion)} alt="" className="h-[104px] w-[82px] shrink-0 rounded-lg object-cover" />
                : <span className="flex h-[104px] w-[82px] shrink-0 items-center justify-center rounded-lg bg-ink-100 font-display text-2xl font-semibold text-ink-500">{initials(student.fullName)}</span>}
              <span className="min-w-0">
                <span className="line-clamp-2 block font-display text-[17px] font-semibold leading-tight text-ink-900">{student.fullName}</span>
                <span className="mt-1.5 block text-[13px] font-medium tabular-nums text-ink-800">{student.registrationNo}</span>
                <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-ink-500">{student.programName}</span>
              </span>
            </span>
          </span>
          <span className={`${face} bg-side-active px-5 py-4 text-side-strong [transform:rotateY(180deg)]`} aria-hidden={!back}>
            <span className="grid flex-1 grid-cols-2 content-center gap-x-4 gap-y-3.5">
              {details.map(([label, value]) => <span key={label} className="min-w-0"><span className="block text-[12px] text-side-muted">{label}</span><span className="block truncate text-[14.5px] font-medium">{value}</span></span>)}
            </span>
          </span>
          <RotateCw className={`absolute right-3 top-3 size-4 [transform:translateZ(1px)] ${back ? 'hidden' : 'text-side-muted'}`} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
