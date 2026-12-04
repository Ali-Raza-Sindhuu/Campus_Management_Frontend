import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, KeyRound, Library, UserRound } from 'lucide-react';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';
import { MemberLibrarySelfService } from '@/components/library/MemberLibrarySelfService';
import { getApiErrorMessage } from '@/services/apiErrors';
import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';
import { TeacherMarksEntry } from '@/modules/academic/assessment/AssessmentResultsWorkspace';

type TeacherMe = {
  user: { id: number; name: string; email: string; phone?: string | null; avatarUrl?: string | null; role?: string };
  mustChangePassword: boolean;
};
type ApiEnvelope<T> = { success: boolean; message: string; data: T };
type Section = 'profile' | 'sections' | 'attendance' | 'marks' | 'library' | 'security';

export default function TeacherPortalApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.split('/')[2];
  const activeSection: Section = currentPath === 'library' ? 'library'
    : currentPath === 'settings' ? 'security'
      : currentPath === 'attendance' ? 'attendance'
        : currentPath === 'marks-entry' || currentPath === 'marks' ? 'marks'
          : currentPath === 'sections' || currentPath === 'courses' ? 'sections' : 'profile';
  const teacher = useQuery({
    queryKey: ['teacher-me'],
    queryFn: async () => {
      const response = await apiDataClient.get<ApiEnvelope<TeacherMe>>(endpoints.auth.teacherMe);
      return response.data.data;
    },
  });
  const passwordChangeRequired = teacher.data?.mustChangePassword === true;
  const items: Array<{ id: Section; label: string; icon: typeof BookOpen }> = [
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'sections', label: 'Sections', icon: BookOpen },
    { id: 'attendance', label: 'Attendance', icon: BookOpen },
    { id: 'marks', label: 'Marks', icon: BookOpen },
    { id: 'library', label: 'Library', icon: Library },
    { id: 'security', label: 'Change password', icon: KeyRound },
  ];
  function navigateTo(section: Section) {
    const destinations: Record<Section, string> = {
      profile: '/teacher/profile',
      sections: '/teacher/sections',
      attendance: '/teacher/attendance',
      marks: '/teacher/marks-entry',
      library: '/teacher/library',
      security: '/teacher/settings',
    };
    navigate(destinations[section]);
  }
  useEffect(() => {
    if (passwordChangeRequired && activeSection !== 'security') {
      navigate('/teacher/settings', { replace: true });
    }
  }, [activeSection, navigate, passwordChangeRequired]);
  const visibleItems = passwordChangeRequired ? items.filter((item) => item.id === 'security') : items;
  const selected = items.find((item) => item.id === (passwordChangeRequired ? 'security' : activeSection));

  return <main className="space-y-5 p-4 sm:p-6 lg:p-8">
    <header className="rounded-2xl bg-slate-900 p-5 text-white sm:p-6"><p className="text-xs font-semibold uppercase tracking-widest text-sky-200">Teacher portal</p><h1 className="mt-1 text-2xl font-bold">{teacher.data?.user.name ?? 'My campus account'}</h1><p className="mt-1 text-sm text-slate-300">{selected?.label ?? 'Profile'}</p></header>
    {teacher.isError && <ErrorBanner message={getApiErrorMessage(teacher.error, 'Teacher account is unavailable.')} />}
    {passwordChangeRequired && <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Change your password to continue to the teacher portal.</p>}
    <nav aria-label="Teacher portal sections" className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">{visibleItems.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => navigateTo(id)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${selected?.id === id ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'}`}><Icon className="size-4" />{label}</button>)}</nav>
    {passwordChangeRequired ? <section className="mx-auto max-w-3xl"><ChangePasswordForm role="teacher" /></section>
      : activeSection === 'library' ? <MemberLibrarySelfService portalType="staff" />
      : activeSection === 'security' ? <section className="mx-auto max-w-3xl"><ChangePasswordForm role="teacher" /></section>
        : activeSection === 'profile' ? <TeacherProfile teacher={teacher.data} loading={teacher.isPending} />
          : activeSection === 'marks' ? <TeacherMarksEntry />
          : <Unavailable title={selected?.label ?? 'Teacher records'} />}
  </main>;
}

function TeacherProfile({ teacher, loading }: { teacher?: TeacherMe; loading: boolean }) {
  if (loading) return <p className="rounded-xl border bg-white p-5 text-sm text-slate-500">Loading teacher profile…</p>;
  if (!teacher) return null;
  return <section className="grid max-w-3xl gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
    <h2 className="text-lg font-bold sm:col-span-2">My profile</h2>
    <ProfileField label="Name" value={teacher.user.name} /><ProfileField label="Email" value={teacher.user.email} />
    <ProfileField label="Phone" value={teacher.user.phone} /><ProfileField label="Role" value={teacher.user.role ?? 'TEACHER'} />
  </section>;
}

function ProfileField({ label, value }: { label: string; value?: string | null }) {
  return <div className="rounded-lg bg-slate-50 p-3"><p className="text-[11px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 text-sm text-slate-800">{value || 'Not available yet'}</p></div>;
}

function Unavailable({ title }: { title: string }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-2 text-sm text-slate-600">Not connected yet. No sample {title.toLowerCase()} are shown.</p></section>;
}

function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="mt-0.5 size-4 shrink-0" />{message}</div>;
}
