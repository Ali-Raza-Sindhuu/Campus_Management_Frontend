import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarCheck2, Download, ShieldCheck } from 'lucide-react';
import { condone } from '@/features/registration/api';
import { useAttendanceBySection, useEligibility, useRegistrationMutation, useSectionAttendance } from '@/features/registration/queries';
import { EligibilityBadge, TermSelect, defaultTerm } from '@/features/registration/components/RegistrationUi';
import { useStudentLookups } from '@/features/students/queries';
import { StudentCell, Tile } from '@/features/students/components/StudentUi';
import { downloadCsv } from '@/features/students/csv';
import { hasPermission, useMe } from '@/features/identity/queries';
import { Button, Dialog, EmptyState, FilterSelect, PageHeader, Tabs, usePrompt } from '@/shared/ui';
import { DataTable, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';

const pct = (value) => (value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`);

/** A-244 Attendance & eligibility — docs/13 RG13 (percentage) and RG14 (75 % rule, condonation 70–74.9 %, SA). */
export default function RegistrationAttendancePage() {
  useDocumentTitle('Attendance & eligibility');
  const { data: me } = useMe();
  const lookups = useStudentLookups();
  const terms = lookups.data?.terms ?? [];
  const [picked, setPicked] = useState('');
  const termId = picked || defaultTerm(terms, 'current');
  const [tab, setTab] = useState('eligibility');
  const [filter, setFilter] = useState('');
  const [drill, setDrill] = useState(null);
  const sections = useAttendanceBySection(termId);
  const eligibility = useEligibility({ termId, ...(filter ? { eligibility: filter } : {}) });
  const all = useEligibility({ termId });
  const roster = useSectionAttendance(drill?.classSectionId);
  const doCondone = useRegistrationMutation(condone);
  const [ask, promptDialog] = usePrompt();
  const counts = all.data?.counts ?? {};
  const rules = all.data?.rules ?? { minPercent: 75, condonePercent: 5 };

  const askCondone = async (row) => {
    const values = await ask({ title: `Condone ${row.courseCode} for ${row.fullName}?`, description: `${pct(row.attendancePercent)} attendance. Once condoned the student may sit the final exam. This is recorded with your name.`, submitLabel: 'Condone',
      fields: [{ name: 'note', label: 'Reason (e.g. medical certificate verified)', type: 'textarea', required: true, helper: 'At least 10 characters.' }] });
    if (!values?.note) return;
    doCondone.mutate({ enrollmentId: row.enrollmentId, note: values.note.trim() }, { onSuccess: () => toast.success('Attendance condoned'), onError: (error) => toast.error(error.message) });
  };
  const exportCsv = () => downloadCsv(`eligibility-${terms.find((term) => String(term.id) === termId)?.code ?? termId}.csv`, [
    ['Registration no', 'Student', 'Batch', 'Course', 'Section', 'Sessions', 'Present', 'Late', 'Absent', 'Leave', 'Attendance %', 'Eligibility'],
    ...(eligibility.data?.rows ?? []).map((row) => [row.registrationNo, row.fullName, row.batchCode, row.courseCode, row.sectionCode, row.sessionsHeld, row.present, row.late, row.absent, row.leaveCount, row.attendancePercent ?? '', row.eligibility]),
  ]);

  return (
    <div>
      <PageHeader title="Attendance & eligibility" description={`Below ${rules.minPercent}% a student may not sit the final exam. From ${rules.minPercent - rules.condonePercent}% the Registrar may condone once with a reason; below that is short attendance (SA). Exams reads this list.`}
        actions={<TermSelect terms={terms} value={termId} onChange={setPicked} />} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Eligible" value={counts.eligible ?? '—'} foot={`${rules.minPercent}% or more`} icon={CalendarCheck2} />
        <Tile label="Condonable" value={counts.condonable ?? '—'} foot={`${rules.minPercent - rules.condonePercent}–${rules.minPercent}% · Registrar decides`} icon={ShieldCheck} tone={counts.condonable ? 'warn' : 'default'} />
        <Tile label="Short attendance (SA)" value={counts.short ?? '—'} foot="Barred from the final exam" icon={CalendarCheck2} tone={counts.short ? 'warn' : 'default'} />
        <Tile label="Condoned" value={counts.condoned ?? '—'} foot="Allowed by the Registrar" icon={ShieldCheck} />
      </div>
      <div className="mt-6">
        <Tabs value={tab} onValueChange={setTab} label="Attendance views" tabs={[{ value: 'eligibility', label: 'Exam eligibility' }, { value: 'sections', label: 'By section' }]} />
        {tab === 'eligibility' ? (
          <TableCard>
            <TableToolbar actions={<div className="flex items-center gap-2">
              <FilterSelect label="Show" value={filter} onChange={setFilter} allLabel="Everyone" options={[{ value: 'condonable', label: 'Condonable' }, { value: 'short', label: 'Short attendance' }, { value: 'condoned', label: 'Condoned' }, { value: 'eligible', label: 'Eligible' }]} />
              <Button variant="secondary" size="sm" onClick={exportCsv} disabled={!eligibility.data?.rows?.length}><Download className="size-4" />Export CSV</Button>
            </div>} />
            <DataTable caption="Exam eligibility" rows={eligibility.data?.rows ?? []} loading={eligibility.isLoading} error={eligibility.error} onRetry={eligibility.refetch} paginate defaultPageSize={25} rowKey="enrollmentId"
              columns={[
                { key: 'fullName', header: 'Student', cell: (row) => <StudentCell id={row.studentId} name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
                { key: 'courseCode', header: 'Course', cell: (row) => <span className="text-[12.5px]"><span className="font-mono font-semibold">{row.courseCode}</span> · Sec {row.sectionCode}<span className="block max-w-56 truncate text-ink-500">{row.courseTitle}</span></span> },
                { key: 'sessionsHeld', header: 'Sessions', align: 'right', cell: (row) => <span className="tabular-nums text-[12.5px]">{row.present + row.late}/{row.sessionsHeld - row.leaveCount}{row.leaveCount ? <span className="block text-ink-500">{row.leaveCount} leave</span> : null}</span> },
                { key: 'attendancePercent', header: 'Attendance', align: 'right', cell: (row) => <span className={cn('tabular-nums font-semibold', row.eligibility === 'short' ? 'text-danger-700' : row.eligibility === 'condonable' ? 'text-warning-700' : 'text-ink-900')}>{pct(row.attendancePercent)}</span> },
                { key: 'eligibility', header: 'Eligibility', cell: (row) => <span><EligibilityBadge value={row.eligibility} />{row.condoneNote && <span className="block max-w-56 truncate text-[11.5px] text-ink-500" title={row.condoneNote}>{row.condonedByUsername} · {formatDate(row.condonedAt)}</span>}</span> },
              ]}
              rowActions={(row) => row.eligibility === 'condonable' && hasPermission(me, 'registration.attendance.approve') && [{ label: 'Condone', icon: ShieldCheck, onSelect: () => askCondone(row) }]}
              empty={<EmptyState icon={CalendarCheck2} title="No registered students" description="Attendance appears once sessions are submitted by instructors." />} />
          </TableCard>
        ) : (
          <TableCard>
            <DataTable caption="Attendance by section" rows={sections.data ?? []} loading={sections.isLoading} error={sections.error} onRetry={sections.refetch} paginate defaultPageSize={25} rowKey="classSectionId" onRowClick={setDrill}
              columns={[
                { key: 'courseCode', header: 'Section', cell: (row) => <span className="text-[12.5px]"><span className="font-mono font-semibold">{row.courseCode}</span> · Sec {row.sectionCode} <span className="text-ink-500">· {row.batchCode ?? 'Open'}</span><span className="block max-w-60 truncate text-ink-500">{row.courseTitle}</span></span> },
                { key: 'instructorName', header: 'Instructor', priority: 1, cell: (row) => row.instructorName ?? '—' },
                { key: 'sessionsHeld', header: 'Sessions held', align: 'right', cell: (row) => row.sessionsHeld },
                { key: 'enrolledStudents', header: 'Students', align: 'right', cell: (row) => row.enrolledStudents },
                { key: 'averageAttendance', header: 'Average', align: 'right', cell: (row) => pct(row.averageAttendance) },
                { key: 'belowCount', header: `Below ${rules.minPercent}%`, align: 'right', cell: (row) => (row.belowCount ? <span className="font-semibold text-danger-700">{row.belowCount}</span> : <span className="text-ink-400">0</span>) },
                { key: 'lastMarked', header: 'Last marked', priority: 1, cell: (row) => <span className="text-[12.5px]">{formatDate(row.lastMarked)}</span> },
              ]}
              empty={<EmptyState icon={CalendarCheck2} title="No sections" description="Open sections of this term appear here." />} />
          </TableCard>
        )}
      </div>
      <Dialog open={Boolean(drill)} onOpenChange={(open) => !open && setDrill(null)} title={drill ? `${drill.courseCode} · Section ${drill.sectionCode}` : ''} description={drill ? `${drill.sessionsHeld} sessions held · ${drill.instructorName ?? 'Instructor TBA'}` : ''} className="max-w-2xl">
        <ul className="max-h-[60vh] divide-y divide-ink-100 overflow-y-auto">
          {(roster.data ?? []).map((row) => (
            <li key={row.enrollmentId} className="flex items-center justify-between gap-3 py-2 text-[13px]">
              <span>{row.fullName} <span className="font-mono text-[12px] text-ink-500">{row.registrationNo}</span></span>
              <span className="flex items-center gap-3"><span className="tabular-nums">{pct(row.attendancePercent)}</span><EligibilityBadge value={row.eligibility} /></span>
            </li>
          ))}
          {roster.isLoading && <li className="py-3 text-[13px] text-ink-500">Loading…</li>}
        </ul>
      </Dialog>
      {promptDialog}
    </div>
  );
}
