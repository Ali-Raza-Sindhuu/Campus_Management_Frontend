import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertCircle, ArrowLeft, BookOpen, Check, Copy, Plus, Save, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useAdminCurriculum, useCurriculumMutations, useCourseLookup } from '@/features/academic/queries';
import { AsyncSelect, Button, PageHeader, StatusBadge, Select } from '@/shared/ui';
import { Field, Input } from '@/shared/ui/Field';

const CATEGORIES = [
  { value: 'core', label: 'Core' },
  { value: 'major_elective', label: 'Major elective' },
  { value: 'gen_ed', label: 'General education' },
  { value: 'interdisciplinary', label: 'Interdisciplinary' },
];
export default function CurriculumBuilderPage() {
  useDocumentTitle('Curriculum builder — Admin');
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: curriculum, isLoading, error } = useAdminCurriculum(id);
  const mutations = useCurriculumMutations();
  const [courses, setCourses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [semester, setSemester] = useState(1);
  const [groupName, setGroupName] = useState('');
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!curriculum) return;
    setGroups(curriculum.electiveGroups.map(({ name, minCredits, minCourses }) => ({ name, minCredits, minCourses })));
    setCourses(
      curriculum.courses.map((course) => ({
        courseId: course.courseId,
        code: course.code,
        title: course.title,
        creditHours: course.creditHours,
        semesterNumber: course.semesterNumber,
        courseCategory: course.courseCategory,
        electiveGroupIndex: course.electiveGroupId
          ? curriculum.electiveGroups.findIndex((g) => g.id === course.electiveGroupId)
          : null,
      })),
    );
    setDirty(false);
  }, [curriculum]);
  const credits = useMemo(() => courses.reduce((total, course) => total + course.creditHours, 0), [courses]);
  const bySemester = (number) => courses.filter((course) => course.semesterNumber === number);
  const addCourse = (course) => {
    if (!course || courses.some((item) => item.courseId === course.id)) return;
    setCourses((items) => [
      ...items,
      {
        courseId: course.id,
        code: course.code,
        title: course.label.slice(course.label.indexOf(' · ') + 3),
        creditHours: course.creditHours,
        semesterNumber: semester,
        courseCategory: 'core',
        electiveGroupIndex: null,
      },
    ]);
    setDirty(true);
  };
  const save = async () => {
    try {
      const { data } = await mutations.savePlan.mutateAsync({
        id,
        body: {
          version: curriculum.version,
          courses: courses.map(({ courseId, semesterNumber, courseCategory, electiveGroupIndex }) => ({
            courseId,
            semesterNumber,
            courseCategory,
            electiveGroupIndex,
          })),
          electiveGroups: groups,
        },
      });
      setDirty(false);
      toast.success('Curriculum plan saved');
      return data;
    } catch (err) {
      toast.error(err.message);
    }
  };
  const transition = async (action) => {
    try {
      if (dirty) await save();
      await mutations.transition.mutateAsync({ id, action });
      toast.success(`Curriculum ${action}d`);
    } catch (err) {
      toast.error(err.message);
    }
  };
  const clone = async () => {
    const nextYear = Number(curriculum.effectiveFromBatchYear) + 1;
    try {
      const { data } = await mutations.clone.mutateAsync({
        id,
        body: {
          code: `${curriculum.programCode}-${nextYear}`,
          name: `${curriculum.programName} ${nextYear} Scheme`,
          effectiveFromBatchYear: nextYear,
        },
      });
      toast.success('Curriculum cloned');
      navigate(`/admin/academic/curricula/${data.id}`);
    } catch (err) {
      toast.error(err.message);
    }
  };
  if (isLoading)
    return (
      <div className="p-8 text-sm text-ink-500" role="status">
        Loading curriculum…
      </div>
    );
  if (error || !curriculum)
    return (
      <div className="rounded-lg border border-danger-200 bg-danger-50 p-5 text-sm text-danger-700">
        {error?.message ?? 'Curriculum not found'}
      </div>
    );
  const editable = curriculum.status === 'draft';
  return (
    <div>
      <PageHeader
        breadcrumbs={[
          { label: 'Academic', to: '/admin/academic' },
          { label: 'Curricula', to: '/admin/academic/curricula' },
          { label: curriculum.code },
        ]}
        title={curriculum.name}
        description={`${curriculum.programCode} · ${curriculum.programName} · Effective batch ${curriculum.effectiveFromBatchYear}`}
        badge={<StatusBadge status={curriculum.status} />}
        actions={
          <>
            <Link to="/admin/academic/curricula">
              <Button variant="secondary">
                <ArrowLeft className="size-4" />
                All curricula
              </Button>
            </Link>
            {editable && (
              <Button variant="secondary" onClick={clone}>
                <Copy className="size-4" />
                Clone version
              </Button>
            )}
            {editable && (
              <Button onClick={save} loading={mutations.savePlan.isPending}>
                <Save className="size-4" />
                Save plan
              </Button>
            )}
          </>
        }
      />
      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-ink-200 bg-white p-3">
            <span className="mr-2 text-sm font-semibold">Semester</span>
            {curriculum.semesters.map((item) => (
              <Button
                key={item.number}
                size="sm"
                variant={semester === item.number ? 'primary' : 'secondary'}
                onClick={() => setSemester(item.number)}
              >
                {item.number}
              </Button>
            ))}
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-ink-900">Semester {semester}</h2>
                <p className="text-sm text-ink-500">
                  {bySemester(semester).reduce((sum, item) => sum + item.creditHours, 0)} credit hours
                </p>
              </div>
              <span className="text-sm text-ink-500">{bySemester(semester).length} courses</span>
            </div>
            {bySemester(semester).length === 0 ? (
              <p className="rounded-lg border border-dashed border-ink-300 bg-ink-25 p-8 text-center text-sm text-ink-500">
                Choose a course from the catalogue panel to add it here.
              </p>
            ) : (
              <div className="space-y-2">
                {bySemester(semester).map((course) => (
                  <div
                    key={course.courseId}
                    className="grid items-center gap-3 rounded-lg border border-ink-100 p-3 md:grid-cols-[1fr_160px_190px_50px]"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold">{course.code}</p>
                      <p className="text-sm text-ink-600">{course.title}</p>
                    </div>
                    <span className="text-sm tabular-nums">{course.creditHours} credits</span>
                    <Select
                      disabled={!editable}
                      value={course.courseCategory}
                      onChange={(event) => {
                        setCourses((items) =>
                          items.map((item) =>
                            item.courseId === course.courseId
                              ? {
                                  ...item,
                                  courseCategory: event.target.value,
                                  electiveGroupIndex: event.target.value === 'major_elective' ? item.electiveGroupIndex : null,
                                }
                              : item,
                          ),
                        );
                        setDirty(true);
                      }}
                      className="h-9 rounded-md border border-ink-300 bg-white px-2 text-sm"
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </Select>
                    {course.courseCategory === 'major_elective' && (
                      <Select
                        disabled={!editable}
                        value={course.electiveGroupIndex ?? ''}
                        onChange={(event) => {
                          setCourses((items) =>
                            items.map((item) =>
                              item.courseId === course.courseId
                                ? { ...item, electiveGroupIndex: event.target.value === '' ? null : Number(event.target.value) }
                                : item,
                            ),
                          );
                          setDirty(true);
                        }}
                        className="h-9 rounded-md border border-ink-300 bg-white px-2 text-sm"
                      >
                        <option value="">No group</option>
                        {groups.map((group, index) => (
                          <option key={`${group.name}-${index}`} value={index}>
                            {group.name}
                          </option>
                        ))}
                      </Select>
                    )}
                    <Button
                      variant="ghost"
                      disabled={!editable}
                      aria-label={`Remove ${course.code}`}
                      onClick={() => {
                        setCourses((items) => items.filter((item) => item.courseId !== course.courseId));
                        setDirty(true);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {editable && (
            <div className="rounded-xl border border-dashed border-ink-300 bg-white p-4">
              <h2 className="mb-3 text-sm font-semibold">Elective groups</h2>
              <div className="flex flex-wrap gap-2">
                {groups.map((group, index) => (
                  <div
                    key={`${group.name}-${index}`}
                    className="flex items-center gap-2 rounded-full border border-ink-200 px-3 py-1.5 text-sm"
                  >
                    <span>
                      {group.name} · min {group.minCredits} credits / {group.minCourses} courses
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setGroups((items) => items.filter((_item, i) => i !== index));
                        setCourses((items) =>
                          items.map((item) => ({
                            ...item,
                            electiveGroupIndex:
                              item.electiveGroupIndex === index
                                ? null
                                : item.electiveGroupIndex > index
                                  ? item.electiveGroupIndex - 1
                                  : item.electiveGroupIndex,
                          })),
                        );
                        setDirty(true);
                      }}
                      aria-label={`Remove ${group.name}`}
                    >
                      <Trash2 className="size-3.5 text-danger-700" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Input
                  className="max-w-xs"
                  value={groupName}
                  onChange={(event) => setGroupName(event.target.value)}
                  placeholder="Elective group name"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (!groupName.trim()) return;
                    setGroups((items) => [...items, { name: groupName.trim(), minCredits: 0, minCourses: 1 }]);
                    setGroupName('');
                    setDirty(true);
                  }}
                >
                  <Plus className="size-4" />
                  Add group
                </Button>
              </div>
            </div>
          )}
        </section>
        <aside className="space-y-4">
          <section className="rounded-xl border border-ink-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">Course catalogue</h2>
            <p className="mb-3 text-xs text-ink-500">Select a destination semester, then add an active course.</p>
            <Field label="Destination semester">
              {(props) => (
                <Select
                  {...props}
                  value={semester}
                  onChange={(event) => setSemester(Number(event.target.value))}
                  className="w-auto min-w-48"
                >
                  {curriculum.semesters.map((item) => (
                    <option key={item.number} value={item.number}>
                      Semester {item.number}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="mt-3">
              <AsyncSelect
                id="curriculum-course"
                value={null}
                onChange={(_id, course) => addCourse(course)}
                load={useCourseLookup}
                queryKey={['admin', 'lookups', 'courses']}
                placeholder={editable ? 'Search courses…' : 'Plan is read-only'}
                disabled={!editable}
              />
            </div>
          </section>
          <section className="rounded-xl border border-ink-200 bg-white p-4">
            <h2 className="mb-3 font-semibold">Validation</h2>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                {credits === curriculum.totalCreditHours ? (
                  <Check className="size-4 text-success-700" />
                ) : (
                  <AlertCircle className="size-4 text-danger-700" />
                )}
                Planned {credits} / {curriculum.totalCreditHours} curriculum credits
              </li>
              <li className="flex items-center gap-2">
                {credits === curriculum.requiredCreditHours ? (
                  <Check className="size-4 text-success-700" />
                ) : (
                  <AlertCircle className="size-4 text-danger-700" />
                )}
                Required by programme: {curriculum.requiredCreditHours}
              </li>
              <li className="flex items-center gap-2">
                {curriculum.validation.duplicates.length ? (
                  <AlertCircle className="size-4 text-danger-700" />
                ) : (
                  <Check className="size-4 text-success-700" />
                )}
                {curriculum.validation.duplicates.length
                  ? `Duplicates: ${curriculum.validation.duplicates.join(', ')}`
                  : 'No duplicate courses'}
              </li>
              {curriculum.validation.prerequisiteOrderErrors.map((message) => (
                <li key={message} className="flex items-center gap-2 text-danger-700">
                  <AlertCircle className="size-4" />
                  {message}
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-2 rounded-xl border border-ink-200 bg-white p-4">
            <h2 className="font-semibold">Workflow</h2>
            {editable && (
              <Button
                className="w-full"
                variant="secondary"
                disabled={credits !== curriculum.totalCreditHours}
                loading={mutations.transition.isPending}
                onClick={() => transition('submit')}
              >
                Submit for approval
              </Button>
            )}
            {curriculum.status === 'submitted' && (
              <Button className="w-full" loading={mutations.transition.isPending} onClick={() => transition('approve')}>
                Approve curriculum
              </Button>
            )}
            {curriculum.status === 'approved' && (
              <Button className="w-full" loading={mutations.transition.isPending} onClick={() => transition('activate')}>
                Activate curriculum
              </Button>
            )}
            {curriculum.status === 'active' && (
              <Button
                className="w-full"
                variant="secondary"
                loading={mutations.transition.isPending}
                onClick={() => transition('retire')}
              >
                Retire curriculum
              </Button>
            )}
            <p className="text-xs text-ink-500">Approval: {curriculum.approvedByName || 'Not approved'}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
