import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, ArrowLeft, CheckCircle2, CircleAlert, Copy, GitCompare, GripVertical, MessageSquareWarning, Plus, Save, Trash2 } from 'lucide-react';
import { usePermission } from '@/shared/lib/permission';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminCurriculum, useCurriculumCompare, useCurriculumMutations, useCurriculumVersions, useCourseLookup } from '@/features/academic/queries';
import { AsyncSelect, Button, Dialog, PageHeader, Select, StatusBadge, usePrompt } from '@/shared/ui';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input } from '@/shared/ui/Field';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';

/*
 * A-208 Curriculum builder (docs/13 §4.1). One column per semester; drag a course card to move it, click it to edit it
 * in the side panel. Credits follow rule C4: a course inside an elective group is an option and adds nothing — the
 * group's minimum credits are counted once. The server's checks (C4–C8 + HEC framework) refresh on every save.
 */

const CATEGORIES = [
  { value: 'core', label: 'Core' },
  { value: 'major_elective', label: 'Major elective' },
  { value: 'gen_ed', label: 'General education' },
  { value: 'interdisciplinary', label: 'Interdisciplinary' },
];
const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((item) => [item.value, item.label]));
const STEPS = ['draft', 'submitted', 'approved', 'active', 'retired'];
const STEP_LABEL = { draft: 'Draft', submitted: 'Submitted', approved: 'Approved', active: 'Active', retired: 'Retired' };
const ACTION = {
  submit: { label: 'Submit for approval', variant: 'primary', can: 'academic.curricula.update' },
  approve: { label: 'Approve', variant: 'primary', can: 'academic.curricula.approve' },
  return: { label: 'Return to draft', variant: 'secondary', can: 'academic.curricula.approve' },
  activate: { label: 'Activate', variant: 'primary', can: 'academic.curricula.update' },
  retire: { label: 'Retire', variant: 'secondary', can: 'academic.curricula.update' },
};
const DONE = { submit: 'submitted for approval', approve: 'approved', return: 'returned to draft', activate: 'activated', retire: 'retired' };

const fromServer = (curriculum) => ({
  groups: curriculum.electiveGroups.map(({ id, name, minCredits, minCourses }) => ({ key: `g${id}`, name, minCredits, minCourses })),
  courses: curriculum.courses.map((course) => ({
    courseId: course.courseId, code: course.code, title: course.title, creditHours: course.creditHours, semesterNumber: course.semesterNumber,
    courseCategory: course.courseCategory, courseStatus: course.courseStatus,
    groupKey: course.electiveGroupId ? `g${course.electiveGroupId}` : null,
  })),
});

function CourseCard({ course, group, selected, editable, issue, onSelect }) {
  return (
    <button type="button" draggable={editable} onClick={onSelect}
      onDragStart={(event) => { event.dataTransfer.setData('text/plain', String(course.courseId)); event.dataTransfer.effectAllowed = 'move'; }}
      className={cn(
        'group w-full rounded-xl border bg-white p-2.5 text-left transition focus-visible:shadow-focus focus-visible:outline-none',
        selected ? 'border-brand-600 shadow-xs' : 'border-ink-200 hover:border-ink-400',
        group && 'border-dashed',
        editable && 'cursor-grab active:cursor-grabbing',
      )}>
      <div className="flex items-start gap-1.5">
        {editable && <GripVertical className="mt-0.5 size-3.5 shrink-0 text-ink-300 group-hover:text-ink-500" aria-hidden="true" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-ink-900">{course.code}</span>
            <span className="text-xs tabular-nums text-ink-500">{course.creditHours} cr</span>
          </div>
          <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-4 text-ink-600">{course.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            <span className="rounded bg-ink-100 px-1.5 text-[11px] font-medium text-ink-600">{CATEGORY_LABEL[course.courseCategory]}</span>
            {group && <span className="rounded bg-brand-50 px-1.5 text-[11px] font-medium text-brand-700">option · {group.name}</span>}
            {course.courseStatus && course.courseStatus !== 'active' && <span className="rounded bg-danger-50 px-1.5 text-[11px] font-medium text-danger-700">inactive</span>}
            {issue && <CircleAlert className="size-3.5 text-danger-700" aria-label={issue} />}
          </div>
        </div>
      </div>
    </button>
  );
}

function CompareDialog({ curriculum, open, onOpenChange }) {
  const { data: versions = [] } = useCurriculumVersions(open ? curriculum.id : null);
  const [otherId, setOtherId] = useState('');
  useEffect(() => { if (open && !otherId && versions.length) setOtherId(String(curriculum.clonedFromId ?? versions[0].id)); }, [open, versions, otherId, curriculum.clonedFromId]);
  const { data: diff, isFetching } = useCurriculumCompare(curriculum.id, otherId ? Number(otherId) : null);
  const list = (title, rows, render, tone) => (
    <section>
      <h3 className={cn('text-[13px] font-semibold', tone)}>{title} <span className="font-normal text-ink-500">({rows.length})</span></h3>
      {rows.length ? <ul className="mt-1.5 space-y-1">{rows.map((row) => <li key={row.code} className="text-[13px] text-ink-700">{render(row)}</li>)}</ul> : <p className="mt-1 text-[13px] text-ink-400">None</p>}
    </section>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Compare ${curriculum.code}`} description="What changed against another scheme of the same programme.">
      {versions.length === 0 ? <p className="text-ink-500">This programme has no other scheme yet. Clone this one to start a new version.</p> : (
        <div className="space-y-5">
          <Field label="Compare with">
            {(props) => (
              <Select {...props} value={otherId} onChange={(event) => setOtherId(event.target.value)}>
                {versions.map((version) => <option key={version.id} value={version.id}>{version.code} · {version.status} · batch {version.effectiveFromBatchYear}</option>)}
              </Select>
            )}
          </Field>
          {diff && !isFetching && (
            <div className="grid gap-5 sm:grid-cols-3">
              {list('Added', diff.added, (row) => <><b>{row.code}</b> {row.title} · S{row.semesterNumber}</>, 'text-success-700')}
              {list('Removed', diff.removed, (row) => <><b>{row.code}</b> {row.title} · S{row.semesterNumber}</>, 'text-danger-700')}
              {list('Moved', diff.moved, (row) => <><b>{row.code}</b> S{row.fromSemester} → S{row.semesterNumber}</>, 'text-ink-900')}
            </div>
          )}
          {diff && <p className="text-xs text-ink-500">{diff.base.code}: {diff.base.plannedCreditHours} cr → {diff.current.code}: {diff.current.plannedCreditHours} cr</p>}
        </div>
      )}
    </Dialog>
  );
}

export default function CurriculumBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: curriculum, isLoading, error } = useAdminCurriculum(id);
  useDocumentTitle(curriculum ? `${curriculum.code} — Curriculum builder` : 'Curriculum builder — Admin');
  const mutations = useCurriculumMutations();
  const [ask, promptDialog] = usePrompt();
  const [plan, setPlan] = useState({ groups: [], courses: [] });
  const [selectedId, setSelectedId] = useState(null);
  const [target, setTarget] = useState(1);
  const [dragOver, setDragOver] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [retiring, setRetiring] = useState(false);

  useEffect(() => { if (curriculum) { setPlan(fromServer(curriculum)); setDirty(false); } }, [curriculum]);

  const change = (updater) => { setPlan(updater); setDirty(true); };
  const allowed = usePermission();
  const editable = curriculum?.status === 'draft' && allowed('academic.curricula.update');
  const groupOf = (course) => plan.groups.find((group) => group.key === course.groupKey);
  const required = plan.courses.filter((course) => !course.groupKey);
  const planned = required.reduce((sum, course) => sum + course.creditHours, 0) + plan.groups.reduce((sum, group) => sum + Number(group.minCredits || 0), 0);
  const selected = plan.courses.find((course) => course.courseId === selectedId);
  const issuesBySemester = useMemo(() => {
    const map = new Map();
    for (const check of curriculum?.checks ?? []) if (check.semester) map.set(check.semester, [...(map.get(check.semester) ?? []), check.message]);
    return map;
  }, [curriculum]);

  if (isLoading) return <div className="p-8 text-sm text-ink-500" role="status">Loading curriculum…</div>;
  if (error || !curriculum) return <div className="rounded-lg border border-danger-200 bg-danger-50 p-5 text-sm text-danger-700">{error?.message ?? 'Curriculum not found'}</div>;

  const save = async () => {
    try {
      const keys = plan.groups.map((group) => group.key);
      await mutations.savePlan.mutateAsync({
        id,
        body: {
          version: curriculum.version,
          electiveGroups: plan.groups.map(({ name, minCredits, minCourses }) => ({ name, minCredits: Number(minCredits) || 0, minCourses: Number(minCourses) || 0 })),
          courses: plan.courses.map(({ courseId, semesterNumber, courseCategory, groupKey }) => ({
            courseId, semesterNumber, courseCategory, electiveGroupIndex: groupKey ? keys.indexOf(groupKey) : null,
          })),
        },
      });
      toast.success('Plan saved — checks updated');
      return true;
    } catch (err) { toast.error(err.message); return false; }
  };

  const run = async (action) => {
    if (action === 'retire') { setRetiring(true); return; }
    let note;
    if (action === 'return') {
      const answer = await ask({ title: `Return ${curriculum.code} to draft?`, description: 'The author sees this note on the builder.', submitLabel: 'Return to draft',
        fields: [{ name: 'note', label: 'What must change', type: 'textarea', required: true }] });
      if (!answer) return;
      note = answer.note;
    }
    if (dirty && !(await save())) return;
    try {
      await mutations.transition.mutateAsync({ id, action, note });
      toast.success(`${curriculum.code} ${DONE[action]}`);
    } catch (err) { toast.error(err.message); }
  };

  const clone = async () => {
    const year = Number(curriculum.effectiveFromBatchYear) + 1;
    const answer = await ask({
      title: `New version of ${curriculum.code}`, description: 'Copies every semester, course and elective group into a new draft.', submitLabel: 'Create version',
      fields: [
        { name: 'code', label: 'Code', type: 'text', required: true, defaultValue: `${curriculum.programCode}-${year}` },
        { name: 'name', label: 'Name', type: 'text', required: true, defaultValue: `${curriculum.programCode} Scheme of Studies ${year}` },
        { name: 'effectiveFromBatchYear', label: 'First intake year', type: 'number', required: true, defaultValue: year },
      ],
    });
    if (!answer) return;
    try {
      const { data } = await mutations.clone.mutateAsync({ id, body: { ...answer, code: answer.code.toUpperCase() } });
      toast.success(`${data.code} created as a draft`);
      navigate(`/admin/academic/curricula/${data.id}`);
    } catch (err) { toast.error(err.message); }
  };

  const addCourse = (course) => {
    if (!course) return;
    if (plan.courses.some((item) => item.courseId === course.id)) { toast.error(`${course.code} is already in this scheme`); return; }
    change((current) => ({ ...current, courses: [...current.courses, {
      courseId: course.id, code: course.code, title: course.label.slice(course.label.indexOf(' · ') + 3), creditHours: course.creditHours,
      semesterNumber: target, courseCategory: 'core', courseStatus: 'active', groupKey: null,
    }] }));
    setSelectedId(course.id);
  };
  const updateCourse = (courseId, patch) => change((current) => ({ ...current, courses: current.courses.map((item) => (item.courseId === courseId ? { ...item, ...patch } : item)) }));
  const drop = (semesterNumber, event) => {
    event.preventDefault();
    setDragOver(null);
    const courseId = Number(event.dataTransfer.getData('text/plain'));
    const course = plan.courses.find((item) => item.courseId === courseId);
    if (course && course.semesterNumber !== semesterNumber) updateCourse(courseId, { semesterNumber });
  };

  const errors = curriculum.checks.filter((check) => check.level === 'error');
  const warnings = curriculum.checks.filter((check) => check.level === 'warning');
  const stepIndex = STEPS.indexOf(curriculum.status);
  const pct = Math.min(100, Math.round((planned / curriculum.totalCreditHours) * 100));

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Curricula', to: '/admin/academic/curricula' }, { label: curriculum.code }]}
        title={curriculum.name}
        description={`${curriculum.code} · ${curriculum.programCode} ${curriculum.programName} · first intake ${curriculum.effectiveFromBatchYear}${curriculum.clonedFromCode ? ` · from ${curriculum.clonedFromCode}` : ''}`}
        badge={<StatusBadge status={curriculum.status} />}
        actions={(
          <>
            <Link to="/admin/academic/curricula"><Button variant="secondary"><ArrowLeft className="size-4" aria-hidden="true" />All curricula</Button></Link>
            <Button variant="secondary" onClick={() => setComparing(true)}><GitCompare className="size-4" aria-hidden="true" />Compare</Button>
            <Button can="academic.curricula.create" variant="secondary" onClick={clone}><Copy className="size-4" aria-hidden="true" />New version</Button>
            {editable && <Button onClick={save} disabled={!dirty} loading={mutations.savePlan.isPending}><Save className="size-4" aria-hidden="true" />{dirty ? 'Save plan' : 'Saved'}</Button>}
          </>
        )}
      />

      {curriculum.status === 'draft' && curriculum.reviewNote && (
        <div className="mt-5 flex gap-3 rounded-2xl border border-warning-200 bg-warning-50 p-4 text-[13.5px] text-ink-800" role="status">
          <MessageSquareWarning className="mt-0.5 size-4 shrink-0 text-warning-700" aria-hidden="true" />
          <div><b>Returned for changes:</b> {curriculum.reviewNote}</div>
        </div>
      )}

      <section className="mt-5 grid gap-5 rounded-2xl border border-ink-200 bg-white p-5 lg:grid-cols-[1fr_auto]" aria-label="Approval">
        <div>
          <ol className="flex flex-wrap items-center gap-2">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-2">
                <span className={cn('rounded-full px-3 py-1 text-[12.5px] font-medium',
                  index === stepIndex ? 'bg-brand-600 text-night-0' : index < stepIndex ? 'bg-brand-50 text-brand-700' : 'bg-ink-100 text-ink-500')}>{STEP_LABEL[step]}</span>
                {index < STEPS.length - 1 && <span className="h-px w-5 bg-ink-200" aria-hidden="true" />}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[12.5px] text-ink-500">
            {curriculum.submittedByName ? `${curriculum.status === 'draft' ? 'Last submitted' : 'Submitted'} by ${curriculum.submittedByName} · ${formatDateTime(curriculum.submittedAt)}` : curriculum.status === 'draft' ? 'Not submitted yet' : 'Imported record — no approval trail'}
            {curriculum.approvedByName ? ` · Approved by ${curriculum.approvedByName} · ${formatDateTime(curriculum.approvedAt)}` : ''}
            {curriculum.batchCount ? ` · Used by ${curriculum.batchCount} batch${curriculum.batchCount === 1 ? '' : 'es'}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {curriculum.nextActions.map((action) => (
            <Button key={action} can={ACTION[action].can} variant={ACTION[action].variant} onClick={() => run(action)} loading={mutations.transition.isPending}
              disabled={action === 'submit' && (!curriculum.canSubmit && !dirty)} title={action === 'submit' && !curriculum.canSubmit ? 'Fix the errors in Checks first' : undefined}>
              {ACTION[action].label}
            </Button>
          ))}
          {!curriculum.nextActions.length && <span className="text-[13px] text-ink-500">Retired — kept for the batches that studied under it.</span>}
        </div>
      </section>

      <section className="mt-4 grid gap-4 rounded-2xl border border-ink-200 bg-white p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]" aria-label="Credits">
        <div>
          <p className="text-[12.5px] text-ink-500">Planned credit hours</p>
          <p className="mt-1 font-display text-[28px] font-semibold leading-none tabular-nums text-ink-900">
            {planned}<span className="text-[16px] font-normal text-ink-500"> / {curriculum.totalCreditHours}</span>
          </p>
          <div className="mt-3 h-2 rounded-full bg-ink-100"><div className={cn('h-2 rounded-full', planned === curriculum.totalCreditHours ? 'bg-success-700' : 'bg-brand-600')} style={{ width: `${pct}%` }} /></div>
          <p className="mt-2 text-xs text-ink-500">Electives count their group minimum, not every option. Limit {curriculum.maxCreditsPerTerm} cr per semester.</p>
        </div>
        {curriculum.framework.length > 0 && (
          <div>
            <p className="text-[12.5px] text-ink-500">HEC undergraduate framework (advisory, as last saved)</p>
            <ul className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {curriculum.framework.map((bucket) => (
                <li key={bucket.key}>
                  <div className="flex justify-between text-[12.5px]"><span className="text-ink-700">{bucket.label}</span><span className={cn('tabular-nums', bucket.met ? 'text-ink-500' : 'text-warning-700')}>{bucket.credits} / {bucket.min}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-ink-100"><div className={cn('h-1.5 rounded-full', bucket.met ? 'bg-ink-500' : 'bg-warning-700')} style={{ width: `${Math.min(100, (bucket.credits / bucket.min) * 100)}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="mt-4 grid gap-5 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 overflow-x-auto pb-2">
          <div className="flex gap-3" style={{ minWidth: `${curriculum.totalSemesters * 210}px` }}>
            {curriculum.semesters.map(({ number }) => {
              const courses = plan.courses.filter((course) => course.semesterNumber === number);
              const load = courses.filter((course) => !course.groupKey).reduce((sum, course) => sum + course.creditHours, 0);
              const over = load > curriculum.maxCreditsPerTerm;
              const issues = issuesBySemester.get(number);
              return (
                <section key={number} aria-label={`Semester ${number}`}
                  onDragOver={(event) => { if (editable) { event.preventDefault(); setDragOver(number); } }} onDragLeave={() => setDragOver(null)} onDrop={(event) => editable && drop(number, event)}
                  className={cn('flex w-[210px] shrink-0 flex-col rounded-2xl border bg-ink-50/70 p-2.5 transition', dragOver === number ? 'border-brand-600 bg-brand-50/60' : 'border-ink-200')}>
                  <header className="mb-2 flex items-baseline justify-between px-1">
                    <h3 className="text-[13.5px] font-semibold text-ink-900">Semester {number}</h3>
                    <span className={cn('text-xs tabular-nums', over ? 'font-semibold text-danger-700' : 'text-ink-500')}>{load} cr</span>
                  </header>
                  <div className="flex flex-1 flex-col gap-2">
                    {courses.map((course) => (
                      <CourseCard key={course.courseId} course={course} group={groupOf(course)} editable={editable} selected={course.courseId === selectedId}
                        issue={issues?.find((message) => message.startsWith(course.code))} onSelect={() => { setSelectedId(course.courseId); setTarget(number); }} />
                    ))}
                    {!courses.length && <p className="rounded-xl border border-dashed border-ink-300 px-2 py-6 text-center text-xs text-ink-400">{editable ? 'Drop a course here' : 'No courses'}</p>}
                  </div>
                  {editable && (
                    <button type="button" onClick={() => setTarget(number)}
                      className={cn('mt-2 rounded-lg px-2 py-1.5 text-xs font-medium transition', target === number ? 'bg-brand-600 text-night-0' : 'text-ink-500 hover:bg-ink-100')}>
                      {target === number ? 'Adding to this semester' : 'Add courses here'}
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        <aside className="grid content-start items-start gap-4 md:grid-cols-2 2xl:grid-cols-1">
          <section className="rounded-2xl border border-ink-200 bg-white p-4" aria-live="polite">
            <div className="flex items-center justify-between"><h2 className="text-[14px] font-semibold text-ink-900">Checks</h2>{dirty && <span className="text-xs text-warning-700">Save to re-check</span>}</div>
            {!errors.length && !warnings.length && <p className="mt-3 flex items-center gap-2 text-[13px] text-success-700"><CheckCircle2 className="size-4" aria-hidden="true" />Ready to submit</p>}
            <ul className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1">
              {errors.map((check) => <li key={check.message} className="flex gap-2 text-[13px] text-danger-700"><CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{check.message}</li>)}
              {warnings.map((check) => <li key={check.message} className="flex gap-2 text-[13px] text-ink-600"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning-700" aria-hidden="true" />{check.message}</li>)}
            </ul>
          </section>

          {editable && (
            <section className="rounded-2xl border border-ink-200 bg-white p-4">
              <h2 className="text-[14px] font-semibold text-ink-900">Add a course</h2>
              <p className="mt-0.5 text-xs text-ink-500">Goes to semester {target}. Only active catalogue courses are listed.</p>
              <div className="mt-3">
                <AsyncSelect id="curriculum-course" value={null} onChange={(_id, course) => addCourse(course)} load={useCourseLookup}
                  queryKey={['admin', 'lookups', 'courses']} placeholder="Search code or title…" />
              </div>
            </section>
          )}

          {selected && (
            <section className="rounded-2xl border border-brand-600/40 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div><h2 className="text-[14px] font-semibold text-ink-900">{selected.code}</h2><p className="text-xs text-ink-500">{selected.title} · {selected.creditHours} cr</p></div>
                {editable && <Button variant="ghost" size="sm" aria-label={`Remove ${selected.code}`} onClick={() => { change((current) => ({ ...current, courses: current.courses.filter((item) => item.courseId !== selected.courseId) })); setSelectedId(null); }}><Trash2 className="size-4" aria-hidden="true" /></Button>}
              </div>
              <div className="mt-3 space-y-3">
                <Field label="Semester">{(props) => <Select {...props} disabled={!editable} value={selected.semesterNumber} onChange={(event) => updateCourse(selected.courseId, { semesterNumber: Number(event.target.value) })}>{curriculum.semesters.map(({ number }) => <option key={number} value={number}>Semester {number}</option>)}</Select>}</Field>
                <Field label="Category">{(props) => <Select {...props} disabled={!editable} value={selected.courseCategory} onChange={(event) => updateCourse(selected.courseId, { courseCategory: event.target.value, groupKey: event.target.value === 'major_elective' ? selected.groupKey : null })}>{CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select>}</Field>
                {selected.courseCategory === 'major_elective' && (
                  <Field label="Elective group" helper="In a group the course is one option among several.">{(props) => <Select {...props} disabled={!editable} value={selected.groupKey ?? ''} onChange={(event) => updateCourse(selected.courseId, { groupKey: event.target.value || null })}><option value="">Required (no group)</option>{plan.groups.map((group) => <option key={group.key} value={group.key}>{group.name}</option>)}</Select>}</Field>
                )}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-ink-200 bg-white p-4">
            <h2 className="text-[14px] font-semibold text-ink-900">Elective groups</h2>
            <p className="mt-0.5 text-xs text-ink-500">Students choose courses from a group until they reach its minimum.</p>
            <ul className="mt-3 space-y-3">
              {plan.groups.map((group) => {
                const options = plan.courses.filter((course) => course.groupKey === group.key);
                return (
                  <li key={group.key} className="rounded-xl border border-dashed border-ink-300 p-3">
                    <div className="flex items-center gap-2">
                      <Input aria-label="Group name" value={group.name} disabled={!editable} onChange={(event) => change((current) => ({ ...current, groups: current.groups.map((item) => (item.key === group.key ? { ...item, name: event.target.value } : item)) }))} />
                      {editable && <Button variant="ghost" size="sm" aria-label={`Remove ${group.name}`} onClick={() => change((current) => ({ groups: current.groups.filter((item) => item.key !== group.key), courses: current.courses.map((item) => (item.groupKey === group.key ? { ...item, groupKey: null } : item)) }))}><Trash2 className="size-4" aria-hidden="true" /></Button>}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <Field label="Min credits">{(props) => <Input {...props} type="number" min="0" disabled={!editable} value={group.minCredits} onChange={(event) => change((current) => ({ ...current, groups: current.groups.map((item) => (item.key === group.key ? { ...item, minCredits: event.target.value } : item)) }))} />}</Field>
                      <Field label="Min courses">{(props) => <Input {...props} type="number" min="0" disabled={!editable} value={group.minCourses} onChange={(event) => change((current) => ({ ...current, groups: current.groups.map((item) => (item.key === group.key ? { ...item, minCourses: event.target.value } : item)) }))} />}</Field>
                    </div>
                    <p className="mt-2 text-xs text-ink-500">{options.length} option{options.length === 1 ? '' : 's'} · {options.reduce((sum, course) => sum + course.creditHours, 0)} cr offered</p>
                  </li>
                );
              })}
            </ul>
            {editable && <Button className="mt-3" variant="secondary" size="sm" onClick={() => change((current) => ({ ...current, groups: [...current.groups, { key: `n${Date.now()}`, name: `Elective group ${current.groups.length + 1}`, minCredits: 3, minCourses: 1 }] }))}><Plus className="size-3.5" aria-hidden="true" />Add group</Button>}
          </section>

        </aside>
      </div>

      <CompareDialog curriculum={curriculum} open={comparing} onOpenChange={setComparing} />
      <ConfirmDialog open={retiring} onOpenChange={setRetiring} title={`Retire ${curriculum.code}?`}
        description="No new batch can start on it. Batches already studying under it keep it until they graduate." confirmLabel="Retire curriculum" intent="warning"
        onConfirm={async () => { try { await mutations.transition.mutateAsync({ id, action: 'retire' }); toast.success(`${curriculum.code} retired`); } catch (err) { toast.error(err.message); } setRetiring(false); }} />
      {promptDialog}
    </div>
  );
}
