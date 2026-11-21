import { useEffect, useRef, useState } from "react";
import { Check, Eye, Layers, Pencil, Search, Trash2, X } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { ProgramMaster, STUDY_MODES, replaceProgramMaster, upsertProgramMaster } from "@/apps/campus-erp/store/programMasterSlice";
import { replaceAcademicOrganization } from "@/apps/campus-erp/store/orgSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { Detail, Notice, NoticeState, PAGE_SIZE, Pager, StatusBadge, StatusToggle } from "./OrgShared";
import { getApiErrorMessage } from "@/services/apiErrors";
import {
  createAcademicProgram,
  getAcademicDegrees,
  getAcademicOrganization,
  getAcademicPrograms,
  updateAcademicProgram,
  type AcademicProgramInput,
} from "@/services/academicStructureService";
import type { Degree as ApiDegree } from "@/types/academicStructure";

const PLACEHOLDER = "Select an option";
const blank = (): ProgramMaster => ({ id: "", code: "", name: "", shortName: "", facultyId: "", departmentId: "", degreeId: "", hecCode: "", academicLevel: "BS 4-Year", totalCreditHours: 132, durationYears: 4, totalSemesters: 8, studyMode: "Regular", eligibility: "50% in HSSC or equivalent", minimumPercentage: 50, allowedShifts: ["Morning", "Evening"], maximumIntake: 60, description: "", status: "Active", createdAt: 0, updatedAt: 0 });

export default function ProgramMasterTab() {
  const { list } = useAppSelector((s) => s.programMaster), { depts } = useAppSelector((s) => s.org);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [degrees, setDegrees] = useState<ApiDegree[]>([]);
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [apiError, setApiError] = useState("");
  const [retry, setRetry] = useState(0);
  const [form, setForm] = useState(blank()), [editingId, setEditingId] = useState<string | null>(null), [notice, setNotice] = useState<NoticeState>(null), [q, setQ] = useState(""), [page, setPage] = useState(1), [viewing, setViewing] = useState<ProgramMaster | null>(null), [deleting, setDeleting] = useState<ProgramMaster | null>(null);
  const formRef = useRef<HTMLDivElement>(null), editing = !!editingId;
  useEffect(() => {
    let active = true;
    setLoading(true);
    setApiError("");
    Promise.all([getAcademicPrograms(), getAcademicOrganization(), getAcademicDegrees()])
      .then(([programs, organization, apiDegrees]) => {
        if (!active) return;
        dispatch(replaceProgramMaster(programs));
        dispatch(replaceAcademicOrganization(organization));
        setDegrees(apiDegrees);
      })
      .catch((requestError: unknown) => {
        if (active) {
          dispatch(replaceProgramMaster([]));
          dispatch(replaceAcademicOrganization({ faculties: [], departments: [] }));
          setDegrees([]);
          setApiError(getApiErrorMessage(requestError, "Unable to load degree programmes from the backend."));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dispatch, retry]);
  const deptName = (id: string) => depts.find((d) => d.code === id)?.name ?? "Unknown department";
  const degreeName = (id: string) => degrees.find((d) => String(d.id) === id)?.name ?? "Unknown degree";
  const activeDepts = depts.filter((d) => d.status === "Active" || d.code === form.departmentId), activeDegrees = degrees.filter((d) => d.isActive || String(d.id) === form.degreeId);
  const term = q.trim().toLowerCase(), filtered = [...list].sort((a, b) => b.createdAt - a.createdAt).filter((p) => !term || [p.code, p.name, p.shortName, deptName(p.departmentId), degreeName(p.degreeId), p.studyMode, p.status].join(" ").toLowerCase().includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), cur = Math.min(page, pageCount), rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const code = form.code.trim().toUpperCase(), name = form.name.trim(), shortName = form.shortName.trim();
  const err = !code || !name || !shortName ? "Program code, name and short name are required." : !/^[A-Z0-9_-]+$/.test(code) ? "Program code may only contain letters, numbers, hyphen and underscore." : list.some((p) => p.id !== editingId && p.code.toLowerCase() === code.toLowerCase()) ? "This program code is already used." : !form.departmentId ? "Select a department." : !depts.some((department) => department.code === form.departmentId && department.apiId != null) ? "Select a valid backend department." : !form.degreeId ? "Select a degree." : !degrees.some((degree) => String(degree.id) === form.degreeId) ? "Select a valid backend degree." : !form.hecCode.trim() ? "HEC program code is required." : !Number.isInteger(form.durationYears) || form.durationYears < 1 ? "Duration must be a positive whole number." : !Number.isInteger(form.totalSemesters) || form.totalSemesters < 1 ? "Total semesters must be a positive whole number." : !Number.isInteger(form.totalCreditHours) || form.totalCreditHours < 1 ? "Total credit hours must be a positive whole number." : !(form.minimumPercentage >= 0 && form.minimumPercentage <= 100) ? "Minimum eligibility percentage must be between 0 and 100." : !form.allowedShifts.length ? "Select at least one admission shift." : !Number.isInteger(form.maximumIntake) || form.maximumIntake < 1 ? "Maximum intake must be at least one seat." : "";
  const reset = () => { setForm(blank()); setEditingId(null); };
  const save = async () => {
    if (err || saving) return;
    const department = depts.find((item) => item.code === form.departmentId);
    const degree = degrees.find((item) => String(item.id) === form.degreeId);
    if (department?.apiId == null || !degree) {
      setApiError("Choose a valid department and degree loaded from the backend.");
      return;
    }
    const facultyId = Number(department.facultyId);
    const input: AcademicProgramInput = {
      departmentId: department.apiId,
      ...(Number.isSafeInteger(facultyId) && facultyId > 0 ? { facultyId } : {}),
      degreeId: degree.id,
      code,
      name,
      shortName,
      hecCode: form.hecCode.trim(),
      academicLevel: form.academicLevel,
      studyMode: form.studyMode,
      minimumPercentage: form.minimumPercentage,
      allowedShifts: form.allowedShifts,
      description: form.description.trim() || null,
      creditHours: form.totalCreditHours,
      totalSemesters: form.totalSemesters,
      durationValue: form.durationYears,
      durationUnit: "YEARS",
      approvedIntakeCapacity: form.maximumIntake,
      entryRequirement: form.eligibility.trim(),
      isCreditBearing: true,
      programmeStatus: form.status === "Active" ? "ACTIVE" : "PHASED_OUT",
      isActive: form.status === "Active",
    };
    setSaving(true);
    setApiError("");
    try {
      const saved = editingId
        ? await updateAcademicProgram(Number(editingId), input)
        : await createAcademicProgram(input);
      dispatch(upsertProgramMaster(saved));
      reset();
      setQ("");
      setPage(1);
      setNotice({ kind: "ok", text: `${code} ${editing ? "updated in" : "created in"} the backend.` });
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, "Unable to save the programme."));
    } finally {
      setSaving(false);
    }
  };
  const select = (value: string | number, key: "departmentId" | "degreeId") => setForm((f) => ({ ...f, [key]: value === PLACEHOLDER ? "" : String(value) }));
  const confirmDelete = async () => {
    if (!deleting || saving) return;
    setSaving(true);
    setApiError("");
    try {
      const id = Number(deleting.id);
      if (!Number.isSafeInteger(id) || id < 1) throw new Error("This programme does not have a valid backend ID.");
      const saved = await updateAcademicProgram(id, {
        isActive: false,
        programmeStatus: "PHASED_OUT",
      });
      dispatch(upsertProgramMaster(saved));
      setDeleting(null);
      setNotice({ kind: "ok", text: `${deleting.code} deactivated in the backend; linked records are preserved.` });
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, `Unable to deactivate ${deleting.code}.`));
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <p role="status" className="rounded-2xl bg-white p-5 text-sm text-slate-600">Loading programmes from the academic backend…</p>;
  if (apiError && list.length === 0) return <section role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
    <p className="font-semibold">Unable to load degree programmes</p>
    <p className="mt-1">{apiError}</p>
    <button className="mt-3 rounded-lg bg-rose-700 px-3 py-2 font-semibold text-white" onClick={() => setRetry((value) => value + 1)}>Retry</button>
  </section>;
  return <div className="space-y-6">
    {apiError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{apiError}</p>}
    <div ref={formRef} className="scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4"><div className="flex size-10 items-center justify-center rounded-2xl bg-brand text-white"><Layers className="size-5" /></div><div><h3 className="font-semibold">{editing ? `Edit Program · ${form.code}` : "Add New Program"}</h3><p className="text-xs text-ink/60">Program Information</p></div></div>
      <div className="space-y-4 p-5"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field l="Program Code *"><Input disabled={editing} placeholder="BSCS" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field><Field l="Program Name *"><Input placeholder="BS Computer Science" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field l="Short Name *"><Input placeholder="BSCS" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} /></Field>
        <Field l="Department *"><Pick v={form.departmentId ? `${form.departmentId} · ${deptName(form.departmentId)}` : PLACEHOLDER} set={(v) => { const departmentId = v.split(" · ")[0]; setForm({ ...form, departmentId, facultyId: depts.find((d) => d.code === departmentId)?.facultyId ?? "" }); }} opts={[PLACEHOLDER, ...activeDepts.map((d) => `${d.code} · ${d.name}`)]} /></Field><Field l="Degree *"><Pick v={form.degreeId ? `${form.degreeId} · ${degreeName(form.degreeId)}` : PLACEHOLDER} set={(v) => { const selected = activeDegrees.find((d) => `${d.id} · ${d.name}` === v); select(selected?.id ?? "", "degreeId"); }} opts={[PLACEHOLDER, ...activeDegrees.map((d) => `${d.id} · ${d.name}`)]} /></Field><Field l="HEC Program Code *"><Input placeholder="HEC-BSCS-01" value={form.hecCode} onChange={(e) => setForm({ ...form, hecCode: e.target.value.toUpperCase() })} /></Field><Field l="Academic Level *"><Pick v={form.academicLevel} set={(v) => setForm({ ...form, academicLevel: v })} opts={["BS 4-Year", "MS/MPhil", "PhD"]} /></Field><Field l="Total Credit Hours *"><Input type="number" min={1} step={1} value={form.totalCreditHours} onChange={(e) => setForm({ ...form, totalCreditHours: Number(e.target.value) })} /></Field><Field l="Duration (Years) *"><Input type="number" min={1} step={1} value={form.durationYears} onChange={(e) => setForm({ ...form, durationYears: Number(e.target.value) })} /></Field><Field l="Total Semesters *"><Input type="number" min={1} step={1} value={form.totalSemesters} onChange={(e) => setForm({ ...form, totalSemesters: Number(e.target.value) })} /></Field><Field l="Study Mode *"><Pick v={form.studyMode} set={(v) => setForm({ ...form, studyMode: v as ProgramMaster["studyMode"] })} opts={[...STUDY_MODES]} /></Field><Field l="Minimum Eligibility % *"><Input type="number" min={0} max={100} value={form.minimumPercentage} onChange={(e) => setForm({ ...form, minimumPercentage: Number(e.target.value) })} /></Field><Field l="Maximum Intake *"><Input type="number" min={1} step={1} value={form.maximumIntake} onChange={(e) => setForm({ ...form, maximumIntake: Number(e.target.value) })} /></Field><Field l="Status *"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field><div className="sm:col-span-2 lg:col-span-3"><Field l="Eligibility Rule *"><Input placeholder="Minimum 50% in HSSC or equivalent" value={form.eligibility} onChange={(e) => setForm({ ...form, eligibility: e.target.value })} /></Field></div><div className="sm:col-span-2 lg:col-span-3"><Field l="Available Admission Shifts *"><div className="flex flex-wrap gap-2">{["Morning", "Evening", "Weekend"].map((shift) => <Button key={shift} type="button" size="sm" variant={form.allowedShifts.includes(shift) ? "default" : "outline"} onClick={() => setForm({ ...form, allowedShifts: form.allowedShifts.includes(shift) ? form.allowedShifts.filter((item) => item !== shift) : [...form.allowedShifts, shift] })}>{shift}</Button>)}</div></Field></div><div className="sm:col-span-2 lg:col-span-3"><Field l="Description"><Textarea placeholder="A short description of this program" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div></div>{err && <p className="text-sm text-amber-700">{err}</p>}<div className="flex items-center gap-2"><Button disabled={ro || !!err || saving} onClick={save}><Check className="mr-1 size-4" />{saving ? "Saving…" : editing ? "Update Program" : "Save Program"}</Button>{editing && <Button variant="outline" disabled={saving} onClick={() => { reset(); setNotice(null); }}><X className="mr-1 size-4" />Cancel</Button>}<p className="ml-auto text-xs text-ink/40">* Mandatory fields</p></div></div></div><Notice notice={notice} />
    <div className="space-y-3"><div className="flex flex-wrap items-center gap-3"><div className="relative min-w-56 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" /><Input className="pl-9" placeholder="Search code, program, department or degree" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div><p className="whitespace-nowrap text-sm text-ink/60">{filtered.length} of {list.length} programs</p></div><div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table><TableHeader><TableRow className="bg-ink/[0.02] hover:bg-ink/[0.02]"><TableHead>S.No.</TableHead><TableHead>Program Code</TableHead><TableHead>Program Name</TableHead><TableHead>Department</TableHead><TableHead>Degree</TableHead><TableHead>Duration</TableHead><TableHead>Study Mode</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader><TableBody>{rows.length === 0 && <TableRow><TableCell colSpan={9} className="py-10 text-center text-ink/50">{list.length ? "No programs match your search." : "No programs yet. Add the first program above."}</TableCell></TableRow>}{rows.map((p, i) => <TableRow key={p.id}><TableCell className="text-ink/40">{(cur - 1) * PAGE_SIZE + i + 1}</TableCell><TableCell className="font-medium">{p.code}</TableCell><TableCell>{p.name}</TableCell><TableCell>{deptName(p.departmentId)}</TableCell><TableCell>{degreeName(p.degreeId)}</TableCell><TableCell>{p.durationYears} years / {p.totalSemesters} sem.</TableCell><TableCell>{p.studyMode}</TableCell><TableCell><StatusBadge status={p.status} /></TableCell><TableCell className="text-right"><Button size="icon" variant="ghost" aria-label="View program" onClick={() => setViewing(p)}><Eye className="size-4" /></Button><Button size="icon" variant="ghost" disabled={ro} aria-label="Edit program" onClick={() => { setForm({ ...p }); setEditingId(p.id); setNotice(null); formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" disabled={ro} aria-label="Delete program" onClick={() => setDeleting(p)}><Trash2 className="size-4" /></Button></TableCell></TableRow>)}</TableBody></Table><Pager page={cur} pageCount={pageCount} total={filtered.length} onPage={setPage} /></div></div>
    <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}><DialogContent><DialogHeader><DialogTitle>{viewing?.name}</DialogTitle></DialogHeader>{viewing && <div className="grid grid-cols-2 gap-4"><Detail l="Program Code">{viewing.code}</Detail><Detail l="Short Name">{viewing.shortName}</Detail><Detail l="Department">{deptName(viewing.departmentId)}</Detail><Detail l="Degree">{degreeName(viewing.degreeId)}</Detail><Detail l="Duration">{viewing.durationYears} years</Detail><Detail l="Total Semesters">{viewing.totalSemesters}</Detail><Detail l="Credit Hours">{viewing.totalCreditHours}</Detail><Detail l="HEC Code">{viewing.hecCode}</Detail><Detail l="Academic Level">{viewing.academicLevel}</Detail><Detail l="Eligibility">{viewing.eligibility} · Minimum {viewing.minimumPercentage}%</Detail><Detail l="Shifts">{viewing.allowedShifts.join(", ")}</Detail><Detail l="Maximum Intake">{viewing.maximumIntake}</Detail><Detail l="Study Mode">{viewing.studyMode}</Detail><Detail l="Status"><StatusBadge status={viewing.status} /></Detail><div className="col-span-2"><Detail l="Description">{viewing.description || "—"}</Detail></div></div>}</DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}><DialogContent><DialogHeader><DialogTitle>Deactivate {deleting?.code}?</DialogTitle><DialogDescription>{deleting?.name} will be marked inactive in the backend. Existing academic records will be preserved.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" disabled={saving} onClick={() => setDeleting(null)}>Cancel</Button><Button variant="destructive" disabled={saving} onClick={confirmDelete}>{saving ? "Deactivating…" : "Deactivate"}</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
