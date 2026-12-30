import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/Popover';
import { plural } from '@/shared/lib/format';
import { buildPdf } from '../pdf';

const nameOf = (value) => value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * The PDF of a chapter: written in the browser, shown on the page, then saved or printed from the viewer.
 * `choices`: [{ label, note, name, options }], from the largest to the smallest; one choice needs no menu.
 */
export function PdfButton({ slug, title, data, choices }) {
  const [part, setPart] = useState(null); const [open, setOpen] = useState(false); const [file, setFile] = useState(null); const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const busy = part !== null;
  const make = async (choice) => {
    setOpen(false); setPart(0);
    try {
      const { blob, pages } = await buildPdf(slug, data, choice.options, (value) => { if (alive.current) setPart(value); });
      if (alive.current) setFile({ url: URL.createObjectURL(blob), pages, name: `northbridge-${nameOf(choice.name ?? title)}.pdf` });
    } catch (error) {
      if (alive.current) toast.error(error?.message || 'The PDF could not be made. Try again.');
    } finally { if (alive.current) setPart(null); }
  };
  const words = busy ? `Making PDF, ${Math.round(part * 100)} %` : 'PDF';
  return (
    <>
      {choices.length > 1 ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild><Button loading={busy}>{!busy && <FileText aria-hidden="true" />}{words}{!busy && <ChevronDown aria-hidden="true" />}</Button></PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-1.5">
            {choices.map((choice) => (
              <button key={choice.label} type="button" onClick={() => make(choice)} className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-ink-100 focus-visible:bg-ink-100 focus-visible:outline-none">
                <span className="block font-medium text-ink-900">{choice.label}</span><span className="block text-[12.5px] text-ink-500">{choice.note}</span>
              </button>
            ))}
          </PopoverContent>
        </Popover>
      ) : <Button loading={busy} disabled={busy || !choices.length} onClick={() => make(choices[0])}>{!busy && <FileText aria-hidden="true" />}{words}</Button>}
      <Dialog open={Boolean(file)} onOpenChange={(value) => { if (!value) setFile(null); }} title={`${title}, PDF`} className="manual-pdf-dialog max-w-[1180px] p-4">
        {file && (
          <>
            <div className="manual-pdf-tools"><span>{plural(file.pages, 'page')}</span><Button asChild size="sm"><a href={file.url} download={file.name}><Download aria-hidden="true" />Download</a></Button></div>
            <iframe title={`Preview of ${title}`} src={file.url} className="manual-pdf-view" />
          </>
        )}
      </Dialog>
    </>
  );
}
