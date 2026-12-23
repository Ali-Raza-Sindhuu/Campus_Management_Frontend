import { useMemo, useState } from 'react';
import { Printer, ShieldAlert, ShieldCheck, UserX, Wallet } from 'lucide-react';
import { useExamEligibility, useExamTerms } from '@/features/exams/queries';
import { CourseCell, ExamTermSelect, PersonCell, useDefaultExamTerm } from '@/features/exams/components/ExamUi';
import { Tile } from '@/features/students/components/StudentUi';
import { Badge, Button, EmptyState, FilterSelect, PageHeader } from '@/shared/ui';
import { DataTable, SearchInput, TableCard, TableToolbar } from '@/shared/ui/DataTable';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

const STATUS = [{ value: 'attendance', label: 'Barred: attendance' }, { value: 'hold', label: 'Barred: hold' }, { value: 'allowed', label: 'Allowed' }];

/** A-508 Exam eligibility — docs/13 §9.0 EX2, EX3: who may sit the finals, who is barred and why, slips for a batch. */
export default function ExamEligibilityPage() {
  useDocumentTitle('Exam eligibility');
  const terms = useExamTerms();
  const [termId, setTermId] = useDefaultExamTerm(terms.data ?? []);
  const query = useExamEligibility({ termId });
  const [filters, setFilters] = useState({ search: '', batch: '', status: '' });
  const set = (patch) => setFilters((value) => ({ ...value, ...patch }));
  const all = query.data?.rows ?? [];
  const batches = useMemo(() => [...new Set(all.map((row) => row.batchCode).filter(Boolean))].sort(), [all]);
  const text = filters.search.trim().toLowerCase();
  const rows = all.filter((row) => (!filters.batch || row.batchCode === filters.batch)
    && (!filters.status || (filters.status === 'allowed' ? row.allowed : row.barredBy === filters.status))
    && (!text || `${row.fullName} ${row.registrationNo} ${row.courseCode} ${row.courseTitle}`.toLowerCase().includes(text)))
    .sort((a, b) => Number(a.allowed) - Number(b.allowed));
  const counts = query.data?.counts ?? {};
  const rules = query.data?.rules;
  const chips = [['batch', `Batch: ${filters.batch}`], ['status', STATUS.find((row) => row.value === filters.status)?.label]].filter(([key]) => filters[key]).map(([key, label]) => ({ key, label, onRemove: () => set({ [key]: '' }) }));
  const clear = () => setFilters({ search: '', batch: '', status: '' });
  return (
    <div>
      <PageHeader title="Exam eligibility" description="Every registered course is checked for attendance and holds. A barred student gets no seat and sees the reason on the roll-number slip."
        actions={<>
          <ExamTermSelect terms={terms.data ?? []} value={termId} onChange={setTermId} />
          <Button asChild={Boolean(filters.batch)} disabled={!filters.batch} title={filters.batch ? undefined : 'Choose a batch first'}>
            {filters.batch ? <a href={`/print/slips?termId=${termId}&batchCode=${encodeURIComponent(filters.batch)}`} target="_blank" rel="noreferrer"><Printer className="size-4" />Print slips · {filters.batch}</a> : <><Printer className="size-4" />Print slips</>}
          </Button>
        </>} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Registered courses" value={counts.enrolments ?? '—'} foot="Student and course pairs" icon={ShieldCheck} />
        <Tile label="Allowed" value={counts.allowed ?? '—'} foot="May sit the final" icon={ShieldCheck} />
        <Tile label="Barred by attendance" value={counts.attendance ?? '—'} foot={rules ? `Below ${rules.minPercent}% and not condoned` : ' '} icon={UserX} tone={counts.attendance ? 'warn' : 'default'} />
        <Tile label="Barred by a hold" value={counts.hold ?? '—'} foot="Clears when the office lifts the hold" icon={Wallet} tone={counts.hold ? 'warn' : 'default'} />
      </div>
      <TableCard className="mt-6">
        <TableToolbar chips={chips} onClearAll={clear} actions={<div className="flex flex-wrap items-center gap-2">
          <FilterSelect label="Batch" value={filters.batch} onChange={(batch) => set({ batch })} options={batches.map((value) => ({ value, label: value }))} />
          <FilterSelect label="Status" value={filters.status} onChange={(status) => set({ status })} options={STATUS} /></div>}>
          <SearchInput value={filters.search} onChange={(search) => set({ search })} placeholder="Student, reg no or course…" />
        </TableToolbar>
        <DataTable key={`${termId}-${filters.batch}-${filters.status}-${text}`} caption="Exam eligibility" rowKey="enrollmentId" rows={rows} loading={query.isLoading} error={query.error} onRetry={query.refetch} paginate defaultPageSize={25} filtered={chips.length > 0 || Boolean(text)} onClearFilters={clear}
          columns={[
            { key: 'fullName', header: 'Student', priority: 1, cell: (row) => <PersonCell name={row.fullName} registrationNo={row.registrationNo} hint={row.batchCode} /> },
            { key: 'courseCode', header: 'Course', cell: (row) => <CourseCell code={row.courseCode} title={row.courseTitle} section={row.sectionCode} /> },
            { key: 'attendancePercent', header: 'Attendance', align: 'right', cell: (row) => <span className="tabular-nums">{row.attendancePercent === null || row.attendancePercent === undefined ? 'Not marked' : `${row.attendancePercent}%`}</span> },
            { key: 'allowed', header: 'Final exam', priority: 1, cell: (row) => (row.allowed ? <Badge intent="success" dot>Allowed</Badge> : <Badge intent="danger" dot>Barred</Badge>) },
            { key: 'reasons', header: 'Reason', cell: (row) => <span className="text-[12.5px] text-ink-600">{row.reasons.join('; ') || (row.eligibility === 'condoned' ? 'Attendance condoned' : '—')}</span> },
          ]}
          empty={<EmptyState icon={ShieldAlert} title="No registered courses" description="Nobody is registered in this term." />} />
      </TableCard>
    </div>
  );
}
