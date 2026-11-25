import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiDataClient, ApiError } from "@/services/apiClient";
import { endpoints } from "@/services/endpoints";
import { getApiErrorMessage } from "@/services/apiErrors";
import { canPerformAdminAction } from "@/admin/access/adminAccess";

type Envelope<T> = { success: boolean; message: string; data: T; meta?: { total?: number; limit?: number; offset?: number } };
type Program = { id: number; code: string; name: string };
type Course = { id: number; code: string; name: string; creditHours: number; status: string };
type Semester = { id: number; code: string; name: string };
type Allocation = { id: number; courseId: number; classification: string; isMandatory: boolean; course?: Course };
type ElectiveGroup = { id: number; code: string; name: string; minimumCourses: number; maximumCourses: number; requiredCredits: number };
type CurriculumSemester = { id: number; semesterNumber: number; name: string; minimumCredits: number; maximumCredits: number; courses: Allocation[]; electiveGroups?: ElectiveGroup[] };
type CurriculumVersion = { id: number; curriculumId: number; versionNumber: number; name: string; status: string; version: number; effectiveFrom: string; semesters?: CurriculumSemester[]; history?: Array<{ action: string; fromStatus?: string; toStatus?: string; createdAt?: string }> };
type Curriculum = { id: number; programId: number; code: string; name: string; versions?: CurriculumVersion[] };
type Offering = { id: number; courseId: number; semesterId: number; offeringCode?: string | null; status: string; course?: Course; semester?: Semester; sections?: Array<{ id: number; sectionCode: string; capacity: number; status: string }> };

const curriculumSchema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(2) });
const versionSchema = z.object({ versionNumber: z.coerce.number().int().positive(), name: z.string().trim().min(2), effectiveFrom: z.string().date() });
const semesterSchema = z.object({ semesterNumber: z.coerce.number().int().positive(), name: z.string().trim().min(1), minimumCredits: z.coerce.number().int().nonnegative(), maximumCredits: z.coerce.number().int().positive() }).refine((value) => value.minimumCredits <= value.maximumCredits, "Minimum credits cannot exceed maximum credits.");
const electiveGroupSchema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(1), minimumCourses: z.coerce.number().int().nonnegative(), maximumCourses: z.coerce.number().int().positive(), requiredCredits: z.coerce.number().int().nonnegative() }).refine((value) => value.minimumCourses <= value.maximumCourses, "Minimum courses cannot exceed maximum courses.");
const offeringSchema = z.object({ courseId: z.coerce.number().int().positive(), semesterId: z.coerce.number().int().positive(), offeringPurpose: z.enum(["REGULAR", "REPEAT", "REMEDIAL", "DEFICIENCY", "ACCELERATED", "SPECIAL"]) });
const sectionSchema = z.object({ sectionCode: z.string().trim().min(1), capacity: z.coerce.number().int().positive() });

async function getData<T>(path: string, params?: Record<string, unknown>) {
  const response = await apiDataClient.get<Envelope<T>>(path, { params });
  return response.data;
}
async function send<T>(method: "post" | "patch" | "delete", path: string, body?: unknown) {
  const response = method === "delete"
    ? await apiDataClient.delete<Envelope<T>>(path)
    : method === "patch"
      ? await apiDataClient.patch<Envelope<T>>(path, body)
      : await apiDataClient.post<Envelope<T>>(path, body);
  return response.data.data;
}

const fieldClass = "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm";
const buttonClass = "rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";

export default function CurriculumOfferingsPage() {
  const client = useQueryClient();
  const [tab, setTab] = useState<"curricula" | "offerings">("curricula");
  const [programId, setProgramId] = useState<number | "">("");
  const [curriculumId, setCurriculumId] = useState<number | "">("");
  const [versionId, setVersionId] = useState<number | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [newCurriculum, setNewCurriculum] = useState({ code: "", name: "" });
  const [newVersion, setNewVersion] = useState({ versionNumber: 1, name: "", effectiveFrom: "" });
  const [newSemester, setNewSemester] = useState({ semesterNumber: 1, name: "", minimumCredits: 0, maximumCredits: 0 });
  const [electiveSemesterId, setElectiveSemesterId] = useState<number | "">("");
  const [newElectiveGroup, setNewElectiveGroup] = useState({ code: "", name: "", minimumCourses: 0, maximumCourses: 1, requiredCredits: 0 });
  const [courseId, setCourseId] = useState<number | "">("");
  const [classification, setClassification] = useState<"CORE" | "ELECTIVE">("CORE");
  const [electiveGroupId, setElectiveGroupId] = useState<number | "">("");
  const [newOffering, setNewOffering] = useState({ courseId: 0, semesterId: 0, offeringPurpose: "REGULAR" as const });
  const [sectionFor, setSectionFor] = useState<number | "">("");
  const [newSection, setNewSection] = useState({ sectionCode: "", capacity: 1 });

  const programs = useQuery({ queryKey: ["curriculum-programs"], queryFn: () => getData<Program[]>(endpoints.admin.academicPrograms) });
  const courses = useQuery({ queryKey: ["offering-courses", search, page], queryFn: () => getData<Course[]>(endpoints.admin.courses, { q: search, limit: 25, offset: page * 25 }) });
  const semesters = useQuery({ queryKey: ["offering-semesters"], queryFn: () => getData<Semester[]>(endpoints.admin.semesters, { limit: 200, offset: 0 }) });
  const curricula = useQuery({
    queryKey: ["program-curricula", programId],
    queryFn: () => getData<Curriculum[]>(endpoints.admin.programCurricula(Number(programId))),
    enabled: tab === "curricula" && programId !== "",
  });
  const versions = useQuery({
    queryKey: ["curriculum-versions", curriculumId],
    queryFn: () => getData<CurriculumVersion[]>(endpoints.admin.curriculumVersions(Number(curriculumId))),
    enabled: curriculumId !== "",
  });
  const selectedVersion = useQuery({
    queryKey: ["curriculum-version", versionId],
    queryFn: () => getData<CurriculumVersion>(endpoints.admin.curriculumVersion(Number(versionId))),
    enabled: versionId !== "",
  });
  const compliance = useQuery({
    queryKey: ["curriculum-compliance", versionId],
    queryFn: () => getData<Record<string, unknown>>(endpoints.admin.curriculumHecCompliance(Number(versionId))),
    enabled: versionId !== "",
  });
  const offerings = useQuery({
    queryKey: ["course-offerings", search, page],
    queryFn: () => getData<Offering[]>(endpoints.admin.courseOfferings, { q: search, limit: 25, offset: page * 25 }),
    enabled: tab === "offerings",
  });
  const selectedProgram = useMemo(() => programs.data?.data.find((item) => item.id === programId), [programId, programs.data]);

  async function mutateAction(action: () => Promise<unknown>, success: string, keys: ReadonlyArray<readonly unknown[]>) {
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      keys.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 409) {
        setError("This record was changed by someone else. Reload and try again.");
        keys.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
      } else setError(getApiErrorMessage(reason, "The request could not be completed."));
    }
  }

  const createCurriculum = async () => {
    const parsed = curriculumSchema.safeParse(newCurriculum);
    if (!parsed.success || programId === "") return setError(parsed.success ? "Select a programme." : parsed.error.issues[0]?.message ?? "Invalid curriculum.");
    await mutateAction(() => send("post", endpoints.admin.programCurricula(Number(programId)), { ...parsed.data, isActive: true }), "Curriculum created.", [["program-curricula", programId]]);
    setNewCurriculum({ code: "", name: "" });
  };
  const createVersion = async () => {
    const parsed = versionSchema.safeParse(newVersion);
    if (!parsed.success || curriculumId === "") return setError(parsed.success ? "Select a curriculum." : parsed.error.issues[0]?.message ?? "Invalid version.");
    await mutateAction(() => send("post", endpoints.admin.curriculumVersions(Number(curriculumId)), { ...parsed.data }), "Draft version created.", [["curriculum-versions", curriculumId]]);
    setNewVersion((value) => ({ ...value, versionNumber: value.versionNumber + 1, name: "" }));
  };
  const addSemester = async () => {
    const parsed = semesterSchema.safeParse(newSemester);
    if (!parsed.success || versionId === "") return setError(parsed.success ? "Select a curriculum version." : parsed.error.issues[0]?.message ?? "Invalid semester.");
    await mutateAction(() => send("post", endpoints.admin.curriculumVersionSemesters(Number(versionId)), parsed.data), "Semester added.", [["curriculum-version", versionId]]);
    setNewSemester((value) => ({ ...value, semesterNumber: value.semesterNumber + 1, name: "" }));
  };
  const addElectiveGroup = async () => {
    const parsed = electiveGroupSchema.safeParse(newElectiveGroup);
    if (!parsed.success || electiveSemesterId === "") return setError(parsed.success ? "Select a curriculum semester." : parsed.error.issues[0]?.message ?? "Invalid elective group.");
    await mutateAction(() => send("post", endpoints.admin.curriculumSemesterGroups(Number(electiveSemesterId)), parsed.data), "Elective group added.", [["curriculum-version", versionId]]);
    setNewElectiveGroup({ ...newElectiveGroup, code: "", name: "" });
    setElectiveSemesterId("");
  };
  const addCourse = async (semesterId: number) => {
    if (courseId === "") return setError("Select a course to add.");
    const currentCount = selectedVersion.data?.data.semesters?.find((semester) => semester.id === semesterId)?.courses.length ?? 0;
    await mutateAction(() => send("post", endpoints.admin.curriculumSemesterCourses(semesterId), {
      courseId: Number(courseId), classification, isMandatory: classification === "CORE", displayOrder: currentCount + 1,
      electiveGroupId: classification === "ELECTIVE" && electiveGroupId !== "" ? Number(electiveGroupId) : null,
    }), "Course added to curriculum.", [["curriculum-version", versionId]]);
  };
  const doWorkflow = (action: "submit" | "approve" | "publish" | "archive") => {
    const version = selectedVersion.data?.data;
    if (!version) return setError("Select a curriculum version and reload its latest state.");
    const path = action === "submit" ? endpoints.admin.curriculumSubmit(Number(versionId))
      : action === "approve" ? endpoints.admin.curriculumApprove(Number(versionId))
        : action === "publish" ? endpoints.admin.curriculumPublish(Number(versionId))
          : endpoints.admin.curriculumArchive(Number(versionId));
    const actionLabel = action === "submit" ? "submitted" : `${action}d`;
    const body = action === "archive" ? { expectedVersion: version.version } : {};
    void mutateAction(() => send("post", path, body), `Version ${actionLabel}.`, [["curriculum-version", versionId], ["curriculum-versions", curriculumId]]);
  };
  const createOffering = async () => {
    const parsed = offeringSchema.safeParse(newOffering);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Invalid offering.");
    await mutateAction(() => send("post", endpoints.admin.courseOfferings, parsed.data), "Course offering created.", [["course-offerings"]]);
  };
  const addSection = async () => {
    const parsed = sectionSchema.safeParse(newSection);
    if (!parsed.success || sectionFor === "") return setError(parsed.success ? "Select an offering." : parsed.error.issues[0]?.message ?? "Invalid section.");
    await mutateAction(() => send("post", endpoints.admin.courseOfferingSections(Number(sectionFor)), parsed.data), "Section created.", [["course-offerings"]]);
    setNewSection({ sectionCode: "", capacity: 1 });
    setSectionFor("");
  };

  const readOnly = ["PUBLISHED", "PENDING_REVIEW", "APPROVED", "ARCHIVED", "SUPERSEDED"].includes(selectedVersion.data?.data.status ?? "");
  const versionStatus = selectedVersion.data?.data.status;
  const canCreate = canPerformAdminAction("/admin/campus-erp/setup-acad", "create");
  const canEdit = canPerformAdminAction("/admin/campus-erp/setup-acad", "edit");
  const canDelete = canPerformAdminAction("/admin/campus-erp/setup-acad", "delete");

  return <div className="space-y-5">
    <header><h2 className="text-xl font-bold">Curriculum &amp; Course Offerings</h2><p className="mt-1 text-sm text-slate-500">Manage curriculum versions, compliance and course offerings using academic API records.</p></header>
    <nav className="flex gap-2"><button className={`${buttonClass} ${tab !== "curricula" ? "bg-slate-500" : ""}`} onClick={() => setTab("curricula")}>Curricula</button><button className={`${buttonClass} ${tab !== "offerings" ? "bg-slate-500" : ""}`} onClick={() => setTab("offerings")}>Course offerings</button></nav>
    {(error || selectedVersion.error || curricula.error || offerings.error) && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error || getApiErrorMessage(selectedVersion.error ?? curricula.error ?? offerings.error, "Unable to load academic records.")}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

    {tab === "curricula" ? <div className="space-y-4">
      <section className="rounded-xl border bg-white p-4">
        <label className="block text-xs font-semibold">Programme
          <select className={`${fieldClass} mt-1 block w-full sm:max-w-lg`} value={programId} onChange={(event) => { setProgramId(event.target.value ? Number(event.target.value) : ""); setCurriculumId(""); setVersionId(""); }}>
            <option value="">Select a programme</option>{programs.data?.data.map((program) => <option key={program.id} value={program.id}>{program.code} · {program.name}</option>)}
          </select>
        </label>
        {programs.isPending && <p className="mt-2 text-sm text-slate-500">Loading programmes…</p>}
      </section>
      {programId !== "" && <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Curricula · {selectedProgram?.name}</h3>
          <div className="mt-3 flex flex-wrap gap-2"><input className={fieldClass} placeholder="Curriculum code" value={newCurriculum.code} onChange={(event) => setNewCurriculum({ ...newCurriculum, code: event.target.value })} /><input className={fieldClass} placeholder="Curriculum name" value={newCurriculum.name} onChange={(event) => setNewCurriculum({ ...newCurriculum, name: event.target.value })} /><button className={buttonClass} onClick={() => void createCurriculum()}>Create</button></div>
          {curricula.isPending ? <p className="mt-3 text-sm text-slate-500">Loading curricula…</p> : curricula.data?.data.length ? <div className="mt-3 space-y-2">{curricula.data.data.map((item) => <button key={item.id} onClick={() => { setCurriculumId(item.id); setVersionId(""); }} className={`block w-full rounded-lg border p-3 text-left text-sm ${curriculumId === item.id ? "border-blue-500 bg-blue-50" : ""}`}><strong>{item.code}</strong> · {item.name}</button>)}</div> : <p className="mt-3 text-sm text-slate-500">No curricula for this programme yet.</p>}
        </div>
        <div className="rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Versions</h3>
          {curriculumId === "" ? <p className="mt-3 text-sm text-slate-500">Select a curriculum to manage its versions.</p> : <>
            <div className="mt-3 grid gap-2 sm:grid-cols-3"><input className={fieldClass} type="number" min="1" value={newVersion.versionNumber} onChange={(event) => setNewVersion({ ...newVersion, versionNumber: Number(event.target.value) })} aria-label="Version number" /><input className={fieldClass} placeholder="Version name" value={newVersion.name} onChange={(event) => setNewVersion({ ...newVersion, name: event.target.value })} /><input className={fieldClass} type="date" value={newVersion.effectiveFrom} onChange={(event) => setNewVersion({ ...newVersion, effectiveFrom: event.target.value })} /><button className={`${buttonClass} sm:col-span-3`} onClick={() => void createVersion()}>Create draft version</button></div>
            {versions.data?.data.map((item) => <button key={item.id} onClick={() => setVersionId(item.id)} className={`mt-2 block w-full rounded-lg border p-3 text-left text-sm ${versionId === item.id ? "border-blue-500 bg-blue-50" : ""}`}>v{item.versionNumber} · {item.name} <span className="float-right rounded bg-slate-100 px-2 py-0.5 text-xs">{item.status}</span></button>)}
            {versions.data?.data.length === 0 && <p className="mt-3 text-sm text-slate-500">No curriculum versions.</p>}
          </>}
        </div>
      </section>}
      {versionId !== "" && selectedVersion.data?.data && <section className="space-y-4 rounded-xl border bg-white p-4">
        {readOnly && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">This {versionStatus?.toLowerCase()} curriculum version is read-only.</p>}
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{selectedVersion.data.data.name} · v{selectedVersion.data.data.versionNumber}</h3><p className="text-xs text-slate-500">Status: {selectedVersion.data.data.status} · Version token: {selectedVersion.data.data.version}</p></div><div className="flex flex-wrap gap-2">
          {selectedVersion.data.data.status === "DRAFT" && canCreate && <button className={buttonClass} onClick={() => doWorkflow("submit")}>Submit for review</button>}
          {selectedVersion.data.data.status === "PENDING_REVIEW" && canEdit && <button className={buttonClass} onClick={() => doWorkflow("approve")}>Approve</button>}
          {selectedVersion.data.data.status === "APPROVED" && canEdit && <button className={buttonClass} onClick={() => doWorkflow("publish")}>Publish</button>}
          {["PUBLISHED", "SUPERSEDED"].includes(selectedVersion.data.data.status) && canDelete && <button className={buttonClass} onClick={() => doWorkflow("archive")}>Archive</button>}
        </div></div>
        <div className="rounded-lg border p-3"><h4 className="text-sm font-semibold">Programme compliance</h4>{compliance.isPending ? <p className="mt-2 text-sm text-slate-500">Loading compliance…</p> : compliance.isError ? <p role="alert" className="mt-2 text-sm text-rose-700">{getApiErrorMessage(compliance.error, "Compliance data is unavailable.")}</p> : <pre className="mt-2 overflow-auto text-xs">{JSON.stringify(compliance.data?.data, null, 2)}</pre>}</div>
        {!readOnly && <div className="grid gap-2 sm:grid-cols-5"><input className={fieldClass} type="number" min="1" value={newSemester.semesterNumber} onChange={(event) => setNewSemester({ ...newSemester, semesterNumber: Number(event.target.value) })} aria-label="Semester number" /><input className={fieldClass} placeholder="Semester name" value={newSemester.name} onChange={(event) => setNewSemester({ ...newSemester, name: event.target.value })} /><input className={fieldClass} type="number" min="0" placeholder="Minimum credits" value={newSemester.minimumCredits} onChange={(event) => setNewSemester({ ...newSemester, minimumCredits: Number(event.target.value) })} /><input className={fieldClass} type="number" min="1" placeholder="Maximum credits" value={newSemester.maximumCredits} onChange={(event) => setNewSemester({ ...newSemester, maximumCredits: Number(event.target.value) })} /><button className={buttonClass} onClick={() => void addSemester()}>Add semester</button></div>}
        {!readOnly && <section className="grid gap-2 rounded-lg border p-3 sm:grid-cols-6"><select className={fieldClass} value={electiveSemesterId} onChange={(event) => setElectiveSemesterId(event.target.value ? Number(event.target.value) : "")}><option value="">Semester for elective group</option>{(selectedVersion.data.data.semesters ?? []).map((semester) => <option key={semester.id} value={semester.id}>{semester.name}</option>)}</select><input className={fieldClass} placeholder="Group code" value={newElectiveGroup.code} onChange={(event) => setNewElectiveGroup({ ...newElectiveGroup, code: event.target.value })} /><input className={fieldClass} placeholder="Group name" value={newElectiveGroup.name} onChange={(event) => setNewElectiveGroup({ ...newElectiveGroup, name: event.target.value })} /><input className={fieldClass} type="number" min="0" value={newElectiveGroup.minimumCourses} onChange={(event) => setNewElectiveGroup({ ...newElectiveGroup, minimumCourses: Number(event.target.value) })} aria-label="Minimum elective courses" /><input className={fieldClass} type="number" min="1" value={newElectiveGroup.maximumCourses} onChange={(event) => setNewElectiveGroup({ ...newElectiveGroup, maximumCourses: Number(event.target.value) })} aria-label="Maximum elective courses" /><button className={buttonClass} onClick={() => void addElectiveGroup()}>Add elective group</button></section>}
        {(selectedVersion.data.data.semesters ?? []).map((semester) => <div key={semester.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold">Semester {semester.semesterNumber} · {semester.name}</h4><p className="text-xs text-slate-500">{semester.minimumCredits}–{semester.maximumCredits} credits</p></div>{!readOnly && <div className="flex flex-wrap gap-2"><select className={fieldClass} value={courseId} onChange={(event) => setCourseId(event.target.value ? Number(event.target.value) : "")}><option value="">Select course</option>{courses.data?.data.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}</select><select className={fieldClass} value={classification} onChange={(event) => { setClassification(event.target.value as typeof classification); setElectiveGroupId(""); }}><option value="CORE">Core</option><option value="ELECTIVE">Elective</option></select>{classification === "ELECTIVE" && <select className={fieldClass} value={electiveGroupId} onChange={(event) => setElectiveGroupId(event.target.value ? Number(event.target.value) : "")}><option value="">Select elective group</option>{(semester.electiveGroups ?? []).map((group) => <option key={group.id} value={group.id}>{group.code} · {group.name}</option>)}</select>}<button className={buttonClass} onClick={() => void addCourse(semester.id)}>Add course</button></div>}</div><ul className="mt-3 space-y-1 text-sm">{semester.courses.map((allocation) => <li key={allocation.id}>{allocation.course?.code ?? allocation.courseId} · {allocation.course?.name ?? "Course"} <span className="text-xs text-slate-500">({allocation.classification})</span></li>)}</ul>{semester.courses.length === 0 && <p className="mt-2 text-sm text-slate-500">No courses assigned.</p>}</div>)}
        {(selectedVersion.data.data.history ?? []).length > 0 && <details><summary className="cursor-pointer text-sm font-semibold">Version history</summary><ul className="mt-2 space-y-1 text-xs text-slate-600">{selectedVersion.data.data.history?.map((row, index) => <li key={`${row.action}-${index}`}>{row.action}: {row.fromStatus ?? "—"} → {row.toStatus ?? "—"} {row.createdAt ?? ""}</li>)}</ul></details>}
      </section>}
    </div> : <div className="space-y-4">
      <section className="grid gap-2 rounded-xl border bg-white p-4 sm:grid-cols-4">
        <input className={fieldClass} placeholder="Search course or offering" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
        <select className={fieldClass} value={newOffering.courseId || ""} onChange={(event) => setNewOffering({ ...newOffering, courseId: Number(event.target.value) })}><option value="">Select course</option>{courses.data?.data.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}</select>
        <select className={fieldClass} value={newOffering.semesterId || ""} onChange={(event) => setNewOffering({ ...newOffering, semesterId: Number(event.target.value) })}><option value="">Select semester</option>{semesters.data?.data.map((semester) => <option key={semester.id} value={semester.id}>{semester.code} · {semester.name}</option>)}</select>
        <select className={fieldClass} value={newOffering.offeringPurpose} onChange={(event) => setNewOffering({ ...newOffering, offeringPurpose: event.target.value as typeof newOffering.offeringPurpose })}><option>REGULAR</option><option>REPEAT</option><option>REMEDIAL</option><option>DEFICIENCY</option><option>ACCELERATED</option><option>SPECIAL</option></select>
        <button className={`${buttonClass} sm:col-span-4`} onClick={() => void createOffering()}>Create course offering</button>
      </section>
      {offerings.isPending ? <p className="rounded-xl border bg-white p-5 text-sm text-slate-500">Loading course offerings…</p> : offerings.data?.data.length ? offerings.data.data.map((offering) => <article key={offering.id} className="rounded-xl border bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{offering.course?.code ?? offering.courseId} · {offering.course?.name ?? "Course"}</h3><p className="text-xs text-slate-500">{offering.semester?.name ?? `Semester ${offering.semesterId}`} · {offering.offeringCode ?? "No offering code"} · {offering.status}</p></div><button className="rounded-lg border px-3 py-2 text-sm" onClick={() => setSectionFor(offering.id)}>Add section</button></div><ul className="mt-3 flex flex-wrap gap-2">{(offering.sections ?? []).map((section) => <li key={section.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs">{section.sectionCode} · {section.capacity} seats · {section.status}</li>)}</ul></article>) : <p className="rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">No course offerings match your search.</p>}
      <div className="flex justify-between"><button className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button><span className="self-center text-xs text-slate-500">Page {page + 1}</span><button className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40" disabled={(offerings.data?.data.length ?? 0) < 25 || (page + 1) * 25 >= (offerings.data?.meta?.total ?? 0)} onClick={() => setPage((value) => value + 1)}>Next</button></div>
      {sectionFor !== "" && <section className="rounded-xl border bg-white p-4"><h3 className="font-semibold">Add offering section</h3><div className="mt-3 flex flex-wrap gap-2"><input className={fieldClass} placeholder="Section code" value={newSection.sectionCode} onChange={(event) => setNewSection({ ...newSection, sectionCode: event.target.value })} /><input className={fieldClass} type="number" min="1" value={newSection.capacity} onChange={(event) => setNewSection({ ...newSection, capacity: Number(event.target.value) })} /><button className={buttonClass} onClick={() => void addSection()}>Save section</button><button className="rounded-lg border px-3 py-2 text-sm" onClick={() => setSectionFor("")}>Cancel</button></div></section>}
    </div>}
  </div>;
}
