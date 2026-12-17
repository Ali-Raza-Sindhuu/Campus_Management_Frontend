import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronDown, Plus } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useStructureTree } from '@/features/academic/queries';
import { Button, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { SearchInput } from '@/shared/ui/DataTable';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';

/**
 * A-211 Hierarchy (docs/13 §4) — the whole academic structure on one page:
 *   Faculty ─┬─ Department ─┬─ Programme (level · status · students)
 *            │              └─ …
 *            └─ …
 * Read-only map for orientation and presentations; every node links to the page where it is edited.
 * The right rail lists data checks (missing dean/HOD, departments with no programme, drafts).
 */

const plural = (count, one, many = `${one}s`) => `${formatNumber(count)} ${count === 1 ? one : many}`;
const STATUS_DOT = { active: 'bg-success-700', inactive: 'bg-ink-300', draft: 'bg-warning-700', suspended: 'bg-danger-700', discontinued: 'bg-ink-400' };

function Dot({ status }) {
  return <span className={cn('inline-block size-1.5 shrink-0 rounded-full', STATUS_DOT[status] ?? 'bg-ink-300')} aria-hidden="true" />;
}

function ProgramChip({ program }) {
  return (
    <Link to={`/admin/academic/programs/${program.id}`} title={`${program.name} · ${program.status}`}
      className={cn(
        'group inline-flex items-center gap-2 rounded-lg border bg-white px-2.5 py-1.5 text-[12.5px] transition hover:border-brand-600 hover:shadow-xs focus-visible:shadow-focus focus-visible:outline-none',
        program.status === 'active' ? 'border-ink-200' : 'border-dashed border-ink-300',
      )}>
      <Dot status={program.status} />
      <span className="font-semibold tracking-wide text-ink-900 group-hover:text-brand-700">{program.code}</span>
      <span className="rounded bg-ink-100 px-1.5 text-[11px] font-medium text-ink-600">{program.levelCode}</span>
      {program.studentCount > 0 && <span className="tabular-nums text-ink-500">{formatNumber(program.studentCount)}</span>}
    </Link>
  );
}

function DepartmentRow({ department }) {
  return (
    <li className="relative pl-6 before:absolute before:top-0 before:bottom-0 before:left-2 before:w-px before:bg-ink-200 last:before:bottom-auto last:before:h-[22px]">
      <span className="absolute top-[22px] left-2 h-px w-3 bg-ink-200" aria-hidden="true" />
      <div className="flex flex-col gap-2 rounded-xl px-3 py-2.5 transition hover:bg-ink-50 lg:flex-row lg:items-start lg:gap-6">
        <div className="min-w-0 lg:w-[300px] lg:shrink-0">
          <div className="flex items-center gap-2">
            <Dot status={department.status} />
            <Link to={`/admin/academic/departments/${department.code}`} className="truncate text-[13.5px] font-medium text-ink-900 hover:text-brand-700 hover:underline">
              {department.name}
            </Link>
          </div>
          <p className="mt-0.5 truncate pl-3.5 text-xs text-ink-500">
            {department.code} · {department.hodName ? `HOD ${department.hodName}` : <span className="text-warning-700">no HOD recorded</span>} · {plural(department.courseCount, 'course')}
          </p>
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5 pl-3.5 lg:pl-0">
          {department.programs.length
            ? department.programs.map((program) => <ProgramChip key={program.id} program={program} />)
            : <span className="py-1.5 text-xs text-ink-400">No programmes</span>}
        </div>
      </div>
    </li>
  );
}

function FacultyCard({ faculty, open, onToggle }) {
  const programCount = faculty.departments.reduce((sum, department) => sum + department.programs.length, 0);
  return (
    <section className="rounded-2xl border border-ink-200 bg-white shadow-xs">
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left transition hover:bg-ink-50/60 focus-visible:shadow-focus focus-visible:outline-none">
        <span className="flex h-9 min-w-12 items-center justify-center rounded-lg bg-brand-50 px-2 text-[12px] font-bold tracking-wide text-brand-700">{faculty.code}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold text-ink-900">{faculty.name}</h2>
            {faculty.status !== 'active' && <StatusBadge status={faculty.status} />}
          </div>
          <p className="truncate text-[12.5px] text-ink-500">
            {faculty.deanName ? `Dean ${faculty.deanName}` : 'No dean recorded'} · {plural(faculty.departments.length, 'department')} · {plural(programCount, 'programme')}
          </p>
        </div>
        <ChevronDown className={cn('size-4 shrink-0 text-ink-400 transition-transform', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <div className="border-t border-ink-100 px-4 pt-3 pb-4">
          {faculty.departments.length
            ? <ul>{faculty.departments.map((department) => <DepartmentRow key={department.id} department={department} />)}</ul>
            : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-ink-300 px-4 py-3 text-[13px] text-ink-500">
                No departments yet.
                <Link to={`/admin/academic/departments?faculty=${faculty.code}`}><Button size="sm" variant="secondary"><Plus className="size-3.5" aria-hidden="true" />Add department</Button></Link>
              </div>
            )}
        </div>
      )}
    </section>
  );
}

function matches(text, term) {
  return text?.toLowerCase().includes(term);
}

/** Keeps a faculty if it, one of its departments, or one of their programmes matches; prunes the rest. */
function filterTree(faculties, term, hideInactive) {
  return faculties.map((faculty) => {
    const facultyHit = !term || matches(faculty.code, term) || matches(faculty.name, term) || matches(faculty.deanName, term);
    const departments = faculty.departments
      .filter((department) => !hideInactive || department.status === 'active')
      .map((department) => {
        const programs = department.programs.filter((program) => !hideInactive || ['active', 'draft'].includes(program.status));
        const departmentHit = facultyHit || matches(department.code, term) || matches(department.name, term) || matches(department.hodName, term);
        const hitPrograms = departmentHit ? programs : programs.filter((program) => matches(program.code, term) || matches(program.name, term));
        return (departmentHit || hitPrograms.length) ? { ...department, programs: hitPrograms } : null;
      })
      .filter(Boolean);
    if (hideInactive && faculty.status !== 'active') return null;
    return (facultyHit || departments.length) ? { ...faculty, departments } : null;
  }).filter(Boolean);
}

export default function StructureMapPage() {
  useDocumentTitle('Hierarchy — Academics');
  const { data, isLoading, error, refetch } = useStructureTree();
  const [search, setSearch] = useState('');
  const [hideInactive, setHideInactive] = useState(false);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const term = search.trim().toLowerCase();
  const faculties = useMemo(() => filterTree(data?.faculties ?? [], term, hideInactive), [data, term, hideInactive]);

  const toggle = (id) => setCollapsed((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const allOpen = collapsed.size === 0;

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  const totals = data?.totals;
  const facts = totals ? [
    { label: 'Faculties', value: totals.faculties, sub: `${totals.activeFaculties} active`, to: '/admin/academic/faculties' },
    { label: 'Departments', value: totals.departments, sub: `${totals.activeDepartments} active`, to: '/admin/academic/departments' },
    { label: 'Programmes', value: totals.programs, sub: `${totals.activePrograms} active`, to: '/admin/academic/programs' },
    { label: 'Students', value: totals.students, sub: 'enrolled in these programmes' },
  ] : [];

  return (
    <div>
      <PageHeader
        title="Hierarchy"
        description="Faculty → department → programme. Click any node to open it."
        actions={<Button variant="secondary" onClick={() => setCollapsed(allOpen ? new Set((data?.faculties ?? []).map((faculty) => faculty.id)) : new Set())}>{allOpen ? 'Collapse all' : 'Expand all'}</Button>}
      />

      <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-xs lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }, (_, index) => <div key={index} className="p-5"><Skeleton className="h-12" /></div>)
          : facts.map((fact, index) => {
            const body = (
              <>
                <dt className="text-[12.5px] text-ink-500">{fact.label}</dt>
                <dd className="mt-1 font-display text-[26px] font-semibold leading-none tabular-nums text-ink-900">{formatNumber(fact.value)}</dd>
                <dd className="mt-1.5 text-xs text-ink-500">{fact.sub}</dd>
              </>
            );
            const className = cn('block p-5', index > 0 && 'border-ink-100 lg:border-l', index % 2 === 1 && 'border-l', index >= 2 && 'border-t lg:border-t-0');
            return fact.to
              ? <Link key={fact.label} to={fact.to} className={cn(className, 'transition hover:bg-ink-50')}>{body}</Link>
              : <div key={fact.label} className={className}>{body}</div>;
          })}
      </dl>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <SearchInput value={search} onChange={setSearch} placeholder="Find a faculty, department or programme…" />
            <label className="inline-flex items-center gap-2 text-[13px] text-ink-700">
              <input type="checkbox" checked={hideInactive} onChange={(event) => setHideInactive(event.target.checked)} className="size-4 rounded border-ink-300 accent-brand-600" />
              Hide inactive, suspended and discontinued
            </label>
          </div>
          {isLoading && Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-20 rounded-2xl" />)}
          {!isLoading && faculties.length === 0 && (
            <EmptyState title={term ? `Nothing matches “${search}”` : 'No faculties yet'} description={term ? 'Try a code such as CS or BSCS.' : 'Start with Faculties, then add departments and programmes.'}
              action={!term && <Link to="/admin/academic/faculties"><Button><Plus className="size-4" aria-hidden="true" />Add faculty</Button></Link>} />
          )}
          {faculties.map((faculty) => (
            <FacultyCard key={faculty.id} faculty={faculty} open={Boolean(term) || !collapsed.has(faculty.id)} onToggle={() => toggle(faculty.id)} />
          ))}
        </div>

        <aside className="space-y-4 xl:sticky xl:top-[calc(var(--app-chrome-h,64px)+16px)] xl:self-start">
          <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
            <h2 className="text-[15px] font-semibold text-ink-900">Data checks</h2>
            <p className="mt-0.5 text-xs text-ink-500">Gaps to close before the term is planned.</p>
            {isLoading ? <Skeleton className="mt-4 h-24" /> : data.issues.length === 0
              ? <p className="mt-4 text-[13px] text-success-700">Everything is in place.</p>
              : (
                <ul className="mt-3 max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {data.issues.map((issue) => (
                    <li key={`${issue.code}-${issue.message}`} className="flex gap-2 text-[13px] text-ink-700">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning-700" aria-hidden="true" />
                      <button type="button" onClick={() => setSearch(issue.code)} className="text-left hover:text-brand-700 hover:underline">{issue.message}</button>
                    </li>
                  ))}
                </ul>
              )}
          </section>
          <section className="rounded-2xl border border-ink-200 bg-white p-5 shadow-xs">
            <h2 className="text-[15px] font-semibold text-ink-900">Legend</h2>
            <ul className="mt-3 space-y-2 text-[13px] text-ink-700">
              {[['active', 'Active'], ['draft', 'Draft — not live yet'], ['suspended', 'Suspended — no new intake'], ['inactive', 'Inactive / discontinued']].map(([status, label]) => (
                <li key={status} className="flex items-center gap-2"><Dot status={status} />{label}</li>
              ))}
              <li className="flex items-center gap-2 pt-1 text-xs text-ink-500">Dashed chip = programme not active · number = enrolled students</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
