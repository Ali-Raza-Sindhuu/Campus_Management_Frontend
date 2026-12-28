import { useEffect, useRef, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { formatDate } from '@/shared/lib/format';

/** One student letter on A4 (docs/13 ST24, ST25). `marked` shows the words that are filled from the record. */
export function LetterDoc({ data, institution, marked = false }) {
  if (!data) return null;
  const site = typeof window === 'undefined' ? '' : window.location.host;
  return (
    <article className="flex min-h-[250mm] flex-col text-[15px] leading-7 text-ink-900">
      <header className="border-b-2 border-ink-900 pb-4">
        <p className="font-display text-[26px] font-semibold leading-tight">{institution?.name ?? 'Northbridge University'}</p>
        <p className="text-[12.5px] leading-5 text-ink-600">{[institution?.address, institution?.city, institution?.phone, institution?.email].filter(Boolean).join(', ')}</p>
      </header>
      <div className="mt-6 flex justify-between text-[13.5px]"><span className="font-mono">{data.letterNo ?? 'LTR-00-00000'}</span><span>{formatDate(data.issuedAt ?? new Date().toISOString())}</span></div>
      <p className="mt-10">{data.addressedTo || 'To whom it may concern'}</p>
      <h1 className="mt-8 text-center text-[21px] font-semibold">{data.typeName}</h1>
      <div className="mt-8 flex-1 space-y-5">{String(data.text ?? '').split(/\n\s*\n/).map((part, index) => <p key={index} className="whitespace-pre-line text-justify">{marked ? withWords(part) : part}</p>)}</div>
      <footer className="mt-12">
        <div className="ml-auto w-56 border-t border-ink-600 pt-2 text-center text-[13px] leading-5">{data.issuedBy && <span className="block font-medium">{data.issuedBy}</span>}{institution?.documents?.letterSigner ?? 'Registrar'}</div>
        <p className="mt-10 flex flex-wrap justify-between gap-x-6 border-t border-ink-300 pt-3 text-[12px] leading-5 text-ink-600"><span>Check this letter at {site}/verify</span><span>Code <b className="font-mono text-[13px] tracking-wider text-ink-900">{data.verifyCode ?? 'XXXXXXXX'}</b></span></p>
      </footer>
    </article>
  );
}
const withWords = (text) => text.split(/(\{\{\w+\}\})/).map((part, index) => (/^\{\{/.test(part) ? <mark key={index} className="rounded bg-brand-50 px-1 text-brand-700">{part.slice(2, -2)}</mark> : part));

/** The same A4 page, made small to fit where it stands. */
export function PaperPreview({ children, className }) {
  const box = useRef(null); const [scale, setScale] = useState(0.3);
  useEffect(() => {
    const fit = () => box.current && setScale(box.current.clientWidth / 794);
    fit(); const watch = new ResizeObserver(fit); watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return <div ref={box} className={cn('relative aspect-[210/297] w-full overflow-hidden bg-white', className)}><div className="absolute left-0 top-0 w-[794px] origin-top-left p-[45px]" style={{ transform: `scale(${scale})` }}>{children}</div></div>;
}
