import { formatDate } from '@/shared/lib/format';
import { GradeBadge, MARKS, paperDay, paperTime } from './ExamUi';

/** Printable exam documents — transcript (EX13) and roll-number slip (EX3). Rendered inside `.print-doc` sheets. */

const gp = (value) => (value === null || value === undefined ? '—' : Number(value).toFixed(2));

/** Transcript of record: every term and attempt with SGPA/CGPA and the W, SA, R marks. */
export function TranscriptDoc({ data, number, type = 'unofficial', issuedOn, issuedBy, institution }) {
  const texts = institution?.documents;
  if (!data) return null;
  const { student, terms = [], totals = {} } = data;
  const label = { provisional: 'Provisional transcript', final: 'Transcript of academic record', unofficial: 'Unofficial transcript (not for official use)' }[type] ?? 'Transcript';
  return (
    <article className="text-[12px] leading-snug text-ink-900">
      <header className="flex items-start justify-between gap-4 border-b-2 border-ink-900 pb-3">
        <div>
          <p className="font-display text-xl font-semibold">{institution?.name ?? 'Northbridge University'}</p>
          <p className="text-[12.5px] font-semibold uppercase">{label}</p>
        </div>
        <div className="text-right text-[11.5px]">
          {number && <p>No. <span className="font-mono font-semibold">{number}</span></p>}
          <p>Issued {formatDate(issuedOn ?? data.generatedAt)}</p>
          {issuedBy && <p>By {issuedBy}</p>}
        </div>
      </header>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
        {[['Name', student.fullName], ['Registration no', student.registrationNo], ['Father’s name', student.fatherName ?? '—'], ['Programme', student.programName], ['Batch', student.batchCode ?? '—'],
          ['Admitted', student.admissionTerm ?? '—'], ...(student.degreeNo ? [['Degree no', student.degreeNo], ['Conferred', formatDate(student.conferredOn)]] : [])]
          .map(([key, value]) => <div key={key}><dt className="text-[11px] text-ink-500">{key}</dt><dd className="font-medium">{value}</dd></div>)}
      </dl>
      <div className="mt-4 grid gap-4 md:grid-cols-2 print:grid-cols-2">
        {terms.map((term) => (
          <section key={term.termId} className="break-inside-avoid rounded border border-ink-300">
            <h3 className="flex justify-between bg-ink-100 px-2 py-1 text-[12px] font-semibold"><span>{term.termName ?? term.termCode}</span><span className="font-mono">{term.termCode}</span></h3>
            <table className="w-full">
              <thead><tr className="text-left text-[10.5px] text-ink-500"><th className="px-2 py-1">Code</th><th className="px-0 py-1">Course</th><th className="px-0 py-1 text-right">Cr</th><th className="px-2 py-1 text-right">Grade</th></tr></thead>
              <tbody>
                {term.courses.map((course) => (
                  <tr key={`${course.courseCode}-${course.grade}`} className="border-t border-ink-100">
                    <td className="whitespace-nowrap px-2 py-0.5 font-mono">{course.courseCode}</td>
                    <td className="px-0 py-0.5">{course.courseTitle}</td>
                    <td className="px-0 py-0.5 text-right tabular-nums">{course.credits}</td>
                    <td className="px-2 py-0.5 text-right">{course.grade}{course.mark ? <sup className="ml-0.5 font-semibold">{course.mark}</sup> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="flex justify-between border-t border-ink-200 px-2 py-1 text-[11.5px]">
              <span>Credits {term.attemptedCredits} · earned {term.earnedCredits}</span><span>SGPA <b>{gp(term.sgpa)}</b> · CGPA <b>{gp(term.cgpa)}</b></span>
            </p>
          </section>
        ))}
      </div>
      <footer className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink-900 pt-3">
        <p className="text-[13px]">CGPA <b className="text-base">{gp(totals.cgpa)}</b> · Credits earned <b>{totals.earnedCredits ?? 0}</b>{totals.requiredCredits ? ` of ${totals.requiredCredits}` : ''}</p>
        <p className="max-w-md text-[10.5px] text-ink-600">{texts?.transcriptNote ?? 'Grades on the HEC 4.00 scale.'} {Object.entries(MARKS).map(([key, text]) => `${key}: ${text}.`).join(' ')}</p>
        {type !== 'unofficial' && <p className="w-48 border-t border-ink-500 pt-1 text-center text-[11px]">{texts?.examSigner ?? 'Controller of Examinations'}</p>}
      </footer>
    </article>
  );
}

/** Roll-number slip and date sheet (EX3). */
export function SlipDoc({ data, photoUrl, institution }) {
  const texts = institution?.documents;
  if (!data?.term) return null;
  const { student, term, courses } = data;
  return (
    <article className="text-[12.5px] text-ink-900">
      <header className="flex items-start justify-between gap-4 border-b-2 border-ink-900 pb-3">
        <div>
          <p className="font-display text-xl font-semibold">{institution?.name ?? 'Northbridge University'}</p>
          <p className="font-semibold uppercase">Roll-number slip · {term.name} examinations</p>
          <p className="mt-1 text-[11.5px] text-ink-600">{texts?.slipNote ?? 'Bring this slip and your student ID card to every paper. Barred papers may not be attempted.'}</p>
        </div>
        {photoUrl && student.hasPhoto && <img src={photoUrl} alt="" className="h-[32mm] w-[25mm] shrink-0 rounded-sm border border-ink-300 object-cover" />}
      </header>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4">
        {[['Roll no', student.registrationNo], ['Name', student.fullName], ['Father’s name', student.fatherName ?? '—'], ['Programme', `${student.programName}${student.batchCode ? ` · ${student.batchCode}` : ''}`]]
          .map(([key, value]) => <div key={key}><dt className="text-[11px] text-ink-500">{key}</dt><dd className="font-semibold">{value}</dd></div>)}
      </dl>
      <table className="mt-4 w-full border border-ink-300">
        <thead><tr className="bg-ink-100 text-left text-[11px]"><th className="px-2 py-1.5">Course</th><th className="py-1.5">Final paper</th><th className="py-1.5">Room · seat</th><th className="px-2 py-1.5">Status</th></tr></thead>
        <tbody>
          {courses.map((course) => (
            <tr key={course.enrollmentId} className="border-t border-ink-200 align-top">
              <td className="px-2 py-1.5"><span className="font-mono font-semibold">{course.courseCode}</span> {course.courseTitle}</td>
              <td className="py-1.5">{course.final ? <>{paperDay(course.final.startsAt)}<span className="block text-ink-600">{paperTime(course.final.startsAt, course.final.durationMin)}</span></> : 'Not yet scheduled'}</td>
              <td className="py-1.5">{course.final?.roomCode ? `${course.final.roomCode} · ${course.final.seatNo ?? '—'}` : '—'}</td>
              <td className="px-2 py-1.5">{course.allowed ? <span className="font-semibold text-success-700">Allowed</span> : <span className="font-semibold text-danger-700">Barred<span className="block font-normal">{course.reasons.join('; ')}</span></span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="mt-6 flex justify-between text-[11px] text-ink-600">
        <span>Attendance and fee status as of {formatDate(new Date())}.</span>
        <span className="w-48 border-t border-ink-500 pt-1 text-center">{texts?.examSigner ?? 'Controller of Examinations'}</span>
      </footer>
    </article>
  );
}

/** Door list and attendance sheet of one room (EX4). */
export function DoorListDoc({ paper, room, seats, staff, institution }) {
  return (
    <article className="text-[12.5px] text-ink-900">
      <header className="flex items-start justify-between gap-4 border-b-2 border-ink-900 pb-3">
        <div><p className="font-display text-xl font-semibold">{institution?.name ?? 'Northbridge University'}</p><p className="font-semibold uppercase">{paper.examType} examination · seating and attendance</p>
          <p className="mt-1"><span className="font-mono font-semibold">{paper.courseCode}</span> {paper.courseTitle} · Section {paper.sectionCode}</p>
          <p className="text-ink-600">{paperDay(paper.startsAt)} · {paperTime(paper.startsAt, paper.durationMin)}</p></div>
        <div className="text-right"><p className="text-[11px] text-ink-500">Room</p><p className="font-mono text-2xl font-semibold">{room}</p><p>{seats.length} students</p></div>
      </header>
      <p className="mt-2">Invigilators: {staff.length ? staff.map((row) => `${row.fullName}${row.role === 'chief' ? ' (chief)' : ''}`).join(', ') : 'not assigned'}</p>
      <table className="mt-3 w-full border border-ink-300">
        <thead><tr className="bg-ink-100 text-left text-[11px]"><th className="px-2 py-1.5">Seat</th><th className="py-1.5">Registration no</th><th className="py-1.5">Name</th><th className="py-1.5">Answer book no</th><th className="px-2 py-1.5">Signature</th></tr></thead>
        <tbody>{seats.map((row) => <tr key={row.seatNo} className="h-9 border-t border-ink-200"><td className="px-2 font-mono font-semibold">{row.seatNo}</td><td className="font-mono">{row.registrationNo}</td><td>{row.fullName}</td><td className="w-32 border-l border-ink-200" /><td className="w-40 border-l border-ink-200 px-2" /></tr>)}</tbody>
      </table>
      <footer className="mt-10 flex justify-between text-[11px] text-ink-600"><span>Present ______ · Absent ______</span><span className="w-48 border-t border-ink-500 pt-1 text-center">Chief invigilator</span></footer>
    </article>
  );
}

export { GradeBadge };
