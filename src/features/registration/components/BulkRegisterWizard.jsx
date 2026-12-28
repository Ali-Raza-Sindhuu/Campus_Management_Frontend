import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button, Drawer, Field, Select } from '@/shared/ui';
import { cn } from '@/shared/lib/cn';
import { bulkPreview, bulkRegister } from '../api';
import { useRegistrationMutation, useTermSections } from '../queries';
import { formatSchedule } from './RegistrationUi';

const OUTCOME = { ready: ['text-success-700', 'Ready'], registered: ['text-success-700', 'Registered'], already: ['text-ink-500', 'Already registered'], skipped: ['text-danger-700', 'Skipped'] };

/** A-242 Bulk register — docs/13 RG15: batch section → its sections → preview per student → register. */
export function BulkRegisterWizard({ open, onOpenChange, termId, termCode, batches = [], sections: batchSections = [] }) {
  const [batchSectionId, setBatchSectionId] = useState('');
  const [picked, setPicked] = useState([]);
  const [result, setResult] = useState(null);
  const offered = useTermSections({ termId, batchSectionId: batchSectionId || undefined });
  const preview = useRegistrationMutation(bulkPreview);
  const run = useRegistrationMutation(bulkRegister);
  const options = useMemo(() => batchSections.map((section) => ({ ...section, batch: batches.find((batch) => Number(batch.id) === Number(section.batchId)) })).filter((row) => row.batch).sort((a, b) => a.batch.code.localeCompare(b.batch.code)), [batches, batchSections]);
  useEffect(() => { if (open) { setBatchSectionId(''); setPicked([]); setResult(null); } }, [open]);
  useEffect(() => {
    // Pre-select the sections offered for this batch (its semester courses).
    setResult(null);
    if (batchSectionId && offered.data) setPicked(offered.data.filter((row) => row.offeredForBatchId).map((row) => row.sectionId));
  }, [batchSectionId, offered.data]);

  const body = { termId: Number(termId), batchSectionId: Number(batchSectionId), sectionIds: picked };
  const step = result ? 3 : batchSectionId ? 2 : 1;
  return (
    <Drawer open={open} onOpenChange={onOpenChange} title="Bulk register a batch" description={`Term ${termCode ?? ''} · each student is fully registered or skipped with the reasons (RG15).`} size="wide"
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Close</Button>
        <Button variant="secondary" disabled={!batchSectionId || !picked.length} loading={preview.isPending} onClick={() => preview.mutate(body, { onSuccess: setResult, onError: (error) => toast.error(error.message) })}>Preview</Button>
        <Button disabled={!result || !result.ready} loading={run.isPending} onClick={() => run.mutate(body, { onSuccess: (data) => { setResult(data); toast.success(`${data.registered} registered · ${data.skipped} skipped`); }, onError: (error) => toast.error(error.message) })}>
          Register {result?.ready ? `${result.ready} student${result.ready === 1 ? '' : 's'}` : ''}
        </Button>
      </>}>
      <ol className="mb-5 flex gap-4 text-[12.5px]">
        {['Batch section', 'Sections', 'Preview & register'].map((label, index) => (
          <li key={label} className={cn('flex items-center gap-1.5', step === index + 1 ? 'font-semibold text-brand-700' : step > index + 1 ? 'text-ink-700' : 'text-ink-400')}>
            <span className={cn('flex size-5 items-center justify-center rounded-full text-[11px]', step >= index + 1 ? 'bg-brand-600 text-night-0' : 'bg-ink-100')}>{index + 1}</span>{label}
          </li>
        ))}
      </ol>
      <div className="space-y-5">
        <Field label="Batch section" required>
          {(field) => (
            <Select id={field.id} value={batchSectionId} onChange={(event) => setBatchSectionId(event.target.value)}>
              <option value="">Choose a batch section</option>
              {options.map((row) => <option key={row.id} value={String(row.id)}>{row.batch.code} · Section {row.code}</option>)}
            </Select>
          )}
        </Field>
        {batchSectionId && (
          <ul className="divide-y divide-ink-100 rounded-lg border border-ink-200">
            {(offered.data ?? []).map((row) => (
              <li key={row.sectionId} className="px-3 py-2">
                <label className="flex cursor-pointer items-start gap-3 text-[13px]">
                  <input type="checkbox" className="mt-1 size-4 accent-brand-600" checked={picked.includes(row.sectionId)} onChange={() => { setResult(null); setPicked((list) => (list.includes(row.sectionId) ? list.filter((id) => id !== row.sectionId) : [...list, row.sectionId])); }} />
                  <span><span className="font-mono font-semibold">{row.courseCode}</span> {row.courseTitle} <span className="text-ink-500">· {row.credits} cr · Sec {row.sectionCode} · {row.batchCode ?? 'Open to all'}</span>
                    <span className="block text-[12px] text-ink-500">{formatSchedule(row.schedule)} · {row.maxSeats - row.enrolledCount} seats left</span></span>
                </label>
              </li>
            ))}
            {offered.data?.length === 0 && <li className="px-3 py-4 text-[13px] text-ink-500">No open sections for this batch in {termCode}.</li>}
          </ul>
        )}
        {result && (
          <div className="rounded-lg border border-ink-200">
            <p className="border-b border-ink-100 px-4 py-2.5 text-[13px]"><b>{result.total}</b> students · <span className="text-success-700">{result.ready || result.registered} {result.registered ? 'registered' : 'ready'}</span> · {result.already} already · <span className="text-danger-700">{result.skipped} skipped</span></p>
            <ul className="max-h-80 divide-y divide-ink-100 overflow-y-auto">
              {result.results.map((row) => (
                <li key={row.studentId} className="px-4 py-2 text-[13px]">
                  <span className="flex justify-between gap-3"><span>{row.fullName} <span className="font-mono text-[12px] text-ink-500">{row.registrationNo}</span></span><span className={cn('font-medium', OUTCOME[row.outcome][0])}>{OUTCOME[row.outcome][1]}{row.credits ? ` · ${row.credits} cr` : ''}</span></span>
                  {row.reasons.length > 0 && <span className="block text-[12px] text-danger-700">{row.reasons.join(' · ')}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Drawer>
  );
}
