import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, Download, Search, Upload, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '@/services/apiErrors';
import { FileUpload } from '@/components/ui/file-upload';
import {
  assignStudentCohort,
  createStudentDisciplineCase,
  createStudentEmergencyContact,
  createStudentGuardian,
  downloadStudentDocument,
  getAdminStudent,
  getAdminStudentDocuments,
  getAdminStudentSummary,
  getStudentCohortHistory,
  getStudentCohortSections,
  getStudentCohorts,
  getStudentDisciplineCases,
  getStudentEmergencyContacts,
  getStudentGuardians,
  getStudentStatusHistory,
  getAdminStudents,
  getAdminStudentDocumentDownloadPath,
  updateAdminStudentProfile,
  updateAdminStudentStatus,
  uploadAdminStudentDocument,
  type AdminStudentRow,
  type StudentDocument,
  type StudentEmergencyContact,
  type StudentGuardian,
  type StudentProfile,
  type StudentStatus,
} from '@/services/studentSISService';

const pageSize = 20;
const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const maxFileSize = 5 * 1024 * 1024;
const statuses: StudentStatus[] = ['ACTIVE', 'FROZEN', 'ON_LEAVE', 'WITHDRAWN', 'DISMISSED', 'GRADUATED'];
const transitions: Record<StudentStatus, StudentStatus[]> = {
  ACTIVE: ['FROZEN', 'ON_LEAVE', 'WITHDRAWN', 'DISMISSED', 'GRADUATED'],
  FROZEN: ['ACTIVE', 'ON_LEAVE', 'WITHDRAWN', 'DISMISSED'],
  ON_LEAVE: ['ACTIVE', 'FROZEN', 'WITHDRAWN', 'DISMISSED'],
  WITHDRAWN: ['ACTIVE'],
  DISMISSED: [],
  GRADUATED: [],
};
const inputClass = 'mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800';
const tabs = ['Profile', 'Guardians', 'Emergency contacts', 'Documents', 'Status', 'Cohort & sections', 'Discipline', 'Summary'] as const;
type Tab = (typeof tabs)[number];

export function SISStudentRecordsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [programId, setProgramId] = useState('');
  const [cohortId, setCohortId] = useState('');
  const [intake, setIntake] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<number | null>(null);
  const filters = useMemo(() => ({
    page,
    pageSize,
    q: search.trim() || undefined,
    status: (status || undefined) as StudentStatus | undefined,
    programId: programId ? Number(programId) : undefined,
    cohortId: cohortId ? Number(cohortId) : undefined,
    intake: intake ? Number(intake) : undefined,
  }), [page, search, status, programId, cohortId, intake]);
  const students = useQuery({ queryKey: ['admin-students', filters], queryFn: () => getAdminStudents(filters) });
  const pageCount = Math.max(1, Math.ceil((students.data?.total ?? 0) / pageSize));

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <header>
        <Link to="/admin/sis" className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><ArrowLeft className="size-4" /> SIS Workspace</Link>
        <p className="mt-3 text-xs font-bold uppercase tracking-widest text-primary">Student Information System</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Student directory</h1>
        <p className="mt-1 text-sm text-slate-500">Search and manage student records returned by the SIS API.</p>
      </header>

      <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-5">
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">Search student
          <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-9`} value={search} onChange={(event) => updateFilter(setSearch, event.target.value)} placeholder="Name, email, student or roll number" /></div>
        </label>
        <label className="text-xs font-semibold text-slate-600">Status<select className={inputClass} value={status} onChange={(event) => updateFilter(setStatus, event.target.value)}><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Programme ID<input className={inputClass} inputMode="numeric" value={programId} onChange={(event) => updateFilter(setProgramId, event.target.value.replace(/\D/g, ''))} placeholder="All programmes" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-slate-600">Cohort ID<input className={inputClass} inputMode="numeric" value={cohortId} onChange={(event) => updateFilter(setCohortId, event.target.value.replace(/\D/g, ''))} /></label>
          <label className="text-xs font-semibold text-slate-600">Intake ID<input className={inputClass} inputMode="numeric" value={intake} onChange={(event) => updateFilter(setIntake, event.target.value.replace(/\D/g, ''))} /></label>
        </div>
      </section>

      {students.isError && <ErrorBanner message={getApiErrorMessage(students.error, 'Unable to load students.')} />}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3 text-sm text-slate-600">
          {students.isPending ? 'Loading students…' : `${students.data?.total ?? 0} students`}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Student / roll number</th><th className="px-4 py-3">Programme / cohort</th><th className="px-4 py-3">Account / SIS status</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {students.isPending && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Loading student records…</td></tr>}
              {students.data?.rows.map((row) => <StudentRow key={row.user.id} row={row} onOpen={() => setSelectedStudent(row.user.id)} />)}
              {!students.isPending && !students.isError && students.data?.rows.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-slate-500">No students found.</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <span>Page {page} of {pageCount}</span>
          <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded border px-3 py-1.5 disabled:opacity-40"><ChevronLeft className="size-4" /></button><button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)} className="rounded border px-3 py-1.5 disabled:opacity-40"><ChevronRight className="size-4" /></button></div>
        </footer>
      </section>

      {selectedStudent !== null && <StudentDetail studentId={selectedStudent} onClose={() => setSelectedStudent(null)} />}
    </div>
  );
}

function StudentRow({ row, onOpen }: { row: AdminStudentRow; onOpen: () => void }) {
  return <tr>
    <td className="px-4 py-3"><p className="font-semibold text-slate-900">{row.user.name}</p><p className="text-xs text-slate-500">{row.user.email}</p></td>
    <td className="px-4 py-3"><p>{row.studentAccount.studentNumber ?? 'Not available yet'}</p><p className="text-xs text-slate-500">{row.studentAccount.rollNumber ?? 'Not available yet'}</p></td>
    <td className="px-4 py-3"><p>{row.admissionRecord?.programId ?? 'Not available yet'}</p><p className="text-xs text-slate-500">{row.admissionRecord?.cohortId ? `Cohort ${row.admissionRecord.cohortId}` : 'Cohort not assigned'}</p></td>
    <td className="px-4 py-3"><p>{row.studentAccount.accountStatus}</p><p className="text-xs text-slate-500">{row.sisStatus?.status ?? 'Status not available yet'}</p></td>
    <td className="px-4 py-3 text-right"><button type="button" onClick={onOpen} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-slate-50">Open record</button></td>
  </tr>;
}

function StudentDetail({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>('Profile');
  const detail = useQuery({ queryKey: ['admin-student', studentId], queryFn: () => getAdminStudent(studentId) });
  const invalidateStudent = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-student', studentId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-student-summary', studentId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-student-status-history', studentId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-students'] }),
    ]);
  };
  const tabContent = tab === 'Profile' ? <ProfileTab studentId={studentId} detail={detail.data} onSaved={invalidateStudent} /> :
    tab === 'Guardians' ? <GuardiansTab studentId={studentId} /> :
    tab === 'Emergency contacts' ? <EmergencyContactsTab studentId={studentId} /> :
    tab === 'Documents' ? <DocumentsTab studentId={studentId} /> :
    tab === 'Status' ? <StatusTab studentId={studentId} status={detail.data?.status?.status ?? null} version={detail.data?.status?.version ?? null} onSaved={invalidateStudent} /> :
    tab === 'Cohort & sections' ? <CohortTab studentId={studentId} /> :
    tab === 'Discipline' ? <DisciplineTab studentId={studentId} /> :
    <SummaryTab studentId={studentId} />;
  return <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/50 p-0 md:p-5">
    <section role="dialog" aria-modal="true" aria-label="Student record" className="flex max-h-screen w-full max-w-6xl flex-col overflow-hidden bg-white md:rounded-2xl">
      <header className="flex items-center justify-between border-b border-slate-200 p-4">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Student Information System</p><h2 className="text-lg font-bold text-slate-900">{detail.data?.user.name ?? 'Student record'}</h2></div>
        <button type="button" onClick={onClose} aria-label="Close student record" className="rounded-lg p-2 hover:bg-slate-100"><X className="size-5" /></button>
      </header>
      {detail.isError && <div className="p-4"><ErrorBanner message={getApiErrorMessage(detail.error, 'Unable to load the student record.')} /></div>}
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3">
        {tabs.map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`shrink-0 border-b-2 px-3 py-3 text-xs font-semibold ${tab === item ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}>{item}</button>)}
      </nav>
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">{detail.isPending ? <p className="py-12 text-center text-sm text-slate-500">Loading record…</p> : tabContent}</div>
    </section>
  </div>;
}

function ProfileTab({ studentId, detail, onSaved }: { studentId: number; detail?: Awaited<ReturnType<typeof getAdminStudent>>; onSaved: () => Promise<void> }) {
  const [firstName, setFirstName] = useState<string>();
  const [lastName, setLastName] = useState<string>();
  const [fatherName, setFatherName] = useState<string>();
  const [address, setAddress] = useState<string>();
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => updateAdminStudentProfile(studentId, {
      version: detail?.profile?.version ?? 0,
      firstName: firstName === undefined ? profileValue(detail?.profile, 'firstName') : firstName.trim() || null,
      lastName: lastName === undefined ? profileValue(detail?.profile, 'lastName') : lastName.trim() || null,
      fatherName: fatherName === undefined ? profileValue(detail?.profile, 'fatherName') : fatherName.trim() || null,
      address: address === undefined ? profileValue(detail?.profile, 'address') : address.trim() || null,
    }),
    onSuccess: () => { setError(''); void onSaved(); },
    onError: (reason) => { setError(getApiErrorMessage(reason, 'Profile could not be saved.')); if ('status' in reason && reason.status === 409) void onSaved(); },
  });
  if (!detail) return null;
  const profile = detail.profile;
  return <div className="max-w-3xl space-y-5">
    <div className="grid gap-3 sm:grid-cols-2">{field('Name', detail.user.name)}{field('Email', detail.user.email)}{field('Phone', detail.user.phone)}{field('Student number', detail.account.studentNumber)}{field('Roll number', detail.account.rollNumber)}{field('Account', detail.account.accountStatus)}</div>
    <h3 className="border-t pt-4 text-sm font-bold text-slate-900">Editable profile fields</h3>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-semibold text-slate-600">First name<input className={inputClass} value={firstName ?? profile?.firstName ?? ''} onChange={(event) => setFirstName(event.target.value)} /></label>
      <label className="text-xs font-semibold text-slate-600">Last name<input className={inputClass} value={lastName ?? profile?.lastName ?? ''} onChange={(event) => setLastName(event.target.value)} /></label>
      <label className="text-xs font-semibold text-slate-600">Father name<input className={inputClass} value={fatherName ?? profile?.fatherName ?? ''} onChange={(event) => setFatherName(event.target.value)} /></label>
      <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Address<textarea className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 p-3 text-sm" value={address ?? profile?.address ?? ''} onChange={(event) => setAddress(event.target.value)} /></label>
    </div>
    {error && <ErrorBanner message={error} />}
    <button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{mutation.isPending ? 'Saving…' : 'Save profile'}</button>
  </div>;
}

function GuardiansTab({ studentId }: { studentId: number }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin-student-guardians', studentId], queryFn: () => getStudentGuardians(studentId) });
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => createStudentGuardian(studentId, { guardianName: name.trim(), relationship: relationship.trim(), phone: phone.trim() }),
    onSuccess: async () => { setName(''); setRelationship(''); setPhone(''); setError(''); await client.invalidateQueries({ queryKey: ['admin-student-guardians', studentId] }); },
    onError: (reason) => setError(getApiErrorMessage(reason, 'Guardian could not be added.')),
  });
  return <div className="max-w-3xl space-y-4"><h3 className="text-sm font-bold">Guardians</h3><ListState loading={query.isPending} error={query.error} empty={!query.data?.rows.length} emptyText="No guardians have been recorded." />
    {query.data?.rows.map((item) => <div key={item.id} className="rounded-lg border border-slate-200 p-3 text-sm"><b>{item.guardianName}</b> · {item.relationship} · {item.phone}</div>)}
    <div className="grid gap-3 border-t pt-4 sm:grid-cols-3"><label className="text-xs font-semibold">Guardian name<input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></label><label className="text-xs font-semibold">Relationship<input className={inputClass} value={relationship} onChange={(event) => setRelationship(event.target.value)} /></label><label className="text-xs font-semibold">Phone<input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></label></div>
    {error && <ErrorBanner message={error} />}<button type="button" disabled={!name.trim() || !relationship.trim() || !phone.trim() || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add guardian</button>
  </div>;
}

function EmergencyContactsTab({ studentId }: { studentId: number }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin-student-emergency-contacts', studentId], queryFn: () => getStudentEmergencyContacts(studentId) });
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => createStudentEmergencyContact(studentId, { name: name.trim(), relationship: relationship.trim(), phone: phone.trim(), isPrimary: query.data?.rows.length === 0 }),
    onSuccess: async () => { setName(''); setRelationship(''); setPhone(''); setError(''); await client.invalidateQueries({ queryKey: ['admin-student-emergency-contacts', studentId] }); },
    onError: (reason) => setError(getApiErrorMessage(reason, 'Emergency contact could not be added.')),
  });
  return <div className="max-w-3xl space-y-4"><h3 className="text-sm font-bold">Emergency contacts</h3><ListState loading={query.isPending} error={query.error} empty={!query.data?.rows.length} emptyText="No emergency contacts have been recorded." />
    {query.data?.rows.map((item) => <div key={item.id} className="rounded-lg border border-slate-200 p-3 text-sm"><b>{item.name}</b> · {item.relationship} · {item.phone}{item.isPrimary ? ' · Primary' : ''}</div>)}
    <div className="grid gap-3 border-t pt-4 sm:grid-cols-3"><label className="text-xs font-semibold">Name<input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></label><label className="text-xs font-semibold">Relationship<input className={inputClass} value={relationship} onChange={(event) => setRelationship(event.target.value)} /></label><label className="text-xs font-semibold">Phone<input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></label></div>
    {error && <ErrorBanner message={error} />}<button type="button" disabled={!name.trim() || !relationship.trim() || !phone.trim() || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add emergency contact</button>
  </div>;
}

function DocumentsTab({ studentId }: { studentId: number }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin-student-documents', studentId], queryFn: () => getAdminStudentDocuments(studentId) });
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error('Choose a file to upload.');
      if (!allowedTypes.includes(file.type)) throw new Error('Only PDF, JPEG, and PNG documents are allowed.');
      if (file.size > maxFileSize) throw new Error('The selected file exceeds the 5 MB upload limit.');
      if (!documentType.trim()) throw new Error('Enter a document type.');
      return uploadAdminStudentDocument(studentId, file, documentType.trim(), setProgress);
    },
    onSuccess: async () => { setFile(null); setDocumentType(''); setProgress(0); setError(''); await client.invalidateQueries({ queryKey: ['admin-student-documents', studentId] }); },
    onError: (reason) => setError(getApiErrorMessage(reason, 'Document upload failed.')),
  });
  async function download(document: StudentDocument) {
    try { await downloadStudentDocument(getAdminStudentDocumentDownloadPath(studentId, document.id), document.originalName); }
    catch (reason) { setError(getApiErrorMessage(reason, 'Document download failed.')); }
  }
  return <div className="max-w-3xl space-y-4"><h3 className="text-sm font-bold">Private student documents</h3><ListState loading={query.isPending} error={query.error} empty={!query.data?.rows.length} emptyText="No documents have been uploaded." />
    {query.data?.rows.map((document) => <div key={document.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"><div><p className="text-sm font-semibold">{document.documentType}</p><p className="text-xs text-slate-500">{document.originalName} · {(document.sizeBytes / 1024).toFixed(0)} KB</p></div><button type="button" onClick={() => void download(document)} className="inline-flex items-center gap-1 rounded border px-3 py-2 text-xs"><Download className="size-4" /> Secure download</button></div>)}
    <div className="grid gap-3 border-t pt-4 sm:grid-cols-2"><label className="text-xs font-semibold">Document type<input className={inputClass} value={documentType} onChange={(event) => setDocumentType(event.target.value)} /></label><FileUpload className="sm:col-span-2" ariaLabel="Student document" title="Upload student document" description="PDF, JPEG or PNG · Maximum 5 MB" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" selectedFiles={file ? [file] : []} onFilesAccepted={(files) => setFile(files[0] ?? null)} /></div>
    {error && <ErrorBanner message={error} />}{mutation.isPending && <p role="status" className="text-xs text-slate-600">Uploading… {progress}%</p>}
    <button type="button" disabled={!file || mutation.isPending} onClick={() => mutation.mutate()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Upload className="size-4" /> Upload document</button>
  </div>;
}

function StatusTab({ studentId, status, version, onSaved }: { studentId: number; status: StudentStatus | null; version: number | null; onSaved: () => Promise<void> }) {
  const client = useQueryClient();
  const history = useQuery({ queryKey: ['admin-student-status-history', studentId], queryFn: () => getStudentStatusHistory(studentId) });
  const [nextStatus, setNextStatus] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const choices = status ? transitions[status] : [];
  const mutation = useMutation({
    mutationFn: () => {
      if (version === null || !nextStatus || !reason.trim()) throw new Error('Select an allowed status and provide a reason.');
      if (!choices.includes(nextStatus as StudentStatus)) throw new Error('That status transition is not allowed.');
      return updateAdminStudentStatus(studentId, { version, status: nextStatus as StudentStatus, reason: reason.trim() });
    },
    onSuccess: async () => { setError(''); setReason(''); setNextStatus(''); await onSaved(); await client.invalidateQueries({ queryKey: ['admin-student-status-history', studentId] }); },
    onError: async (cause) => { setError(getApiErrorMessage(cause, 'Student status could not be changed.')); if ('status' in cause && cause.status === 409) { await onSaved(); await client.invalidateQueries({ queryKey: ['admin-student-status-history', studentId] }); } },
  });
  return <div className="max-w-3xl space-y-5"><div className="rounded-lg bg-slate-50 p-4"><p className="text-xs text-slate-500">Current status</p><p className="mt-1 text-lg font-bold">{status ?? 'Not available yet'}</p></div>
    {status && <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-semibold">New status<select className={inputClass} value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}><option value="">Select allowed transition</option>{choices.map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}</select></label><label className="text-xs font-semibold sm:col-span-2">Required reason<input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} /></label></div>}
    {error && <ErrorBanner message={error} />}<button type="button" disabled={!nextStatus || !reason.trim() || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{mutation.isPending ? 'Updating…' : 'Change status'}</button>
    <div className="border-t pt-4"><h3 className="text-sm font-bold">Status history</h3><ListState loading={history.isPending} error={history.error} empty={!history.data?.rows.length} emptyText="No status history is available." />
      <ol className="mt-3 space-y-3">{history.data?.rows.map((entry) => <li key={entry.id} className="border-l-2 border-primary/40 pl-3"><p className="text-sm font-semibold">{entry.previousStatus ?? 'Initial'} → {entry.newStatus}</p><p className="text-xs text-slate-600">{entry.reason}</p><time className="text-[11px] text-slate-400">{new Date(entry.changedAt).toLocaleString()}</time></li>)}</ol>
    </div>
  </div>;
}

function CohortTab({ studentId }: { studentId: number }) {
  const client = useQueryClient();
  const cohorts = useQuery({ queryKey: ['student-cohorts'], queryFn: getStudentCohorts });
  const history = useQuery({ queryKey: ['admin-student-cohort-history', studentId], queryFn: () => getStudentCohortHistory(studentId) });
  const [cohortId, setCohortId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const sections = useQuery({ queryKey: ['student-cohort-sections', cohortId], queryFn: () => getStudentCohortSections(Number(cohortId)), enabled: Boolean(cohortId) });
  const mutation = useMutation({
    mutationFn: () => {
      if (!cohortId || !reason.trim()) throw new Error('Select a cohort and provide a reason.');
      return assignStudentCohort(studentId, { cohortId: Number(cohortId), sectionId: sectionId ? Number(sectionId) : null, reason: reason.trim() });
    },
    onSuccess: async () => { setError(''); setReason(''); await client.invalidateQueries({ queryKey: ['admin-student-cohort-history', studentId] }); await client.invalidateQueries({ queryKey: ['admin-students'] }); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Cohort assignment could not be saved.')),
  });
  return <div className="max-w-3xl space-y-5"><h3 className="text-sm font-bold">Assign or move cohort and section</h3>
    <div className="grid gap-3 sm:grid-cols-3"><label className="text-xs font-semibold">Cohort<select className={inputClass} value={cohortId} onChange={(event) => { setCohortId(event.target.value); setSectionId(''); }}><option value="">Choose cohort</option>{cohorts.data?.rows.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.code} · {cohort.name}</option>)}</select></label><label className="text-xs font-semibold">Section<select className={inputClass} value={sectionId} onChange={(event) => setSectionId(event.target.value)} disabled={!cohortId}><option value="">No section</option>{sections.data?.rows.map((section) => <option key={section.id} value={section.id}>{section.code} · {section.name}</option>)}</select></label><label className="text-xs font-semibold">Reason<input className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} /></label></div>
    {error && <ErrorBanner message={error} />}<button type="button" disabled={!cohortId || !reason.trim() || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Save assignment</button>
    <div className="border-t pt-4"><h3 className="text-sm font-bold">Cohort history</h3><ListState loading={history.isPending} error={history.error} empty={!history.data?.rows.length} emptyText="No cohort changes have been recorded." /><ol className="mt-3 space-y-3">{history.data?.rows.map((entry) => <li key={entry.id} className="border-l-2 border-primary/40 pl-3"><p className="text-sm">Cohort {entry.previousCohortId ?? '—'} → {entry.newCohortId}; section {entry.previousSectionId ?? '—'} → {entry.newSectionId ?? '—'}</p><p className="text-xs text-slate-600">{entry.reason}</p><time className="text-[11px] text-slate-400">{new Date(entry.changedAt).toLocaleString()}</time></li>)}</ol></div>
  </div>;
}

function DisciplineTab({ studentId }: { studentId: number }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin-student-discipline', studentId], queryFn: () => getStudentDisciplineCases(studentId) });
  const [incidentDate, setIncidentDate] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => createStudentDisciplineCase(studentId, { incidentDate, category: category.trim(), description: description.trim() }),
    onSuccess: async () => { setIncidentDate(''); setCategory(''); setDescription(''); setError(''); await client.invalidateQueries({ queryKey: ['admin-student-discipline', studentId] }); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Discipline case could not be created.')),
  });
  return <div className="max-w-3xl space-y-4"><h3 className="text-sm font-bold">Discipline cases</h3><ListState loading={query.isPending} error={query.error} empty={!query.data?.rows.length} emptyText="No discipline cases have been recorded." />
    {query.data?.rows.map((item) => <article key={item.id} className="rounded-lg border border-slate-200 p-3"><p className="font-semibold">{item.category} · {item.status}</p><p className="text-xs text-slate-500">{item.incidentDate}</p><p className="mt-2 text-sm">{item.description}</p>{item.actionTaken && <p className="mt-1 text-xs text-slate-600">Action: {item.actionTaken}</p>}</article>)}
    <div className="grid gap-3 border-t pt-4 sm:grid-cols-2"><label className="text-xs font-semibold">Incident date<input className={inputClass} type="date" value={incidentDate} onChange={(event) => setIncidentDate(event.target.value)} /></label><label className="text-xs font-semibold">Category<input className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)} /></label><label className="text-xs font-semibold sm:col-span-2">Description<textarea className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 p-3 text-sm" value={description} onChange={(event) => setDescription(event.target.value)} /></label></div>
    {error && <ErrorBanner message={error} />}<button type="button" disabled={!incidentDate || !category.trim() || !description.trim() || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Record case</button>
  </div>;
}

function SummaryTab({ studentId }: { studentId: number }) {
  const query = useQuery({ queryKey: ['admin-student-summary', studentId], queryFn: () => getAdminStudentSummary(studentId) });
  if (query.isPending) return <p className="py-8 text-sm text-slate-500">Loading summary…</p>;
  if (query.isError || !query.data) return <ErrorBanner message={getApiErrorMessage(query.error, 'Student summary is unavailable.')} />;
  const summary = query.data;
  return <div className="grid max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {field('Name', summary.user.name)}{field('Student number', summary.account.studentNumber)}{field('Roll number', summary.account.rollNumber)}
    {field('Status', summary.status?.status)}{field('Programme', summary.program ? `${summary.program.code} · ${summary.program.name}` : null)}
    {field('Cohort', summary.cohort ? `${summary.cohort.code} · ${summary.cohort.name}` : null)}
    {field('Curriculum version', summary.curriculumVersion?.name)}{field('Course registrations', summary.counts.registrations)}
    {field('Published results', summary.counts.results)}
    {field('Activation token', summary.activation.tokenIssued ? 'Issued' : 'Not issued')}
    {field('Welcome email', summary.activation.emailStatus)}
    {field('Token expiry', summary.activation.tokenExpiresAt ? new Date(summary.activation.tokenExpiresAt).toLocaleString() : null)}
    {field('Activated at', summary.activation.activatedAt ? new Date(summary.activation.activatedAt).toLocaleString() : null)}
    {field('Attendance', null)}{field('Fees', null)}{field('Finance clearance', null)}
  </div>;
}

function field(label: string, value: string | number | null | undefined) {
  return <div className="rounded-lg bg-slate-50 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-sm font-medium text-slate-800">{value ?? 'Not available yet'}</p></div>;
}

function profileValue<Key extends 'firstName' | 'lastName' | 'fatherName' | 'address'>(
  profile: StudentProfile | null | undefined,
  key: Key,
): StudentProfile[Key] {
  return profile?.[key] ?? null;
}

function ListState({ loading, error, empty, emptyText }: { loading: boolean; error: unknown; empty: boolean; emptyText: string }) {
  if (loading) return <p className="text-sm text-slate-500">Loading records…</p>;
  if (error) return <ErrorBanner message={getApiErrorMessage(error, 'Unable to load records.')} />;
  if (empty) return <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">{emptyText}</p>;
  return null;
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}
