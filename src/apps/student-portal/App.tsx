import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Award, BookOpen, CalendarDays, FileText, GraduationCap, KeyRound, Library, UserRound } from 'lucide-react';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { FileUpload } from '@/components/ui/file-upload';
import { MemberLibrarySelfService } from '@/components/library/MemberLibrarySelfService';
import { StudentFinancePanel } from './StudentFinancePanel';
import { StudentRegistrationPanel } from './StudentRegistrationPanel';
import { StudentConvocationsPage } from '@/modules/academic/calendar/pages/StudentConvocationsPage';
import { apiDataClient } from '@/services/apiClient';
import { getApiErrorMessage } from '@/services/apiErrors';
import { endpoints } from '@/services/endpoints';
import {
  downloadStudentDocument,
  getStudentDocumentDownloadPath,
  getStudentDocuments,
  getStudentSelfService,
  uploadStudentDocument,
  updateStudentSelfService,
  type StudentDocument,
  type StudentSelfService,
} from '@/services/studentSISService';

type Section = 'dashboard' | 'profile' | 'documents' | 'scholarships' | 'security' | 'courses' | 'attendance' | 'results' | 'timetable' | 'fees' | 'library' | 'convocations';
type ScholarshipScheme = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  category: string;
  benefitType: string;
  benefitValue: number | string | null;
  applicationStart: string | null;
  applicationEnd: string | null;
};
type StudentScholarshipRecord = {
  id: number;
  status: string;
  scheme?: { name?: string; code?: string } | null;
  benefitPercent?: number | string | null;
  benefitAmount?: number | string | null;
  currency?: string | null;
};
type StudentScholarships = { applications: StudentScholarshipRecord[]; awards: StudentScholarshipRecord[] };
type Envelope<T> = { success: boolean; message: string; data: T };
const maxFileSize = 5 * 1024 * 1024;
const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
const inputClass = 'mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm';
const tabs: Array<{ id: Section; label: string; icon: typeof BookOpen }> = [
  { id: 'dashboard', label: 'Dashboard', icon: GraduationCap },
  { id: 'profile', label: 'My profile', icon: UserRound },
  { id: 'documents', label: 'My documents', icon: FileText },
  { id: 'scholarships', label: 'Scholarships', icon: Award },
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'attendance', label: 'Attendance', icon: BookOpen },
  { id: 'results', label: 'Results', icon: BookOpen },
  { id: 'timetable', label: 'Timetable', icon: BookOpen },
  { id: 'fees', label: 'Fees', icon: BookOpen },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'convocations', label: 'Convocations', icon: CalendarDays },
  { id: 'security', label: 'Change password', icon: KeyRound },
];

export default function StudentPortalApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.split('/')[2];
  const section: Section = currentPath === 'library' ? 'library'
    : currentPath === 'profile' ? 'profile'
      : currentPath === 'documents' ? 'documents'
        : currentPath === 'scholarships' ? 'scholarships'
        : currentPath === 'settings' ? 'security'
          : currentPath === 'courses' ? 'courses'
            : currentPath === 'attendance' ? 'attendance'
              : currentPath === 'results' ? 'results'
                : currentPath === 'timetable' ? 'timetable'
                  : currentPath === 'fees' ? 'fees'
                    : currentPath === 'convocations' ? 'convocations' : 'dashboard';
  const profile = useQuery({ queryKey: ['student-self-service'], queryFn: getStudentSelfService });
  const passwordChangeRequired = profile.data?.mustChangePassword === true;
  const visibleTabs = passwordChangeRequired ? tabs.filter((tab) => tab.id === 'security') : tabs;
  const selectedTab = tabs.find((tab) => tab.id === (passwordChangeRequired ? 'security' : section));

  useEffect(() => {
    if (passwordChangeRequired && section !== 'security') {
      navigate('/student/settings', { replace: true });
    }
  }, [navigate, passwordChangeRequired, section]);

  function navigateTo(target: Section) {
    const destinations: Record<Section, string> = {
      dashboard: '/student/dashboard',
      profile: '/student/profile',
      documents: '/student/documents',
      scholarships: '/student/scholarships',
      security: '/student/settings',
      courses: '/student/courses',
      attendance: '/student/attendance',
      results: '/student/results',
      timetable: '/student/timetable',
      fees: '/student/fees',
      library: '/student/library',
      convocations: '/student/convocations',
    };
    navigate(destinations[target]);
  }

  if (profile.isPending) {
    return <main role="status" className="p-6 text-sm text-slate-500">Loading your student account…</main>;
  }

  return <main className="space-y-5 p-4 sm:p-6 lg:p-8">
    <header className="rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-sky-200">Student portal</p>
      <h1 className="mt-1 text-2xl font-bold">{profile.data?.user.name ?? 'My campus account'}</h1>
      <p className="mt-1 text-sm text-slate-300">{selectedTab?.label ?? 'Dashboard'}</p>
    </header>

    {profile.isError && <ErrorBanner message={getApiErrorMessage(profile.error, 'Student profile is unavailable.')} />}
    {passwordChangeRequired && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Change your password to continue to the student portal.</p>}

    <nav aria-label="Student portal sections" className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
      {visibleTabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => navigateTo(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${selectedTab?.id === id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}><Icon className="size-4" />{label}</button>)}
    </nav>

    {passwordChangeRequired ? <section className="mx-auto max-w-3xl"><ChangePasswordForm role="student" onPasswordChanged={() => {
      void profile.refetch().then(({ data }) => {
        if (data?.mustChangePassword !== true) navigate('/student/dashboard', { replace: true });
      });
    }} /></section>
      : section === 'library' ? <MemberLibrarySelfService portalType="student" />
      : section === 'convocations' ? <StudentConvocationsPage />
      : section === 'profile' ? <StudentProfilePanel student={profile.data} />
        : section === 'documents' ? <StudentDocumentsPanel />
          : section === 'scholarships' ? <StudentScholarshipsPanel />
          : section === 'security' ? <section className="mx-auto max-w-3xl"><ChangePasswordForm role="student" /></section>
              : section === 'courses' ? <StudentRegistrationPanel />
                : ['attendance', 'results', 'timetable'].includes(section) ? <Unavailable title={selectedTab?.label ?? section} message="Available after registration endpoints are connected." />
              : section === 'fees' ? <StudentFinancePanel />
                : <StudentDashboard student={profile.data} loading={profile.isPending} />}
  </main>;
}

function StudentDashboard({ student, loading }: { student?: StudentSelfService; loading: boolean }) {
  if (loading) return <p className="rounded-xl border bg-white p-5 text-sm text-slate-500">Loading your student record…</p>;
  const status = student?.status?.status ?? 'Not assigned yet';
  return <section className="space-y-4">
    <div role="status" className={`rounded-xl border p-4 ${status === 'ACTIVE' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : status === 'Not assigned yet' ? 'border-slate-200 bg-white text-slate-700' : 'border-amber-300 bg-amber-50 text-amber-950'}`}>
      <p className="text-xs font-semibold uppercase tracking-wide">Student status</p><p className="mt-1 text-xl font-bold">{status.replace('_', ' ')}</p>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      <DashboardValue label="Programme" value={student?.programme ? `${student.programme.code} · ${student.programme.name}` : 'Not assigned yet'} />
      <DashboardValue label="Cohort" value={student?.cohort ? `${student.cohort.name}${student.cohort.intake ? ` · ${student.cohort.intake}` : ''}` : 'Not assigned yet'} />
      <DashboardValue label="Section" value={student?.section ? `${student.section.code} · ${student.section.name}` : 'Not assigned yet'} />
      <DashboardValue label="Curriculum version" value={student?.curriculumVersion ? `Version ${student.curriculumVersion.versionNumber} · ${student.curriculumVersion.status}` : 'Not assigned yet'} />
      <DashboardValue label="University email" value={student?.user.email ?? 'Not assigned yet'} />
    </div>
    {student?.status?.status === 'FROZEN' && <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">Your student status is frozen. Contact the appropriate university office if you need assistance.</p>}
  </section>;
}

function StudentProfilePanel({ student }: { student?: StudentSelfService }) {
  const client = useQueryClient();
  const [phone, setPhone] = useState<string>();
  const [address, setAddress] = useState<string>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => {
      if (!student) throw new Error('Student profile is not available.');
      return updateStudentSelfService({
        version: student.profile?.version ?? 0,
        phone: phone === undefined ? student.user.phone : phone.trim() || null,
        address: address === undefined ? student.profile?.address ?? null : address.trim() || null,
      });
    },
    onSuccess: async () => { setNotice('Profile updated.'); setError(''); await client.invalidateQueries({ queryKey: ['student-self-service'] }); },
    onError: async (cause) => {
      setError(getApiErrorMessage(cause, 'Profile could not be updated.'));
      if ('status' in cause && cause.status === 409) await client.invalidateQueries({ queryKey: ['student-self-service'] });
    },
  });
  return <section className="max-w-3xl space-y-4 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="text-lg font-bold">My profile</h2>
    <div className="grid gap-3 sm:grid-cols-2"><ReadOnlyField label="Name" value={student?.user.name} /><ReadOnlyField label="Email" value={student?.user.email} />
      <ReadOnlyField label="Programme" value={student?.programme ? `${student.programme.code} · ${student.programme.name}` : 'Not assigned yet'} />
      <ReadOnlyField label="Cohort" value={student?.cohort ? `${student.cohort.name}${student.cohort.intake ? ` · ${student.cohort.intake}` : ''}` : 'Not assigned yet'} />
      <ReadOnlyField label="Section" value={student?.section ? `${student.section.code} · ${student.section.name}` : 'Not assigned yet'} />
      <ReadOnlyField label="Curriculum version" value={student?.curriculumVersion ? `Version ${student.curriculumVersion.versionNumber} · ${student.curriculumVersion.status}` : 'Not assigned yet'} />
      <label className="text-xs font-semibold text-slate-600">Phone<input className={inputClass} value={phone ?? student?.user.phone ?? ''} onChange={(event) => setPhone(event.target.value)} /></label>
      <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Address<textarea className="mt-1 min-h-24 w-full rounded-lg border border-slate-200 p-3 text-sm" value={address ?? student?.profile?.address ?? ''} onChange={(event) => setAddress(event.target.value)} /></label>
    </div>
    {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}{error && <ErrorBanner message={error} />}
    <button type="button" disabled={!student || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{mutation.isPending ? 'Saving…' : 'Save profile'}</button>
  </section>;
}

function StudentDocumentsPanel() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['student-documents'], queryFn: getStudentDocuments });
  const [documentType, setDocumentType] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error('Choose a document to upload.');
      if (!allowedTypes.includes(file.type)) throw new Error('Only PDF, JPEG, and PNG documents are allowed.');
      if (file.size > maxFileSize) throw new Error('The selected file exceeds the 5 MB upload limit.');
      if (!documentType.trim()) throw new Error('Enter a document type.');
      return uploadStudentDocument(file, documentType.trim(), setProgress);
    },
    onSuccess: async () => { setFile(null); setDocumentType(''); setProgress(0); setError(''); await client.invalidateQueries({ queryKey: ['student-documents'] }); },
    onError: (cause) => setError(getApiErrorMessage(cause, 'Document upload failed.')),
  });
  async function download(document: StudentDocument) {
    try { await downloadStudentDocument(getStudentDocumentDownloadPath(document.id), document.originalName); }
    catch (cause) { setError(getApiErrorMessage(cause, 'Document download failed.')); }
  }
  return <section className="max-w-4xl space-y-4 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="text-lg font-bold">My documents</h2>
    {query.isError && <ErrorBanner message={getApiErrorMessage(query.error, 'Documents are unavailable.')} />}
    {query.isPending ? <p className="text-sm text-slate-500">Loading documents…</p> : query.data?.rows.length
      ? <div className="space-y-2">{query.data.rows.map((document) => <DocumentRow key={document.id} document={document} onDownload={() => void download(document)} />)}</div>
      : !query.isError && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No documents have been uploaded.</p>}
    <div className="grid gap-3 border-t pt-4 sm:grid-cols-2"><label className="text-xs font-semibold">Document type<input className={inputClass} value={documentType} onChange={(event) => setDocumentType(event.target.value)} /></label><FileUpload className="sm:col-span-2" ariaLabel="Student document" title="Upload student document" description="PDF, JPEG or PNG · Maximum 5 MB" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" selectedFiles={file ? [file] : []} onFilesAccepted={(files) => setFile(files[0] ?? null)} /></div>
    {mutation.isPending && <p role="status" className="text-xs text-slate-600">Uploading… {progress}%</p>}{error && <ErrorBanner message={error} />}
    <button type="button" disabled={!file || mutation.isPending} onClick={() => mutation.mutate()} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Upload document</button>
  </section>;
}

function StudentScholarshipsPanel() {
  const available = useQuery({
    queryKey: ['student-scholarships-available'],
    queryFn: async () => (await apiDataClient.get<Envelope<ScholarshipScheme[]>>(endpoints.student.availableScholarships)).data.data,
  });
  const mine = useQuery({
    queryKey: ['student-scholarships'],
    queryFn: async () => (await apiDataClient.get<Envelope<StudentScholarships>>(endpoints.student.myScholarships)).data.data,
  });
  return <section className="max-w-4xl space-y-5">
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold">Available scholarships</h2>
      {available.isError && <ErrorBanner message={getApiErrorMessage(available.error, 'Available scholarships could not be loaded.')} />}
      {available.isPending ? <p className="mt-3 text-sm text-slate-500">Loading scholarships…</p>
        : available.data?.length ? <div className="mt-3 divide-y">{available.data.map((scheme) => <article key={scheme.id} className="py-3">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{scheme.name}</h3><span className="text-xs text-slate-500">{scheme.category} · {scheme.benefitType}{scheme.benefitValue == null ? '' : ` ${scheme.benefitValue}`}</span></div>
          {scheme.description && <p className="mt-1 text-sm text-slate-600">{scheme.description}</p>}
          {(scheme.applicationStart || scheme.applicationEnd) && <p className="mt-1 text-xs text-slate-500">Application window: {scheme.applicationStart ?? 'Not specified'} – {scheme.applicationEnd ?? 'Not specified'}</p>}
        </article>)}</div>
          : <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No active scholarships are available.</p>}
    </div>
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold">My scholarship applications and awards</h2>
      {mine.isError && <ErrorBanner message={getApiErrorMessage(mine.error, 'Your scholarships could not be loaded.')} />}
      {mine.isPending ? <p className="mt-3 text-sm text-slate-500">Loading your scholarship records…</p>
        : !mine.isError && !mine.data?.applications.length && !mine.data?.awards.length
          ? <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No scholarship applications or awards are on record.</p>
          : <div className="mt-3 grid gap-4 md:grid-cols-2">
            <ScholarshipRecordList title="Applications" records={mine.data?.applications ?? []} />
            <ScholarshipRecordList title="Awards" records={mine.data?.awards ?? []} />
          </div>}
    </div>
  </section>;
}

function ScholarshipRecordList({ title, records }: { title: string; records: StudentScholarshipRecord[] }) {
  return <div><h3 className="text-sm font-semibold">{title}</h3>{records.length
    ? <ul className="mt-2 space-y-2">{records.map((record) => <li key={record.id} className="rounded-lg border border-slate-200 p-3">
      <p className="font-medium">{record.scheme?.name ?? record.scheme?.code ?? 'Scholarship record'}</p>
      <p className="mt-1 text-xs text-slate-600">Status: {record.status}</p>
      {record.benefitPercent != null && <p className="text-xs text-slate-600">Benefit: {record.benefitPercent}%</p>}
      {record.benefitAmount != null && <p className="text-xs text-slate-600">Amount: {record.benefitAmount} {record.currency ?? ''}</p>}
    </li>)}</ul>
    : <p className="mt-2 text-sm text-slate-500">No {title.toLowerCase()}.</p>}</div>;
}

function DocumentRow({ document, onDownload }: { document: StudentDocument; onDownload: () => void }) {
  return <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"><div><p className="text-sm font-semibold">{document.documentType}</p><p className="text-xs text-slate-500">{document.originalName} · {(document.sizeBytes / 1024).toFixed(0)} KB</p></div><button type="button" onClick={onDownload} className="rounded border px-3 py-2 text-xs font-semibold">Secure download</button></div>;
}

function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
  return <div className="rounded-lg bg-slate-50 p-3"><p className="text-[11px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 text-sm text-slate-800">{value || 'Not available yet'}</p></div>;
}

function DashboardValue({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-semibold text-slate-900">{value}</p></div>;
}

function Unavailable({ title, message }: { title: string; message: string }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-2 text-sm text-slate-600">{message} This area will show records only when the corresponding API is available.</p></section>;
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}
