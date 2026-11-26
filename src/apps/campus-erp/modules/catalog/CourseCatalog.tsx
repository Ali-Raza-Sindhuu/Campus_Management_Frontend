import { useMemo, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Pencil, Plus, Search, Trash2, BookOpen } from "lucide-react";
import { CourseReadingListModal } from "./CourseReadingListModal";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { canPerformAdminAction, getActiveAdminRole } from "@/admin/access/adminAccess";
import { ApiError } from "@/services/apiClient";
import {
  addAcademicCourseCorequisite,
  addAcademicCourseEquivalency,
  addAcademicCoursePrerequisite,
  createAcademicCourse,
  createAcademicCourseCategory,
  getAcademicCourseCategories,
  getAcademicCourseOptions,
  getAcademicCourses,
  removeAcademicCourseCorequisite,
  removeAcademicCourseEquivalency,
  removeAcademicCoursePrerequisite,
  setAcademicCourseActive,
  updateAcademicCourse,
  updateAcademicCourseCategory,
  type AcademicCourseCategory,
  type AcademicCourseDetail,
} from "@/services/academicStructureService";
import type { AcademicCourse } from "@/types/academicStructure";

const pageSize = 25;
const courseSchema = z.object({
  code: z.string().trim().min(1, "Course code is required.").max(40),
  name: z.string().trim().min(2, "Course title must contain at least two characters.").max(180),
  categoryId: z.coerce.number().int().positive("Select a category."),
  theoryCreditHours: z.coerce.number().int().min(0).max(30),
  practicalCreditHours: z.coerce.number().int().min(0).max(30),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  prerequisiteIds: z.array(z.number().int().positive()),
  corequisiteIds: z.array(z.number().int().positive()),
  equivalencyIds: z.array(z.number().int().positive()),
  equivalencyType: z.enum(["EXACT", "REPLACEMENT"]),
}).refine((value) => value.theoryCreditHours + value.practicalCreditHours >= 1, {
  message: "Credit hours must total at least one.",
  path: ["theoryCreditHours"],
}).refine((value) => !value.prerequisiteIds.some((id) => value.corequisiteIds.includes(id)), {
  message: "A course cannot be both a prerequisite and a corequisite.",
  path: ["corequisiteIds"],
});

const categorySchema = z.object({
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(5000),
  isActive: z.boolean(),
});

type CourseForm = {
  code: string;
  name: string;
  categoryId: string;
  theoryCreditHours: number;
  practicalCreditHours: number;
  status: "ACTIVE" | "INACTIVE";
  prerequisiteIds: number[];
  corequisiteIds: number[];
  equivalencyIds: number[];
  equivalencyType: "EXACT" | "REPLACEMENT";
};
type CategoryForm = { id?: number; code: string; name: string; description: string; isActive: boolean };
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

const emptyCourse: CourseForm = {
  code: "",
  name: "",
  categoryId: "",
  theoryCreditHours: 3,
  practicalCreditHours: 0,
  status: "ACTIVE",
  prerequisiteIds: [],
  corequisiteIds: [],
  equivalencyIds: [],
  equivalencyType: "EXACT",
};
const emptyCategory: CategoryForm = { code: "", name: "", description: "", isActive: true };
const inputClass = "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";

async function syncRelations<T>(
  previous: T[],
  nextIds: number[],
  getId: (item: T) => number,
  add: (id: number) => Promise<void>,
  remove: (id: number) => Promise<void>,
  getRelationId: (item: T) => number,
) {
  const previousIds = new Set(previous.map(getId));
  const next = new Set(nextIds);
  await Promise.all([
    ...previous.filter((item) => !next.has(getId(item))).map((item) => remove(getRelationId(item))),
    ...nextIds.filter((id) => !previousIds.has(id)).map(add),
  ]);
}

function RelationshipPicker({
  label,
  items,
  value,
  excludeId,
  onChange,
}: {
  label: string;
  items: AcademicCourse[];
  value: number[];
  excludeId?: number;
  onChange: (ids: number[]) => void;
}) {
  const [query, setQuery] = useState("");
  const matches = items.filter((item) =>
    item.id !== excludeId && `${item.code} ${item.name}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-slate-700">{label}</legend>
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter courses" />
      <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 p-2">
        {matches.map((item) => (
          <label key={item.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50">
            <input
              type="checkbox"
              checked={value.includes(item.id)}
              onChange={() => onChange(value.includes(item.id) ? value.filter((id) => id !== item.id) : [...value, item.id])}
            />
            <span>{item.code} · {item.name}</span>
          </label>
        ))}
        {!matches.length && <p className="px-2 py-3 text-xs text-slate-500">No matching courses.</p>}
      </div>
    </fieldset>
  );
}

function toCourseForm(course: AcademicCourseDetail): CourseForm {
  return {
    code: course.code,
    name: course.name,
    categoryId: course.categoryId == null ? "" : String(course.categoryId),
    theoryCreditHours: course.theoryCreditHours,
    practicalCreditHours: course.practicalCreditHours,
    status: course.status === "ACTIVE" ? "ACTIVE" : "INACTIVE",
    prerequisiteIds: (course.prerequisites ?? []).map((item) => item.prerequisiteCourseId),
    corequisiteIds: (course.corequisites ?? []).map((item) => item.corequisiteCourseId),
    equivalencyIds: (course.equivalencies ?? []).map((item) => item.equivalentCourseId),
    equivalencyType: course.equivalencies?.[0]?.equivalencyType ?? "EXACT",
  };
}

function courseType(theory: number, practical: number): AcademicCourse["courseType"] {
  if (theory === 0) return "LAB";
  if (practical === 0) return "THEORY";
  return "THEORY_LAB";
}

export default function CourseCatalog() {
  const queryClient = useQueryClient();
  const role = getActiveAdminRole();
  const canCreate = canPerformAdminAction("/admin/campus-erp/setup-cat", "create", role);
  const canEdit = canPerformAdminAction("/admin/campus-erp/setup-cat", "edit", role);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [courseForm, setCourseForm] = useState<CourseForm | null>(null);
  const [editingCourse, setEditingCourse] = useState<AcademicCourseDetail | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryForm | null>(null);
  const [editingCategory, setEditingCategory] = useState<AcademicCourseCategory | null>(null);
  const [readingListCourse, setReadingListCourse] = useState<AcademicCourseDetail | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const categoriesQuery = useQuery({ queryKey: ["academic-course-categories"], queryFn: getAcademicCourseCategories });
  const coursesQuery = useQuery({
    queryKey: ["academic-courses", search, status, page],
    queryFn: () => getAcademicCourses({
      q: search.trim() || undefined,
      status: status === "ALL" ? undefined : status,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
  });
  const courseOptionsQuery = useQuery({ queryKey: ["academic-course-options"], queryFn: getAcademicCourseOptions });
  const categories = categoriesQuery.data ?? [];
  const courses = coursesQuery.data?.items ?? [];
  const total = coursesQuery.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const availableCourses = useMemo(() => (courseOptionsQuery.data ?? []).filter((course) => course.status === "ACTIVE"), [courseOptionsQuery.data]);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["academic-courses"] }),
      queryClient.invalidateQueries({ queryKey: ["academic-course-options"] }),
      queryClient.invalidateQueries({ queryKey: ["academic-course-categories"] }),
    ]);
  }

  function showRequestError(reason: unknown) {
    if (reason instanceof ApiError && reason.status === 409) {
      setError("changed by someone else, reload");
      void refresh();
      return;
    }
    setError(reason instanceof Error ? reason.message : "The request could not be completed.");
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseForm || (editingCourse ? !canEdit : !canCreate)) return;
    setError("");
    setNotice("");
    const parsed = courseSchema.safeParse(courseForm);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the course details.");
      return;
    }
    const value = parsed.data;
    if ([...value.prerequisiteIds, ...value.corequisiteIds, ...value.equivalencyIds].includes(editingCourse?.id ?? -1)) {
      setError("A course cannot reference itself.");
      return;
    }
    const input = {
      code: value.code.toUpperCase(),
      name: value.name,
      categoryId: value.categoryId,
      creditHours: value.theoryCreditHours + value.practicalCreditHours,
      theoryCreditHours: value.theoryCreditHours,
      practicalCreditHours: value.practicalCreditHours,
      courseType: courseType(value.theoryCreditHours, value.practicalCreditHours),
      isCreditBearing: true,
      status: value.status,
      isActive: value.status === "ACTIVE",
    } as const;
    try {
      const saved = editingCourse
        ? await updateAcademicCourse(editingCourse.id, { ...input, version: editingCourse.version })
        : await createAcademicCourse(input);
      const current = editingCourse;
      const courseId = saved.id;
      await Promise.all([
        syncRelations(
          current?.prerequisites ?? [],
          value.prerequisiteIds,
          (item) => item.prerequisiteCourseId,
          (id) => addAcademicCoursePrerequisite(courseId, id),
          removeAcademicCoursePrerequisite,
          (item) => item.id,
        ),
        syncRelations(
          current?.corequisites ?? [],
          value.corequisiteIds,
          (item) => item.corequisiteCourseId,
          (id) => addAcademicCourseCorequisite(courseId, id),
          removeAcademicCourseCorequisite,
          (item) => item.id,
        ),
        syncRelations(
          current?.equivalencies ?? [],
          value.equivalencyIds,
          (item) => item.equivalentCourseId,
          (id) => addAcademicCourseEquivalency(courseId, id, value.equivalencyType),
          removeAcademicCourseEquivalency,
          (item) => item.id,
        ),
      ]);
      setCourseForm(null);
      setEditingCourse(null);
      setNotice(`Course ${input.code} saved.`);
      await refresh();
    } catch (reason) {
      showRequestError(reason);
      await refresh();
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!categoryForm) return;
    if (editingCategory ? !canEdit : !canCreate) return;
    setError("");
    setNotice("");
    const parsed = categorySchema.safeParse(categoryForm);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the category details.");
      return;
    }
    try {
      if (editingCategory) await updateAcademicCourseCategory(editingCategory.id, { ...parsed.data, version: editingCategory.version });
      else await createAcademicCourseCategory(parsed.data);
      setCategoryForm(null);
      setEditingCategory(null);
      setNotice(`Category ${parsed.data.name} saved.`);
      await refresh();
    } catch (reason) {
      showRequestError(reason);
      await refresh();
    }
  }

  async function toggleCourseStatus(course: AcademicCourseDetail) {
    const nextActive = course.status !== "ACTIVE";
    if (!window.confirm(`${nextActive ? "Activate" : "Deactivate"} ${course.code}?`)) return;
    setError("");
    try {
      await setAcademicCourseActive(course.id, nextActive, course.version);
      setNotice(`Course ${course.code} ${nextActive ? "activated" : "deactivated"}.`);
      await refresh();
    } catch (reason) {
      showRequestError(reason);
      await refresh();
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-52 flex-1 text-xs font-semibold text-slate-600">
            Search courses
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="pl-9" placeholder="Code or course title" />
            </div>
          </label>
          <label className="text-xs font-semibold text-slate-600">
            Status
            <select className={`${inputClass} mt-1`} value={status} onChange={(event) => { setStatus(event.target.value as StatusFilter); setPage(1); }}>
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
          <Button disabled={!canCreate} onClick={() => { setEditingCourse(null); setCourseForm({ ...emptyCourse, categoryId: categories[0] ? String(categories[0].id) : "" }); }}>
            <Plus className="mr-1 size-4" />Add course
          </Button>
          <Button variant="outline" disabled={!canCreate} onClick={() => { setEditingCategory(null); setCategoryForm({ ...emptyCategory }); }}>
            <Plus className="mr-1 size-4" />Add category
          </Button>
        </div>
        {categoriesQuery.isError && <p role="alert" className="mt-3 text-sm text-rose-700">Course categories could not be loaded.</p>}
        {notice && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
        {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      </section>

      {categories.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-slate-900">Course categories</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {categories.map((category) => (
              <li key={category.id} className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs">
                <span>{category.name}</span>
                <span className={category.isActive ? "text-emerald-700" : "text-slate-500"}>{category.isActive ? "Active" : "Inactive"}</span>
                <button
                  type="button"
                  aria-label={`Edit ${category.name}`}
                  disabled={!canEdit}
                  onClick={() => { setEditingCategory(category); setCategoryForm({ id: category.id, code: category.code, name: category.name, description: category.description ?? "", isActive: category.isActive }); }}
                >
                  <Pencil className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {courseForm && (
        <form onSubmit={(event) => void saveCourse(event)} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold">{editingCourse ? `Edit ${editingCourse.code}` : "Create course"}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-medium">Course code
              <Input required disabled={!!editingCourse} value={courseForm.code} onChange={(event) => setCourseForm({ ...courseForm, code: event.target.value })} />
            </label>
            <label className="text-sm font-medium">Course name
              <Input required value={courseForm.name} onChange={(event) => setCourseForm({ ...courseForm, name: event.target.value })} />
            </label>
            <label className="text-sm font-medium">Category
              <select required className={`${inputClass} mt-1`} value={courseForm.categoryId} onChange={(event) => setCourseForm({ ...courseForm, categoryId: event.target.value })}>
                <option value="">Select category</option>
                {categories.filter((category) => category.isActive).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">Theory credit hours
              <Input required type="number" min={0} max={30} value={courseForm.theoryCreditHours} onChange={(event) => setCourseForm({ ...courseForm, theoryCreditHours: Number(event.target.value) })} />
            </label>
            <label className="text-sm font-medium">Lab credit hours
              <Input required type="number" min={0} max={30} value={courseForm.practicalCreditHours} onChange={(event) => setCourseForm({ ...courseForm, practicalCreditHours: Number(event.target.value) })} />
            </label>
            <label className="text-sm font-medium">Status
              <select className={`${inputClass} mt-1`} value={courseForm.status} onChange={(event) => setCourseForm({ ...courseForm, status: event.target.value as CourseForm["status"] })}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>
          </div>
          {courseOptionsQuery.isLoading ? <p role="status" className="text-sm text-slate-500">Loading course references…</p>
            : courseOptionsQuery.isError ? <p role="alert" className="text-sm text-rose-700">Course references could not be loaded.</p>
              : <div className="grid gap-4 lg:grid-cols-3">
                <RelationshipPicker label="Prerequisites" items={availableCourses} value={courseForm.prerequisiteIds} excludeId={editingCourse?.id} onChange={(ids) => setCourseForm({ ...courseForm, prerequisiteIds: ids })} />
                <RelationshipPicker label="Corequisites" items={availableCourses} value={courseForm.corequisiteIds} excludeId={editingCourse?.id} onChange={(ids) => setCourseForm({ ...courseForm, corequisiteIds: ids })} />
                <div className="space-y-2">
                  <RelationshipPicker label="Equivalent courses" items={availableCourses} value={courseForm.equivalencyIds} excludeId={editingCourse?.id} onChange={(ids) => setCourseForm({ ...courseForm, equivalencyIds: ids })} />
                  <label className="text-sm font-medium">Equivalency type
                    <select className={`${inputClass} mt-1`} value={courseForm.equivalencyType} onChange={(event) => setCourseForm({ ...courseForm, equivalencyType: event.target.value as CourseForm["equivalencyType"] })}>
                      <option value="EXACT">Exact</option>
                      <option value="REPLACEMENT">Replacement</option>
                    </select>
                  </label>
                </div>
              </div>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => { setCourseForm(null); setEditingCourse(null); }}>Cancel</Button>
            <Button type="submit" disabled={editingCourse ? !canEdit : !canCreate || courseOptionsQuery.isError}>Save course</Button>
          </div>
        </form>
      )}

      {categoryForm && (
        <form onSubmit={(event) => void saveCategory(event)} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <h2 className="sm:col-span-2 text-lg font-semibold">{editingCategory ? "Edit category" : "Create category"}</h2>
          <label className="text-sm font-medium">Category code
            <Input required disabled={!!editingCategory} value={categoryForm.code} onChange={(event) => setCategoryForm({ ...categoryForm, code: event.target.value })} />
          </label>
          <label className="text-sm font-medium">Category name
            <Input required value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} />
          </label>
          <label className="text-sm font-medium sm:col-span-2">Description
            <Input value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} />
          </label>
          {editingCategory && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={categoryForm.isActive} onChange={(event) => setCategoryForm({ ...categoryForm, isActive: event.target.checked })} />Active</label>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => { setCategoryForm(null); setEditingCategory(null); }}>Cancel</Button>
            <Button type="submit" disabled={editingCategory ? !canEdit : !canCreate}>Save category</Button>
          </div>
          <p className="text-xs text-slate-500 sm:col-span-2">The backend does not expose a category delete endpoint; categories can be deactivated instead.</p>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {coursesQuery.isLoading ? <p role="status" className="p-8 text-center text-slate-500">Loading courses…</p>
          : coursesQuery.isError ? <p role="alert" className="p-8 text-center text-rose-700">Courses could not be loaded. {coursesQuery.error instanceof Error ? coursesQuery.error.message : ""}</p>
            : <Table>
              <TableHeader><TableRow className="bg-slate-50"><TableHead>Code</TableHead><TableHead>Course</TableHead><TableHead>Category</TableHead><TableHead>Credits (Theory + Lab)</TableHead><TableHead>Status</TableHead><TableHead>Prerequisites</TableHead><TableHead>Corequisites</TableHead><TableHead>Equivalencies</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {courses.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell className="font-semibold">{course.code}</TableCell>
                    <TableCell>{course.name}</TableCell>
                    <TableCell>{course.category?.name ?? "Uncategorized"}</TableCell>
                    <TableCell>{course.theoryCreditHours} + {course.practicalCreditHours} ({course.creditHours})</TableCell>
                    <TableCell><Badge variant="secondary">{course.status}</Badge></TableCell>
                    <TableCell>{(course.prerequisites ?? []).map((item) => item.prerequisiteCourse?.code ?? item.prerequisiteCourseId).join(", ") || "—"}</TableCell>
                    <TableCell>{(course.corequisites ?? []).map((item) => item.corequisiteCourse?.code ?? item.corequisiteCourseId).join(", ") || "—"}</TableCell>
                    <TableCell>{(course.equivalencies ?? []).map((item) => item.equivalentCourse?.code ?? item.equivalentCourseId).join(", ") || "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="ghost" title={`Reading list for ${course.code}`} onClick={() => setReadingListCourse(course)}><BookOpen className="size-4 text-blue-600" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Edit ${course.code}`} disabled={!canEdit} onClick={() => { setEditingCourse(course); setCourseForm(toCourseForm(course)); }}><Pencil className="size-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label={`${course.status === "ACTIVE" ? "Deactivate" : "Activate"} ${course.code}`} disabled={!canEdit} onClick={() => void toggleCourseStatus(course)}><Trash2 className="size-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {!courses.length && <TableRow><TableCell colSpan={9} className="py-10 text-center text-slate-500">No courses match this search and status.</TableCell></TableRow>}
              </TableBody>
            </Table>}
        {!coursesQuery.isLoading && !coursesQuery.isError && <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
          <span>{total} course{total === 1 ? "" : "s"}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
            <span>Page {page} of {pageCount}</span>
            <Button variant="outline" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>Next</Button>
          </div>
        </div>}
      </section>

      {readingListCourse && (
        <CourseReadingListModal
          courseId={readingListCourse.id}
          courseCode={readingListCourse.code}
          courseName={readingListCourse.name}
          onClose={() => setReadingListCourse(null)}
          canManage={canEdit}
        />
      )}
    </div>
  );
}
