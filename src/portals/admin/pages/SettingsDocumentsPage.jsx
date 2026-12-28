import { useState } from 'react';
import { toast } from 'sonner';
import { SlipDoc, TranscriptDoc } from '@/features/exams/components/ExamDocuments';
import { LetterDoc } from '@/features/letters/LetterDoc';
import { useDocumentTexts, useSaveSettings } from '@/features/settings/admin';
import { useInstitution } from '@/features/settings/queries';
import { IdCardPrint } from '@/features/students/components/IdCardPrint';
import { errorsOf } from '@/features/website/api';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Field, Input, PageHeader, QueryState, SegmentedControl, Textarea } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const STUDENT = { fullName: 'Sample Student', fatherName: 'Sample Father', registrationNo: 'NBU-FA26-000000', programName: 'BS Computer Science', programCode: 'BSCS', batchCode: 'BSCS-FA26' };
const PAPER = { startsAt: '2027-01-11T04:00:00.000Z', durationMin: 180, roomCode: 'BUS-0-001', seatNo: 'A-012' };
const SAMPLE = {
  slip: { student: STUDENT, term: { name: 'Fall 2026' }, courses: [{ enrollmentId: 1, courseCode: 'CS-101', courseTitle: 'Programming Fundamentals', allowed: true, reasons: [], final: PAPER }, { enrollmentId: 2, courseCode: 'MA-101', courseTitle: 'Calculus', allowed: false, reasons: ['Attendance 68%'], final: null }] },
  transcript: { student: STUDENT, generatedAt: '2027-02-01', totals: { cgpa: 3.42, earnedCredits: 6, requiredCredits: 130 }, terms: [{ termId: 1, termName: 'Fall 2026', termCode: 'FA26', attemptedCredits: 6, earnedCredits: 6, sgpa: 3.42, cgpa: 3.42, courses: [{ courseCode: 'CS-101', courseTitle: 'Programming Fundamentals', credits: 3, grade: 'A-' }, { courseCode: 'MA-101', courseTitle: 'Calculus', credits: 3, grade: 'B' }] }] },
  letter: { typeName: 'Bonafide letter', letterNo: 'LTR-26-00000', verifyCode: 'SAMPLE24', issuedAt: '2026-12-01', text: 'This is to certify that Sample Student, registration number NBU-FA26-000000, is a regular student of BS Computer Science at this university.\n\nThis letter is given on the student’s own request for this purpose: bank account.' },
  card: { studentId: 0, cardNo: 'NBU-CARD-0000', issuedOn: '2026-09-01', expiresOn: '2030-08-31', ...STUDENT },
};
const DOCS = [
  { value: 'transcript', label: 'Transcript', fields: [['transcriptNote', 'Note about grades', true], ['examSigner', 'Signed by']] },
  { value: 'slip', label: 'Exam slip', fields: [['slipNote', 'Instructions', true], ['examSigner', 'Signed by']] },
  { value: 'letter', label: 'Letters', fields: [['letterSigner', 'Signed by']] },
  { value: 'card', label: 'ID card', fields: [['idCardNote', 'Text on the back', true, 'The address of the university follows it.'], ['idCardSigner', 'Signed by']] },
];

/** A-953 Texts on documents — docs/13 §14.1, ST5. The preview is the real document with a sample student. */
export default function SettingsDocumentsPage() {
  useDocumentTitle('Documents');
  const query = useDocumentTexts();
  return <div><PageHeader title="Documents" /><QueryState query={query}>{(data) => <Editor key={data.version} data={data} />}</QueryState></div>;
}

function Editor({ data }) {
  const { data: me } = useMe(); const canEdit = hasPermission(me, 'settings.document-templates.update'); const { data: site } = useInstitution();
  const [form, setForm] = useState({ letterSigner: 'Registrar', ...data.value }); const [doc, setDoc] = useState('transcript');
  const save = useSaveSettings('documents'); const errors = errorsOf(save.error); const changed = JSON.stringify(form) !== JSON.stringify({ letterSigner: 'Registrar', ...data.value });
  const shown = DOCS.find((item) => item.value === doc); const institution = { ...site, documents: form };
  return (
    <>
      <SegmentedControl label="Document" value={doc} onChange={setDoc} items={DOCS.map(({ value, label }) => ({ value, label }))} />
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <form className="space-y-5 self-start rounded-2xl border border-ink-200 bg-white p-5" onSubmit={(event) => { event.preventDefault(); save.mutate({ version: data.version, ...form }, { onSuccess: () => toast.success('Saved'), onError: (error) => toast.error(error.errors?.length ? 'Some fields need your attention.' : error.message) }); }}>
          <fieldset disabled={!canEdit} className="space-y-5">{shown.fields.map(([key, label, long, helper]) => <Field key={key} label={label} error={errors[key]} helper={helper}>{(field) => (long ? <Textarea {...field} rows={5} value={form[key] ?? ''} maxLength={key === 'idCardNote' ? 220 : 300} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /> : <Input {...field} value={form[key] ?? ''} maxLength={80} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />)}</Field>)}</fieldset>
          {['transcript', 'slip'].includes(doc) && <p className="text-[13px] text-ink-500">Transcripts and exam slips carry the same signature.</p>}
          {canEdit && <div className="flex justify-end gap-2"><Button type="button" variant="secondary" disabled={!changed} onClick={() => setForm({ letterSigner: 'Registrar', ...data.value })}>Undo changes</Button><Button type="submit" disabled={!changed} loading={save.isPending}>Save</Button></div>}
        </form>
        <div className="overflow-x-auto rounded-2xl bg-ink-100 p-4 sm:p-8" aria-label="Preview">
          {doc === 'card' ? <IdCardPrint d={{ card: SAMPLE.card, institution }} /> : <div className="mx-auto min-w-[620px] max-w-[760px] bg-white p-8 shadow-md">{doc === 'letter' ? <LetterDoc data={SAMPLE.letter} institution={institution} /> : doc === 'slip' ? <SlipDoc data={SAMPLE.slip} institution={institution} /> : <TranscriptDoc data={SAMPLE.transcript} type="final" number="TR-SAMPLE" institution={institution} />}</div>}
        </div>
      </div>
    </>
  );
}
