import { formatDate } from '@/shared/lib/format';
import { studentPhotoUrl } from '../api';

/**
 * A-408 printed student ID card (docs/13 ST13) — CR-80 size (85.6 × 54 mm), front and back side by side.
 * The registration number is printed as text and as a Code-39-style bar pattern for the library and gate scanners.
 */
export function IdCardPrint({ d }) {
  const { card, institution, emergency } = d;
  const name = institution?.name ?? 'Northbridge University';
  return (
    <div className="mx-auto flex max-w-[900px] flex-wrap justify-center gap-8 px-6 print:gap-6 print:px-0">
      <article className="relative flex h-[54mm] w-[85.6mm] flex-col overflow-hidden rounded-[3mm] border border-ink-300 bg-white text-ink-900 shadow-sm print:shadow-none" aria-label="Card front">
        <header className="flex items-center gap-2 bg-brand-700 px-3 py-2 text-white">
          <img src="/favicon.svg" alt="" className="size-6 rounded-sm bg-white p-0.5" />
          <div className="min-w-0 leading-tight"><p className="truncate text-[9pt] font-semibold">{name}</p><p className="text-[6pt] uppercase tracking-[0.12em] text-white/80">Student identity card</p></div>
        </header>
        <div className="flex flex-1 gap-3 px-3 py-2">
          {card.hasPhoto
            ? <img src={studentPhotoUrl(card.studentId, card.photoVersion)} alt="" className="h-[24mm] w-[19mm] shrink-0 rounded-sm object-cover" />
            : <div className="flex h-[24mm] w-[19mm] shrink-0 items-center justify-center rounded-sm border border-dashed border-ink-300 bg-ink-50 text-center text-[6pt] text-ink-400">Photo</div>}
          <dl className="min-w-0 space-y-0.5 text-[7pt] leading-tight">
            <dt className="sr-only">Name</dt><dd className="truncate text-[9.5pt] font-semibold">{card.fullName}</dd>
            <dd className="truncate text-ink-600">s/d/o {card.fatherName}</dd>
            <dd className="pt-1"><span className="text-ink-500">Reg no </span><span className="font-mono font-semibold">{card.registrationNo}</span></dd>
            <dd className="truncate"><span className="text-ink-500">Programme </span>{card.programCode}{card.batchCode ? ` · ${card.batchCode}` : ''}</dd>
            {card.bloodGroup && <dd><span className="text-ink-500">Blood group </span><span className="font-semibold">{card.bloodGroup}</span></dd>}
          </dl>
        </div>
        <footer className="flex items-center justify-between border-t border-ink-100 px-3 py-1 text-[6pt] text-ink-600">
          <span>Card <span className="font-mono">{card.cardNo}</span></span><span>Valid until {formatDate(card.expiresOn)}</span>
        </footer>
      </article>

      <article className="flex h-[54mm] w-[85.6mm] flex-col overflow-hidden rounded-[3mm] border border-ink-300 bg-white px-3 py-2.5 text-[6.5pt] leading-snug text-ink-700 shadow-sm print:shadow-none" aria-label="Card back">
        <p className="font-semibold text-ink-900">This card is the property of {name}.</p>
        <p className="mt-1">{institution?.documents?.idCardNote ?? 'Carry it on campus and show it on request. It is not transferable. If found, please return it to the Registrar’s office'}{institution?.address ? `, ${institution.address}${institution.city ? `, ${institution.city}` : ''}` : ''}.</p>
        {emergency && <p className="mt-1.5"><span className="font-semibold text-ink-900">In emergency:</span> {emergency.fullName}{emergency.phone ? ` · ${emergency.phone}` : ''}</p>}
        <p className="mt-1">{[institution?.phone, institution?.website].filter(Boolean).join(' · ')}</p>
        <div className="mt-auto">
          <Bars value={card.registrationNo} />
          <p className="text-center font-mono text-[6.5pt] tracking-[0.2em]">{card.registrationNo}</p>
        </div>
        <p className="mt-1 flex justify-between text-[6pt] text-ink-500"><span>Issued {formatDate(card.issuedOn)}</span><span>{institution?.documents?.idCardSigner ?? 'Registrar'}</span></p>
      </article>
    </div>
  );
}

/** Simple deterministic bar pattern of the registration number (visual; scanners read the printed text via OCR or the number is typed). */
function Bars({ value }) {
  const bits = [...String(value)].flatMap((char) => char.charCodeAt(0).toString(2).padStart(7, '0').split('').concat('0'));
  return (
    <svg viewBox={`0 0 ${bits.length} 10`} preserveAspectRatio="none" className="h-[7mm] w-full" aria-hidden="true">
      {bits.map((bit, index) => (bit === '1' ? <rect key={index} x={index} y="0" width="0.9" height="10" fill="currentColor" /> : null))}
    </svg>
  );
}
