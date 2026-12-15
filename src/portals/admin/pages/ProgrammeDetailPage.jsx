import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, BookOpen, GraduationCap, Layers, Users } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminProgram, useProgramActivity, useProgramMutations } from '@/features/academic/queries';
import { PageHeader, Button, StatusBadge, Skeleton, ErrorState } from '@/shared/ui';
import { Tabs } from '@/shared/ui/Tabs';
import { DescriptionList } from '@/shared/ui/DescriptionList';
import { formatNumber, humanize, formatDateTime } from '@/shared/lib/format';

function OverviewTab({ program }) {
  const items = [
    { label: 'Department', value: `${program.departmentName} (${program.departmentCode})` },
    { label: 'Faculty', value: `${program.facultyName} (${program.facultyCode})` },
    { label: 'Degree level', value: program.levelName },
    { label: 'Mode', value: humanize(program.mode) },
    { label: 'Duration', value: `${program.durationYears} years / ${program.totalSemesters} semesters` },
    { label: 'Total credit hours', value: program.totalCreditHours },
    { label: 'Min CGPA for graduation', value: program.minCgpaGraduation },
    { label: 'Public on website', value: program.isPublic ? 'Yes' : 'No' },
    { label: 'Admission', value: program.admissionOpen ? 'Open' : 'Closed' },
  ];
  return (
    <div className="space-y-6">
      <DescriptionList items={items} />
      {program.summary && <div><h3 className="text-sm font-semibold text-ink-700">Summary</h3><p className="mt-1 text-sm text-ink-600">{program.summary}</p></div>}
      {program.description && <div><h3 className="text-sm font-semibold text-ink-700">Description</h3><p className="mt-1 whitespace-pre-wrap text-sm text-ink-600">{program.description}</p></div>}
    </div>
  );
}

function PlosTab({ plos }) {
  if (!plos?.length) return <p className="py-8 text-center text-sm text-ink-500">No learning outcomes defined yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-200 text-left"><th className="px-4 py-3 font-semibold text-ink-700">Code</th><th className="px-4 py-3 font-semibold text-ink-700">Statement</th></tr></thead>
        <tbody>
          {plos.map((plo) => (
            <tr key={plo.code} className="border-b border-ink-100 last:border-0"><td className="px-4 py-3 font-mono text-ink-900">{plo.code}</td><td className="px-4 py-3 text-ink-600">{plo.statement}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CurriculaTab({ curricula }) {
  if (!curricula?.length) return <p className="py-8 text-center text-sm text-ink-500">No curricula created yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-200 text-left">
          <th className="px-4 py-3 font-semibold text-ink-700">Code</th><th className="px-4 py-3 font-semibold text-ink-700">Name</th>
          <th className="px-4 py-3 font-semibold text-ink-700">From batch</th><th className="px-4 py-3 text-right font-semibold text-ink-700">Credits</th>
          <th className="px-4 py-3 text-right font-semibold text-ink-700">Courses</th><th className="px-4 py-3 font-semibold text-ink-700">Status</th>
        </tr></thead>
        <tbody>
          {curricula.map((c) => (
            <tr key={c.id} className="border-b border-ink-100 last:border-0">
              <td className="px-4 py-3 font-mono font-semibold text-ink-900">{c.code}</td>
              <td className="px-4 py-3 text-ink-700">{c.name}</td>
              <td className="px-4 py-3 text-ink-600">{c.effectiveFromBatchYear}</td>
              <td className="px-4 py-3 text-right tabular-nums text-ink-600">{c.totalCreditHours}</td>
              <td className="px-4 py-3 text-right tabular-nums text-ink-600">{c.courseCount}</td>
              <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BatchesTab({ batches }) {
  if (!batches?.length) return <p className="py-8 text-center text-sm text-ink-500">No batches created yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-200 text-left">
          <th className="px-4 py-3 font-semibold text-ink-700">Code</th><th className="px-4 py-3 font-semibold text-ink-700">Name</th>
          <th className="px-4 py-3 font-semibold text-ink-700">Curriculum</th><th className="px-4 py-3 font-semibold text-ink-700">Intake</th>
          <th className="px-4 py-3 text-right font-semibold text-ink-700">Sections</th><th className="px-4 py-3 font-semibold text-ink-700">Status</th>
        </tr></thead>
        <tbody>
          {batches.map((b) => (
            <tr key={b.id} className="border-b border-ink-100 last:border-0">
              <td className="px-4 py-3 font-mono font-semibold text-ink-900">{b.code}</td>
              <td className="px-4 py-3 text-ink-700">{b.name}</td>
              <td className="px-4 py-3 font-mono text-ink-600">{b.curriculumCode || '—'}</td>
              <td className="px-4 py-3 text-ink-600">{b.intakeTerm || '—'}</td>
              <td className="px-4 py-3 text-right tabular-nums text-ink-600">{b.sectionCount}</td>
              <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ActivityTab({ programId }) {
  const { data: entries, isLoading } = useProgramActivity(programId);
  if (isLoading) return <Skeleton className="h-40" />;
  if (!entries?.length) return <p className="py-8 text-center text-sm text-ink-500">No activity yet.</p>;
  return (
    <ul className="space-y-3">
      {entries.map((entry) => (
        <li key={entry.id} className="flex gap-3">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ink-300" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm text-ink-700"><span className="font-medium text-ink-900">{entry.actor ?? 'System'}</span> {humanize(entry.action)}</p>
            <p className="text-xs text-ink-400">{formatDateTime(entry.createdAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function ProgrammeDetailPage() {
  const { id } = useParams();
  const { data: program, isLoading, isError, error, refetch } = useAdminProgram(id);
  const mutations = useProgramMutations();
  useDocumentTitle(program ? `${program.code} — Programmes` : 'Programme — Admin');

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-16 rounded-xl" /><Skeleton className="h-64 rounded-xl" /></div>;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  if (!program) return <ErrorState error={{ message: 'Programme not found' }} />;

  const handleStatus = async (action) => {
    try {
      const fn = action === 'activate' ? mutations.activate : action === 'suspend' ? mutations.suspend : mutations.discontinue;
      await fn.mutateAsync(program.id);
      toast.success(`${program.code} ${action}d`);
    } catch (err) { toast.error(err.message); }
  };

  const kpis = [
    { icon: Layers, label: 'Curricula', value: program.curriculaCount },
    { icon: Users, label: 'Batches', value: program.batchCount },
    { icon: BookOpen, label: 'PLOs', value: program.plos?.length ?? 0 },
  ];

  const tabs = [
    { value: 'overview', label: 'Overview', content: <OverviewTab program={program} /> },
    { value: 'curricula', label: 'Curricula', count: program.curriculaCount, content: <CurriculaTab curricula={program.curricula} /> },
    { value: 'batches', label: 'Batches', count: program.batchCount, content: <BatchesTab batches={program.batches} /> },
    { value: 'plos', label: 'PLOs', count: program.plos?.length, content: <PlosTab plos={program.plos} /> },
    { value: 'activity', label: 'Activity', content: <ActivityTab programId={program.id} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Programmes', to: '/admin/academic/programs' }, { label: program.code }]}
        title={program.name}
        description={`${program.code} · ${program.levelName} · ${humanize(program.mode)}`}
        actions={
          <div className="flex gap-2">
            {program.status !== 'active' && <Button variant="secondary" onClick={() => handleStatus('activate')}>Activate</Button>}
            {program.status === 'active' && <Button variant="secondary" onClick={() => handleStatus('suspend')}>Suspend</Button>}
            <Link to="/admin/academic/programs"><Button variant="secondary"><ArrowLeft className="size-4" />Back</Button></Link>
          </div>
        }
      />

      <div className="flex items-center gap-2">
        <StatusBadge status={program.status} />
        {program.admissionOpen && <span className="rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-semibold text-success-700">Admission open</span>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {kpis.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-4 rounded-xl border border-ink-200 bg-white px-5 py-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-ink-50 text-ink-500"><Icon className="size-5" /></span>
            <div><p className="text-xs text-ink-500">{label}</p><p className="font-display text-xl font-semibold text-ink-900">{formatNumber(value)}</p></div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-ink-200 bg-white shadow-sm">
        <Tabs tabs={tabs} defaultValue="overview" />
      </div>
    </div>
  );
}
