import { plural } from '@/shared/lib/format';
import { useState } from 'react';
import { PageLink } from '@/shared/ui/PageLink';
import { toast } from 'sonner';
import { CheckCircle2, Download, FileUp, KeyRound, TriangleAlert } from 'lucide-react';
import { runImport, validateImport } from '@/features/students/api';
import { useStudentLookups, useStudentMutation } from '@/features/students/queries';
import { IMPORT_COLUMNS, REQUIRED_COLUMNS, csvToRecords, downloadCsv } from '@/features/students/csv';
import { Section, Stepper } from '@/features/hr/components/HrUi';
import { Button, FileInput, PageHeader, Textarea } from '@/shared/ui';
import { DataTable, TableCard } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const STEPS = ['Template', 'Upload', 'Check', 'Done'];

/** A-411 Import students — docs/13 §8.0 ST15: template → paste / upload → validation → all-or-nothing commit → passwords. */
export default function StudentImportPage() {
  useDocumentTitle('Import students');
  const lookups = useStudentLookups();
  const [step, setStep] = useState(0);
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState(null);
  const [check, setCheck] = useState(null);
  const [result, setResult] = useState(null);
  const validate = useStudentMutation(validateImport);
  const commit = useStudentMutation(runImport);

  const template = () => {
    const batch = lookups.data?.batches?.[0];
    const program = lookups.data?.programs?.find((item) => Number(item.id) === Number(batch?.programId));
    const term = lookups.data?.terms?.[0];
    downloadCsv('student-import-template.csv', [IMPORT_COLUMNS, ['', 'Ayesha Khan', 'Imran Khan', '35202-1234567-2', '2004-03-14', 'female', 'ayesha.khan@example.com', '0300-1234567', program?.code ?? 'BSCS', batch?.code ?? '', term?.code ?? '', '3', '3.12', '36', 'Imran Khan', '0301-7654321']]);
    setStep(1);
  };
  const readFile = async (file) => { if (file) setText(await file.text()); };
  const check1 = () => {
    const next = csvToRecords(text);
    setParsed(next);
    if (next.missing.length) { toast.error(`Missing ${next.missing.length === 1 ? 'column' : 'columns'}: ${next.missing.join(', ')}`); return; }
    if (!next.records.length) { toast.error('No student rows under the header.'); return; }
    if (next.records.length > 1000) { toast.error(`${next.records.length} rows — import at most 1,000 at a time.`); return; }
    validate.mutate(next.records, { onSuccess: (data) => { setCheck(data); setStep(2); }, onError: (error) => toast.error(error.message) });
  };
  const run = () => commit.mutate(parsed.records, { onSuccess: (data) => { setResult(data); setStep(3); toast.success(`${data.imported} students imported`); }, onError: (error) => toast.error(error.message) });
  const reset = () => { setStep(1); setText(''); setParsed(null); setCheck(null); setResult(null); };

  return (
    <div>
      <PageHeader title="Import students" />
      <div><Stepper steps={STEPS} current={step} label="Import progress" /></div>

      {step === 0 && (
        <Section className="mt-6" title="Download the template" bodyClassName="space-y-3 p-5 text-[13.5px] text-ink-700">
          <p>Fill one row for each student. An empty registration number is given automatically.</p>
          <details><summary className="cursor-pointer font-medium text-ink-900">Columns you must fill</summary><p className="mt-2 font-mono text-[12.5px] leading-6 text-ink-600">{REQUIRED_COLUMNS.join(', ')}</p></details>
          <div className="flex gap-2"><Button onClick={template}><Download className="size-4" />Download template</Button><Button can="students.imports.create" variant="secondary" onClick={() => setStep(1)}>I have a file</Button></div>
        </Section>
      )}

      {step === 1 && (
        <Section className="mt-6" title="Upload or paste the file" bodyClassName="space-y-4 p-5">
          <FileInput accept=".csv,text/csv" onChange={(event) => readFile(event.target.files?.[0])} />
          <Textarea aria-label="CSV text" rows={10} className="font-mono text-[12.5px]" value={text} onChange={(event) => setText(event.target.value)} placeholder={IMPORT_COLUMNS.join(',')} />
          {parsed?.unknown?.length > 0 && <p className="text-[13px] text-warning-700">Ignored columns: {parsed.unknown.join(', ')}</p>}
          <div className="flex justify-end"><Button can="students.imports.create" loading={validate.isPending} disabled={!text.trim()} onClick={check1}><FileUp className="size-4" />Check rows</Button></div>
        </Section>
      )}

      {step === 2 && check && (
        <div className="mt-6 space-y-4">
          {check.valid ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-[13.5px] text-success-700">
              <span className="flex items-center gap-2"><CheckCircle2 className="size-4" />All {check.count} rows are ready to import.</span>
              <span className="flex gap-2"><Button variant="secondary" onClick={reset}>Start again</Button><Button can="students.imports.create" loading={commit.isPending} onClick={run}>Import {check.count} students</Button></span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-[13.5px] text-danger-700">
              <span className="flex items-center gap-2"><TriangleAlert className="size-4" />{plural(check.errors.length, 'problem')} in {plural(new Set(check.errors.map((error) => error.row)).size, 'row')}. Fix the file and check again — nothing has been saved.</span>
              <Button variant="secondary" onClick={() => setStep(1)}>Edit the CSV</Button>
            </div>
          )}
          {!check.valid && (
            <TableCard>
              <DataTable caption="Problems" rows={check.errors.map((error, index) => ({ ...error, id: index }))} paginate defaultPageSize={20} columns={[
                { key: 'row', header: 'Line', align: 'right', cell: (row) => <span className="tabular-nums">{row.row}</span> },
                { key: 'column', header: 'Column', cell: (row) => <span className="font-mono text-[12.5px]">{row.column}</span> },
                { key: 'message', header: 'Problem' },
              ]} />
            </TableCard>
          )}
          <TableCard>
            <DataTable caption="Rows" rows={check.preview.map((row, index) => ({ ...row, id: index, line: index + 2 }))} paginate defaultPageSize={10} columns={[
              { key: 'line', header: 'Line', align: 'right' }, { key: 'fullName', header: 'Student' }, { key: 'email', header: 'Email' },
              { key: 'programCode', header: 'Programme' }, { key: 'batchCode', header: 'Batch' }, { key: 'semester', header: 'Sem', align: 'right' }, { key: 'cgpa', header: 'CGPA', align: 'right' },
            ]} />
          </TableCard>
        </div>
      )}

      {step === 3 && result && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-300 bg-gold-100 px-4 py-3 text-[13.5px] text-ink-800">
            <span className="flex items-center gap-2"><KeyRound className="size-4 text-gold-700" />{result.imported} students imported. Save the one-time passwords now. They are not shown again.</span>
            <span className="flex gap-2"><Button variant="secondary" onClick={reset}>Import more</Button>
              <Button onClick={() => downloadCsv('student-initial-passwords.csv', [['registrationNo', 'fullName', 'email', 'username', 'initialPassword'], ...result.students.map((row) => [row.registrationNo, row.fullName, row.email, row.registrationNo, row.initialPassword])])}><Download className="size-4" />Download passwords</Button></span>
          </div>
          <TableCard>
            <DataTable caption="Imported students" rows={result.students} paginate defaultPageSize={15} columns={[
              { key: 'registrationNo', header: 'Reg no', cell: (row) => <PageLink can="students.students.view" className="font-mono text-[12.5px] text-brand-700 hover:underline" to={`/admin/students/${row.id}`}>{row.registrationNo}</PageLink> },
              { key: 'fullName', header: 'Student' }, { key: 'email', header: 'Email' },
              { key: 'initialPassword', header: 'One-time password', cell: (row) => <span className="font-mono text-[12.5px]">{row.initialPassword}</span> },
            ]} />
          </TableCard>
        </div>
      )}
    </div>
  );
}
