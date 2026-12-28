import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PrerequisiteMap } from '@/features/academic/components/PrerequisiteMap';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver, applyServerErrors } from '@/shared/lib/forms';
import { toast } from 'sonner';
import { BookOpen, GitBranch, List, Plus, Pencil, Power, PowerOff, Trash2 } from 'lucide-react';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { useListParams } from '@/shared/hooks/useListParams';
import { useAdminCourses, useAdminCourse, useCourseMutations, useLookupDepartments, useCourseLookup, useProgramPloLookup, useGradingSchemes } from '@/features/academic/queries';
import { PageHeader, Button, StatusBadge, EmptyState, AsyncSelect } from '@/shared/ui';
import { DataTable, TableToolbar, SearchInput, FilterSelect, TablePagination } from '@/shared/ui/DataTable';
import { Drawer } from '@/shared/ui/Drawer';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Textarea, Select } from '@/shared/ui/Field';

const TYPES = ['core', 'elective', 'general', 'thesis', 'project', 'internship'];
const schema = z.object({
  code: z.string().trim().min(2).max(20).regex(/^[A-Za-z0-9-]+$/, 'Letters, digits and hyphens only'),
  title: z.string().trim().min(3).max(190), departmentId: z.coerce.number().positive('Choose a department'),
  creditHoursTheory: z.coerce.number().int().min(0).max(20), creditHoursLab: z.coerce.number().int().min(0).max(20),
  contactHours: z.coerce.number().int().min(0).max(60), courseType: z.enum(TYPES), level: z.string().max(30).optional(),
  description: z.string().max(5000).optional(),
  clos: z.array(z.object({ id: z.number().optional(), code: z.string().min(2, 'e.g. CLO1').max(10), statement: z.string().min(1).max(500), bloomLevel: z.string().max(30).optional(), mappedPlos: z.array(z.object({ id: z.number(), label: z.string() })) })),
  prerequisites: z.array(z.object({ courseId: z.coerce.number().positive(), code: z.string(), title: z.string().optional(), minGrade: z.string().max(5), ruleGroup: z.coerce.number().int().min(1).max(99) })),
  equivalents: z.array(z.object({ id: z.coerce.number().positive(), code: z.string() })),
}).refine((value) => value.creditHoursTheory + value.creditHoursLab > 0, { path: ['creditHoursTheory'], message: 'Theory or lab credits must be greater than zero' });
const empty = { code: '', title: '', departmentId: '', creditHoursTheory: 3, creditHoursLab: 0, contactHours: 3, courseType: 'core', level: '', description: '', clos: [], prerequisites: [], equivalents: [] };

function CourseForm({ course, onSubmit }) {
  // Minimum grades come from the default grading scheme (rule K1); the API rejects any other letter.
  const { data: schemes = [] } = useGradingSchemes();
  const letters = (schemes.find((scheme) => scheme.isDefault)?.bands ?? []).filter((band) => band.isPassing).map((band) => band.letter);
  const { data: departments = [] } = useLookupDepartments();
  const { register, control, handleSubmit, setError, setValue, getValues, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: course ? {
    code: course.code, title: course.title, departmentId: course.departmentId, creditHoursTheory: course.creditHoursTheory, creditHoursLab: course.creditHoursLab,
    contactHours: course.contactHours, courseType: course.courseType, level: course.level ?? '', description: course.description ?? '', clos: (course.clos ?? []).map((clo) => ({ ...clo, mappedPlos: (clo.mappedPlos ?? []).map((plo) => ({ ...plo, label: `${plo.programCode} · ${plo.code} — ${plo.statement}` })) })),
    prerequisites: (course.prerequisites ?? []).map((row) => ({ courseId: row.courseId, code: row.code, title: row.title, minGrade: row.minGrade ?? '', ruleGroup: row.ruleGroup })),
    equivalents: (course.equivalents ?? []).map((row) => ({ id: row.id, code: row.code })),
  } : empty });
  const clos = useFieldArray({ control, name: 'clos' });
  const prerequisites = useFieldArray({ control, name: 'prerequisites' });
  const equivalents = useFieldArray({ control, name: 'equivalents' });
  const save = handleSubmit(async (values) => {
    try { await onSubmit({ ...values, code: values.code.toUpperCase(), level: values.level || null,
      clos: values.clos.map(({ mappedPlos, ...clo }) => ({ ...clo, mappedPlos: mappedPlos.map((plo) => plo.id) })),
      prerequisites: values.prerequisites.map(({ courseId, minGrade, ruleGroup }) => ({ courseId, minGrade: minGrade || null, ruleGroup })),
      equivalents: values.equivalents.map(({ id }) => id) }); }
    catch (error) { if (!applyServerErrors(error, setError)) toast.error(error.message); }
  });
  // A new prerequisite is its own (required) group; type an existing group number to make it an either-or alternative.
  const nextGroup = () => Math.max(0, ...(getValues('prerequisites') ?? []).map((row) => Number(row.ruleGroup) || 0)) + 1;
  const addCourse = (field, course) => { if (course && !field.fields.some((item) => (item.courseId ?? item.id) === course.id)) field.append(field === prerequisites ? { courseId: course.id, code: course.code, title: course.label, minGrade: '', ruleGroup: nextGroup() } : { id: course.id, code: course.code }); };
  return <form id="course-form" onSubmit={save} className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Course code" required error={errors.code?.message}>{(props) => <Input {...register('code')} disabled={Boolean(course)} placeholder="CS-101" {...props} />}</Field>
      <Field label="Title" required error={errors.title?.message}>{(props) => <Input {...register('title')} {...props} />}</Field>
    </div>
    <Field label="Department" required error={errors.departmentId?.message}>{(props) => <Select {...register('departmentId')} {...props}><option value="">Select department…</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</Select>}</Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Course type" required>{(props) => <Select {...register('courseType')} {...props}>{TYPES.map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}</Select>}</Field>
      <Field label="Level" helper="Optional level or year label">{(props) => <Input {...register('level')} placeholder="Undergraduate" {...props} />}</Field>
    </div>
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="Theory credits" required error={errors.creditHoursTheory?.message}>{(props) => <Input type="number" min="0" {...register('creditHoursTheory')} {...props} />}</Field>
      <Field label="Lab credits" error={errors.creditHoursLab?.message}>{(props) => <Input type="number" min="0" {...register('creditHoursLab')} {...props} />}</Field>
      <Field label="Contact hours" error={errors.contactHours?.message}>{(props) => <Input type="number" min="0" {...register('contactHours')} {...props} />}</Field>
    </div>
    <Field label="Description">{(props) => <Textarea {...register('description')} rows={3} {...props} />}</Field>
    <section className="space-y-3 border-t border-ink-100 pt-4"><h3 className="text-sm font-semibold text-ink-800">Course learning outcomes</h3>
      {clos.fields.map((field, index) => <CloEditor key={field.id} index={index} register={register} setValue={setValue} remove={() => clos.remove(index)} />)}
      <Button type="button" variant="secondary" size="sm" onClick={() => clos.append({ code: `CLO${clos.fields.length + 1}`, statement: '', bloomLevel: '', mappedPlos: [] })}><Plus className="size-4" />Add outcome</Button>
    </section>
    <section className="space-y-3 border-t border-ink-100 pt-4">
      <div>
        <h3 className="text-sm font-semibold text-ink-800">Prerequisites</h3>
        <p className="text-[13px] text-ink-500">Each group must be passed. Give two courses the <strong className="font-medium text-ink-700">same group number</strong> when either one is enough.</p>
      </div>
      <AsyncSelect id="course-prerequisite" value={null} onChange={(_id, option) => addCourse(prerequisites, option)} load={useCourseLookup} queryKey={['admin','lookups','courses']} placeholder="Add prerequisite…" />
      {prerequisites.fields.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-ink-200">
          <div className="grid grid-cols-[1fr_120px_96px_36px] gap-2 border-b border-ink-100 bg-ink-25 px-3 py-2 text-xs font-medium text-ink-500"><span>Course</span><span>Min. grade</span><span>Group</span><span className="sr-only">Remove</span></div>
          {prerequisites.fields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-[1fr_120px_96px_36px] items-center gap-2 border-b border-ink-100 px-3 py-2 last:border-b-0">
              <span className="min-w-0 truncate text-sm"><span className="font-semibold text-ink-900">{field.code}</span>{field.title ? <span className="text-ink-500"> {String(field.title).replace(`${field.code} · `, '· ')}</span> : null}</span>
              <Select {...register(`prerequisites.${index}.minGrade`)} aria-label={`Minimum grade for ${field.code}`}><option value="">Any pass</option>{letters.map((letter) => <option key={letter} value={letter}>{letter} or better</option>)}</Select>
              <Input type="number" min="1" {...register(`prerequisites.${index}.ruleGroup`)} aria-label={`Group for ${field.code}`} />
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => prerequisites.remove(index)} aria-label={`Remove ${field.code}`}><Trash2 className="size-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </section>
    <section className="space-y-3 border-t border-ink-100 pt-4"><h3 className="text-sm font-semibold text-ink-800">Equivalent courses</h3>
      <AsyncSelect id="course-equivalent" value={null} onChange={(_id, option) => addCourse(equivalents, option)} load={useCourseLookup} queryKey={['admin','lookups','courses']} placeholder="Add equivalent…" />
      {equivalents.fields.map((field, index) => <div key={field.id} className="flex items-center justify-between rounded-md bg-ink-50 px-3 py-2 text-sm">{field.code}<Button type="button" variant="ghost" onClick={() => equivalents.remove(index)}><Trash2 className="size-4" /></Button></div>)}
    </section>
  </form>;
}

function CloEditor({ index, register, setValue, remove }) {
  const mappedPlos = useWatch({ name: `clos.${index}.mappedPlos` }) ?? [];
  const addPlo = (plo) => { if (plo && !mappedPlos.some((item) => item.id === plo.id)) setValue(`clos.${index}.mappedPlos`, [...mappedPlos, plo], { shouldDirty: true }); };
  return <div className="space-y-2 rounded-lg border border-ink-100 p-3">
    <div className="grid gap-2 sm:grid-cols-[90px_1fr_130px_auto]"><Input aria-label="CLO code" {...register(`clos.${index}.code`)} placeholder={`CLO${index + 1}`} /><Input aria-label="CLO statement" {...register(`clos.${index}.statement`)} placeholder="Outcome statement" /><Input aria-label="Bloom level" {...register(`clos.${index}.bloomLevel`)} placeholder="Bloom level" /><Button type="button" variant="ghost" onClick={remove}><Trash2 className="size-4" /></Button></div>
    <AsyncSelect id={`plo-map-${index}`} value={null} onChange={(_id, plo) => addPlo(plo)} load={useProgramPloLookup} queryKey={['admin','lookups','program-plos']} placeholder="Map a programme outcome…" />
    {mappedPlos.length > 0 && <ul className="space-y-1">{mappedPlos.map((plo) => <li key={plo.id} className="flex items-center justify-between gap-2 rounded bg-brand-50 px-2.5 py-1.5 text-xs text-brand-800"><span className="truncate">{plo.label}</span><button type="button" onClick={() => setValue(`clos.${index}.mappedPlos`, mappedPlos.filter((item) => item.id !== plo.id), { shouldDirty: true })} className="shrink-0 font-semibold">Remove</button></li>)}</ul>}
  </div>;
}

export default function CoursesPage() {
  useDocumentTitle('Course catalogue — Admin');
  const [params, update, activeFilters] = useListParams({ page: 1, pageSize: 10, search: '', sort: 'title', 'filter[status]': '', 'filter[department]': '', 'filter[type]': '' });
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') === 'map' ? 'map' : 'list';
  const setView = (next) => setSearchParams((current) => { const copy = new URLSearchParams(current); if (next === 'map') copy.set('view', 'map'); else copy.delete('view'); return copy; }, { replace: true });
  const { data, isLoading, error, refetch } = useAdminCourses(params);
  const { data: departments = [] } = useLookupDepartments();
  const mutations = useCourseMutations();
  const [drawer, setDrawer] = useState({ open: false, id: null });
  const [deleting, setDeleting] = useState(null);
  const { data: editing } = useAdminCourse(drawer.id);
  const close = () => setDrawer({ open: false, id: null });
  const save = async (body) => {
    if (drawer.id) { body.version = editing.version; const { data: result } = await mutations.update.mutateAsync({ id: drawer.id, body }); toast.success(`${result.code} updated`); }
    else { const { data: result } = await mutations.create.mutateAsync(body); toast.success(`${result.code} created`); }
    close();
  };
  const remove = async () => { try { await mutations.remove.mutateAsync(deleting.id); toast.success(`${deleting.code} deleted`); } catch (err) { toast.error(err.message); } finally { setDeleting(null); } };
  const columns = [
    {
      key: 'code',
      header: 'Code',
      sortKey: 'code',
      priority: 1,
      className: 'whitespace-nowrap',
      cell: (row) => (
        <span className="inline-flex items-center rounded-md bg-ink-100 px-2.5 py-0.5 text-xs font-semibold text-ink-800">
          {row.code}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Course',
      sortKey: 'title',
      priority: 2,
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-ink-900">{row.title}</p>
          <p className="text-xs capitalize text-ink-500">
            {row.courseType}
            {row.curriculumCount ? ` · ${row.curriculumCount} ${row.curriculumCount === 1 ? 'curriculum' : 'curricula'}` : ''}
            {row.prerequisites?.length ? ` · Prereq: ${row.prerequisites.map((p) => p.code).join(', ')}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortKey: 'department',
      cell: (row) => <span className="text-ink-700">{row.departmentName}</span>,
    },
    {
      key: 'credits',
      header: 'Credits',
      sortKey: 'credits',
      align: 'right',
      className: 'whitespace-nowrap',
      cell: (row) => `${row.creditHoursTheory}+${row.creditHoursLab}`,
    },
    { key: 'status', header: 'Status', sortKey: 'status', cell: (row) => <StatusBadge status={row.status} /> },
  ];
  const rowActions = (row) => [
    { can: 'academic.courses.update', label: 'Edit', icon: Pencil, onSelect: () => setDrawer({ open: true, id: row.id }) },
    ...(row.status !== 'active' ? [{ can: 'academic.courses.update', label: 'Activate', icon: Power, onSelect: async () => { try { await mutations.activate.mutateAsync(row.id); toast.success(`${row.code} activated`); } catch (e) { toast.error(e.message); } } }] : [{ can: 'academic.courses.update', label: 'Deactivate', icon: PowerOff, onSelect: async () => { try { await mutations.deactivate.mutateAsync(row.id); toast.success(`${row.code} deactivated`); } catch (e) { toast.error(e.message); } } }]),
    { can: 'academic.courses.delete', label: 'Delete', icon: Trash2, danger: true, onSelect: () => setDeleting(row) },
  ];
  return <div>
    <PageHeader breadcrumbs={[{ label: 'Academic', to: '/admin/academic' }, { label: 'Curriculum' }, { label: 'Course catalogue' }]} title="Course catalogue"
      actions={<>
        <div role="tablist" aria-label="Catalogue view" className="inline-flex h-9 items-center gap-0.5 rounded-lg bg-ink-100 p-0.5">
          {[['list', 'List', List], ['map', 'Prerequisite map', GitBranch]].map(([value, label, Icon]) => (
            <button key={value} type="button" role="tab" aria-selected={view === value} onClick={() => setView(value)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium transition ${view === value ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-600 hover:text-ink-900'}`}>
              <Icon className="size-4" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <Button can="academic.courses.create" onClick={() => setDrawer({ open: true, id: null })}><Plus className="size-4" />Add course</Button>
      </>} />
    {view === 'map' ? (
      <div key="map" className="mt-5 animate-[page-in_240ms_var(--ease-out-soft)]"><PrerequisiteMap onEdit={(id) => setDrawer({ open: true, id })} /></div>
    ) : (
    <div key="list" className="mt-5 overflow-hidden rounded-2xl border border-ink-200 bg-white animate-[page-in_240ms_var(--ease-out-soft)]">
      <TableToolbar chips={activeFilters.map((key) => ({ key, label: key === 'search' ? `“${params.search}”` : `${key.match(/\[(.+)\]/)?.[1]}: ${params[key]}`, onRemove: () => update({ [key]: '' }) }))} onClearAll={() => update({ search: '', 'filter[status]': '', 'filter[department]': '', 'filter[type]': '' })}>
        <SearchInput value={params.search} onChange={(value) => update({ search: value })} placeholder="Search code, title, department…" />
        <FilterSelect label="Department" value={params['filter[department]']} onChange={(value) => update({ 'filter[department]': value })} options={departments.map((d) => ({ value: d.code, label: d.label }))} />
        <FilterSelect label="Type" value={params['filter[type]']} onChange={(value) => update({ 'filter[type]': value })} options={TYPES.map((type) => ({ value: type, label: type }))} />
        <FilterSelect label="Status" value={params['filter[status]']} onChange={(value) => update({ 'filter[status]': value })} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
      </TableToolbar>
      <DataTable caption="Courses" columns={columns} rows={data?.items} loading={isLoading} error={error} onRetry={refetch} sort={params.sort} onSort={(sort) => update({ sort })} rowActions={rowActions} filtered={activeFilters.length > 0} empty={<EmptyState icon={BookOpen} title="No courses yet" description="Add a course to the academic catalogue." action={<Button can="academic.courses.create" onClick={() => setDrawer({ open: true, id: null })}><Plus className="size-4" />Add course</Button>} />} />
      <TablePagination meta={data?.meta} onPageChange={(page) => update({ page })} onPageSizeChange={(pageSize) => update({ pageSize, page: 1 })} />
    </div>
    )}
    <Drawer open={drawer.open} onOpenChange={(open) => !open && close()} title={drawer.id ? `Edit ${editing?.code ?? 'course'}` : 'Add course'} size="preview" footer={({ requestClose }) => <div className="flex justify-end gap-2"><Button variant="secondary" onClick={requestClose}>Cancel</Button><Button type="submit" form="course-form" loading={mutations.create.isPending || mutations.update.isPending}>{drawer.id ? 'Save changes' : 'Create course'}</Button></div>}>
      {drawer.open && (!drawer.id || editing) && <CourseForm key={drawer.id ?? 'new'} course={drawer.id ? editing : null} onSubmit={save} />}
    </Drawer>
    <ConfirmDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)} title={`Delete ${deleting?.code}?`} description="Courses used by a curriculum cannot be deleted." confirmLabel="Delete course" confirmText={deleting?.code} loading={mutations.remove.isPending} onConfirm={remove} />
  </div>;
}
