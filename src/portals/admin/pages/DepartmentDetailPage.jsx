import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Building, GraduationCap, Layers, Pencil, User } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminDepartment, useDepartmentActivity } from '@/features/academic/queries';
import { PageHeader, Button, StatusBadge, Badge, Card, EmptyState } from '@/shared/ui';
import { DescriptionList } from '@/shared/ui/DescriptionList';
import { Tabs } from '@/shared/ui/Tabs';
import { Skeleton } from '@/shared/ui/States';
import { formatDateTime } from '@/shared/lib/format';

function OverviewTab({ dept }) {
  return (
    <div className="space-y-8">
      <DescriptionList items={[
        { label: 'Code', value: <span className="font-mono">{dept.code}</span> },
        { label: 'Faculty', value: <Link to={`/admin/academic/departments?faculty=${dept.facultyCode}`} className="text-brand-700 hover:underline">{dept.facultyCode}</Link> },
        { label: 'Status', value: <StatusBadge status={dept.status} /> },
        { label: 'HOD', value: dept.hodName },
        { label: 'Email', value: dept.email },
        { label: 'Phone', value: dept.phone },
        { label: 'Office room', value: dept.officeRoomLabel },
        { label: 'Public', value: dept.isPublic ? 'Yes' : 'No' },
        { label: 'Sort order', value: dept.sortOrder },
      ]} />
      {dept.summary && <div><h3 className="mb-1 text-sm font-semibold text-ink-600">Summary</h3><p className="text-ink-700">{dept.summary}</p></div>}
      {dept.description && <div><h3 className="mb-1 text-sm font-semibold text-ink-600">Description</h3><p className="whitespace-pre-line text-ink-700">{dept.description}</p></div>}
    </div>
  );
}

function ProgrammesTab({ programs }) {
  if (!programs?.length) return <EmptyState icon={GraduationCap} title="No programmes" description="This department has no programmes yet." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-200 text-left text-xs font-semibold text-ink-600"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Level</th><th className="px-4 py-3">Curriculum</th></tr></thead>
        <tbody className="divide-y divide-ink-100">
          {programs.map((p) => (
            <tr key={p.id} className="hover:bg-ink-25"><td className="px-4 py-3 font-mono text-ink-900">{p.code}</td><td className="px-4 py-3 font-medium text-ink-900">{p.name}</td><td className="px-4 py-3">{p.level}</td><td className="px-4 py-3">{p.activeCurriculum ?? <span className="text-ink-400">—</span>}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CoursesTab({ courses }) {
  if (!courses?.length) return <EmptyState icon={BookOpen} title="No courses" description="This department offers no courses yet." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-200 text-left text-xs font-semibold text-ink-600"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Curricula</th></tr></thead>
        <tbody className="divide-y divide-ink-100">
          {courses.map((c) => (
            <tr key={c.id} className="hover:bg-ink-25"><td className="px-4 py-3 font-mono text-ink-900">{c.code}</td><td className="px-4 py-3 font-medium text-ink-900">{c.name}</td><td className="px-4 py-3 text-right tabular-nums">{c.curriculaCount}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RoomsTab({ rooms }) {
  if (!rooms?.length) return <EmptyState icon={Building} title="No rooms owned" description="No rooms are assigned to this department." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-200 text-left text-xs font-semibold text-ink-600"><th className="px-4 py-3">Code</th><th className="px-4 py-3">Name</th><th className="px-4 py-3">Building</th><th className="px-4 py-3">Floor</th></tr></thead>
        <tbody className="divide-y divide-ink-100">
          {rooms.map((r) => (
            <tr key={r.id} className="hover:bg-ink-25"><td className="px-4 py-3 font-mono text-ink-900">{r.code}</td><td className="px-4 py-3 font-medium text-ink-900">{r.name}</td><td className="px-4 py-3">{r.buildingName}</td><td className="px-4 py-3">{r.floor}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActivityTab({ id }) {
  const { data: entries = [], isLoading } = useDepartmentActivity(id);
  if (isLoading) return <div className="space-y-4">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>;
  if (!entries.length) return <EmptyState icon={Layers} title="No activity" description="No changes have been recorded." />;
  return (
    <ol className="space-y-4">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-4 rounded-lg border border-ink-100 bg-ink-25 px-4 py-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-ink-500 shadow-xs"><User className="size-4" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-ink-900">{entry.actorName ?? 'System'} <span className="font-normal text-ink-500">{entry.action}</span></p>
            {entry.after && <pre className="mt-1 text-xs text-ink-500">{JSON.stringify(entry.after, null, 2)}</pre>}
            <time className="mt-1 block text-xs text-ink-400" dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function DepartmentDetailPage() {
  const { code } = useParams();
  const { data: dept, isLoading, error } = useAdminDepartment(code);
  useDocumentTitle(dept ? `${dept.code} — Department` : 'Department');
  const [tab, setTab] = useState('overview');

  if (isLoading) return <div className="space-y-6 p-8">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>;
  if (error) return <div className="p-8 text-center text-sm text-danger-700">{error.message}</div>;
  if (!dept) return null;

  const tabs = [
    { value: 'overview', label: 'Overview', content: <OverviewTab dept={dept} /> },
    { value: 'programmes', label: 'Programmes', count: dept.programs?.length ?? 0, content: <ProgrammesTab programs={dept.programs} /> },
    { value: 'courses', label: 'Courses', count: dept.courses?.length ?? 0, content: <CoursesTab courses={dept.courses} /> },
    { value: 'rooms', label: 'Rooms owned', count: dept.rooms?.length ?? 0, content: <RoomsTab rooms={dept.rooms} /> },
    { value: 'activity', label: 'Activity', content: <ActivityTab id={dept.id} /> },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Departments', to: '/admin/academic/departments' }, { label: dept.code }]}
        title={dept.name}
        badge={<StatusBadge status={dept.status} />}
        description={dept.summary}
        actions={<Link to={`/admin/academic/departments?search=${dept.code}`}><Button variant="secondary"><Pencil className="size-4" aria-hidden="true" />Edit</Button></Link>}
      />
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatMini label="Programmes" value={dept.programs?.length ?? 0} />
        <StatMini label="Courses" value={dept.courses?.length ?? 0} />
        <StatMini label="Rooms" value={dept.rooms?.length ?? 0} />
        <StatMini label="Faculty" value={dept.facultyCode} />
      </div>
      <div className="mt-8 rounded-xl border border-ink-200 bg-white p-6 shadow-sm">
        <Tabs value={tab} onValueChange={setTab} tabs={tabs} label="Department sections" />
      </div>
    </div>
  );
}

function StatMini({ label, value }) {
  return (
    <div className="rounded-lg border border-ink-200 bg-white px-4 py-3 shadow-sm">
      <p className="text-xs text-ink-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-ink-900">{value}</p>
    </div>
  );
}
