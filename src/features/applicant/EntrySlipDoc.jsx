import { formatDate, formatTime, plural } from '@/shared/lib/format';

/** Roll-number slip of the entry test — docs/12, AD19. One A4 sheet for each test. */
export function EntrySlipDoc({ app, test, photoUrl, institution }) {
  return (
    <article className="text-[13px] text-ink-900">
      <header className="flex items-start justify-between gap-6 border-b-2 border-ink-900 pb-4">
        <div>
          <p className="font-display text-xl font-semibold">{institution?.name ?? 'Northbridge University'}</p>
          <p className="text-[15px] font-semibold">Roll-number slip, {test.testName}</p>
          <p className="mt-1 text-ink-600">{app.cycleName}</p>
        </div>
        {photoUrl
          ? <img src={photoUrl} alt="" className="h-[38mm] w-[30mm] shrink-0 border border-ink-400 object-cover" />
          : <div className="flex h-[38mm] w-[30mm] shrink-0 items-center justify-center border border-dashed border-ink-400 text-center text-[11px] text-ink-500">Paste a recent photograph</div>}
      </header>
      <div className="my-6 flex items-center justify-between gap-6 border border-ink-900 px-6 py-4">
        <div><p className="text-ink-500">Roll number</p><p className="text-[30px] font-bold leading-tight tabular-nums">{test.rollNo}</p></div>
        <div className="text-right"><p className="text-ink-500">Seat</p><p className="text-[30px] font-bold leading-tight tabular-nums">{test.seatNo ?? '—'}</p></div>
      </div>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-4">
        {[['Name', app.personal.fullName], ['CNIC / B-form', app.personal.cnic], ['Application', app.applicationNo], ['First choice', app.preferences[0]?.programName ?? '—'],
          ['Date', formatDate(test.startsAt)], ['Time', `${formatTime(test.startsAt)}, ${plural(test.durationMin, 'minute')}`], ['Building', test.buildingName ?? '—'], ['Room', [test.roomCode, test.roomName].filter(Boolean).join(', ') || '—']]
          .map(([label, value]) => <div key={label} className="border-b border-ink-200 pb-2"><dt className="text-[11.5px] text-ink-500">{label}</dt><dd className="text-[14px] font-semibold">{value}</dd></div>)}
      </dl>
      <h2 className="mt-8 text-[14px] font-semibold">On the test day</h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>Be at the room 30 minutes before the start. Nobody enters after the test has begun.</li>
        <li>Bring this slip and your original CNIC or B-form.</li>
        <li>Bring blue pens. Phones, smart watches and calculators stay outside.</li>
      </ol>
      <div className="mt-20 flex justify-between gap-10 text-center text-[12px]">
        <p className="w-56 border-t border-ink-500 pt-1">Candidate’s signature</p><p className="w-56 border-t border-ink-500 pt-1">Invigilator’s signature</p>
      </div>
    </article>
  );
}
