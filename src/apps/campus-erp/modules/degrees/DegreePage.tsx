import { useEffect, useRef, useState } from "react";
import { Check, Eye, GraduationCap, Info, Pencil, Search, Trash2, X } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Degree, DegreeLevel, replaceDegrees, upsertDegree } from "@/apps/campus-erp/store/degreeSlice";
import { ProgramMaster, replaceProgramMaster } from "@/apps/campus-erp/store/programMasterSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { getApiErrorMessage } from "@/services/apiErrors";
import { createAcademicDegree, getAcademicDegrees, getAcademicDegreeTypes, getAcademicPrograms, updateAcademicDegree } from "@/services/academicStructureService";
import type { Degree as ApiDegree, DegreeType } from "@/types/academicStructure";
import { Field } from "../step1/common";
import { Detail, Notice, NoticeState, PAGE_SIZE, Pager, StatusBadge, StatusToggle } from "../org/OrgShared";

type Form = Omit<Degree, "level" | "degreeTypeId"> & { level: DegreeLevel | ""; degreeTypeId: number | "" };
const blank = (): Form => ({ id: "", code: "", name: "", shortName: "", level: "", degreeTypeId: "", description: "", status: "Active", createdAt: 0 });
const PLACEHOLDER = "Select degree type";

const programsOf = (degreeId: string, programs: ProgramMaster[]) => programs.filter((program) => program.degreeId === degreeId);

function levelForType(type: DegreeType | undefined, fallback?: DegreeLevel): DegreeLevel {
  switch (type?.awardLevel) {
    case "SHORT_COURSE":
    case "CERTIFICATE":
    case "DIPLOMA": return "Non-degree";
    case "ASSOCIATE_DEGREE":
    case "BACHELOR": return "Undergraduate";
    case "MASTER": return "Graduate";
    case "POST_GRADUATE_DIPLOMA":
    case "MPHIL": return "Postgraduate";
    case "DOCTORATE": return "Doctoral";
    default: {
      const normalized = type?.level?.trim().toUpperCase().replace(/[\s_-]/g, "");
      const mapped: Record<string, DegreeLevel> = {
        UNDERGRADUATE: "Undergraduate",
        GRADUATE: "Graduate",
        POSTGRADUATE: "Postgraduate",
        DOCTORAL: "Doctoral",
        NONDEGREE: "Non-degree",
      };
      return (normalized && mapped[normalized]) || fallback || "Undergraduate";
    }
  }
}

function inferredLevel(degree: ApiDegree): DegreeLevel {
  const identity = `${degree.name} ${degree.abbreviation}`.toUpperCase();
  if (/\b(PHD|DOCTOR|DOCTORATE)\b/.test(identity)) return "Doctoral";
  if (/\b(MPHIL|PHILOSOPHY)\b/.test(identity)) return "Postgraduate";
  if (/\b(MASTER|MBA|MSC|M\.SC|MS\b|MA\b)\b/.test(identity)) return "Graduate";
  return "Undergraduate";
}

function toUiDegree(degree: ApiDegree, createdAt = Date.now(), fallbackLevel?: DegreeLevel): Degree {
  return {
    id: String(degree.id),
    code: degree.abbreviation,
    name: degree.name,
    shortName: degree.abbreviation,
    level: degree.degreeType ? levelForType(degree.degreeType, fallbackLevel) : fallbackLevel ?? inferredLevel(degree),
    degreeTypeId: degree.degreeTypeId,
    description: degree.description ?? "",
    status: degree.isActive ? "Active" : "Inactive",
    createdAt,
  };
}

export default function DegreePage() {
  const degrees = useAppSelector((s) => s.degrees.list);
  const programs = useAppSelector((s) => s.programMaster.list);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [degreeTypes, setDegreeTypes] = useState<DegreeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  const [form, setForm] = useState<Form>(blank());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Degree | null>(null);
  const [deleting, setDeleting] = useState<Degree | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getAcademicDegrees(), getAcademicDegreeTypes(), getAcademicPrograms()])
      .then(([apiDegrees, types, apiPrograms]) => {
        if (!active) return;
        setDegreeTypes(types);
        dispatch(replaceDegrees(apiDegrees.map((degree) => toUiDegree(degree))));
        dispatch(replaceProgramMaster(apiPrograms));
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        dispatch(replaceDegrees([]));
        dispatch(replaceProgramMaster([]));
        setDegreeTypes([]);
        setApiError(getApiErrorMessage(requestError, "Unable to load academic degree data from the backend."));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dispatch]);

  const term = q.trim().toLowerCase();
  const filtered = [...degrees]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((d) => !term || (d.code + " " + d.name + " " + d.shortName + " " + d.level + " " + d.status).toLowerCase().includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const editing = degrees.find((d) => d.id === editingId);
  const codeLocked = !!editing && (programsOf(editing.id, programs).length > 0);
  const code = form.code.trim(), name = form.name.trim();
  const err = !code || !name ? "Degree code and degree name are required."
    : !/^[A-Z0-9_-]+$/.test(code) ? "Degree code may only contain letters, numbers, hyphen and underscore."
    : degrees.some((d) => d.id !== editingId && d.code.toLowerCase() === code.toLowerCase()) ? "This degree code is already used."
    : !form.degreeTypeId ? "Select a degree type." : "";
  const dirty = !!(code || name);

  const resetForm = () => { setForm(blank()); setEditingId(null); };
  const editRow = (d: Degree) => {
    setForm({ ...d, degreeTypeId: d.degreeTypeId ?? "" }); setEditingId(d.id); setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const save = async () => {
    if (err || !form.degreeTypeId) return;
    const isNew = !editingId;
    const degreeType = degreeTypes.find((type) => type.id === form.degreeTypeId);
    if (!degreeType?.isActive) {
      setApiError("Choose an active degree type before saving.");
      return;
    }
    const body = {
      name,
      abbreviation: code,
      description: form.description.trim() || null,
      degreeTypeId: degreeType.id,
      isActive: form.status === "Active",
    };
    setSaving(true);
    setApiError("");
    try {
      const saved = isNew
        ? await createAcademicDegree(body)
        : await updateAcademicDegree(Number(editingId), body);
      dispatch(upsertDegree(toUiDegree(saved, isNew ? Date.now() : form.createdAt, form.level || undefined)));
      resetForm();
      if (isNew) { setQ(""); setPage(1); }
      setNotice({ kind: "ok", text: isNew ? `Degree ${code} created in the backend.` : `Degree ${code} updated.` });
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, "Unable to save the degree."));
    } finally {
      setSaving(false);
    }
  };

  const inUse = deleting ? programsOf(deleting.id, programs).length : 0;
  const confirmDelete = async () => {
    if (!deleting || inUse) return;
    setSaving(true);
    setApiError("");
    try {
      const saved = await updateAcademicDegree(Number(deleting.id), { isActive: false });
      dispatch(upsertDegree(toUiDegree(saved, deleting.createdAt)));
      if (editingId === deleting.id) resetForm();
      setNotice({ kind: "ok", text: `Degree ${deleting.code} deactivated in the backend.` });
      setDeleting(null);
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, `Unable to deactivate degree ${deleting.code}.`));
    } finally {
      setSaving(false);
    }
  };
  const deactivate = () => {
    void confirmDelete();
  };

  if (loading) return <p role="status" className="rounded-2xl bg-white p-5 text-sm text-slate-600">Loading degrees from the backend…</p>;
  return (
    <div className="space-y-6">
      {/* Create / edit degree */}
      <div ref={formRef} className="scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-white"><GraduationCap className="size-5" /></div>
          <div>
            <h3 className="font-semibold leading-tight">{editingId ? `Edit Degree · ${editing?.code ?? ""}` : "Add New Degree"}</h3>
            <p className="text-xs text-ink/60">Degree Information</p>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <Field l="Degree Code *"><Input disabled={codeLocked} placeholder="BS" value={form.code} onChange={(e) => { const code = e.target.value.toUpperCase(); setForm({ ...form, code, shortName: code }); }} /></Field>
              {codeLocked && <p className="text-xs text-ink/60">Locked — programs use this degree.</p>}
            </div>
            <Field l="Degree Name *"><Input placeholder="e.g. Bachelor of Science" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field l="Short Name"><Input placeholder="Same as degree code" value={form.code} readOnly /></Field>
            <Field l="Degree Type *">
              <select
                value={form.degreeTypeId}
                onChange={(event) => {
                  const degreeTypeId = Number(event.target.value) || "";
                  const degreeType = degreeTypes.find((type) => type.id === degreeTypeId);
                  setForm({ ...form, degreeTypeId, level: degreeType ? levelForType(degreeType) : "" });
                }}
                className="h-10 w-full rounded-md border border-ink/15 bg-white px-3 text-sm"
              >
                <option value="">{PLACEHOLDER}</option>
                {degreeTypes.filter((type) => type.isActive).map((type) => (
                  <option key={type.id} value={type.id}>{type.name} ({type.code})</option>
                ))}
              </select>
            </Field>
            <Field l="Degree Level"><Input value={form.level || "Choose a degree type"} readOnly /></Field>
            <Field l="Status *"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field l="Description"><Textarea placeholder="A short description of this degree" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            </div>
          </div>

          <p className="flex items-start gap-1.5 rounded-xl bg-ink/[0.03] px-3 py-2 text-xs text-ink/60">
            <Info className="mt-0.5 size-3.5 shrink-0" />Degrees are loaded from and saved to the academic backend.
          </p>
          {apiError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{apiError}</p>}
          {dirty && err && <p className="text-sm text-amber-700">{err}</p>}

          <div className="flex items-center gap-2">
            <Button disabled={ro || !!err || saving} onClick={() => void save()}>{saving ? "Saving…" : <><Check className="mr-1 size-4" />{editingId ? "Update Degree" : "Save Degree"}</>}</Button>
            {editingId && <Button variant="outline" onClick={() => { resetForm(); setNotice(null); }}><X className="mr-1 size-4" />Cancel</Button>}
            <p className="ml-auto text-xs text-ink/40">* Mandatory fields</p>
          </div>
        </div>
      </div>

      <Notice notice={notice} />

      {/* Degree records */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
            <Input className="pl-9" placeholder="Search degree code, name or level" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <p className="whitespace-nowrap text-sm text-ink/60">{filtered.length} of {degrees.length} degrees</p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
          <Table>
            <TableHeader>
              <TableRow className="bg-ink/[0.02] hover:bg-ink/[0.02]">
                <TableHead className="whitespace-nowrap">S.No.</TableHead>
                <TableHead>Degree Code</TableHead>
                <TableHead>Degree Name</TableHead>
                <TableHead>Short Name</TableHead>
                <TableHead>Degree Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-ink/50">
                    {degrees.length === 0 ? "No degrees yet. Add the first degree using the form above." : "No degrees match your search."}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((d, i) => (
                <TableRow key={d.id} className={editingId === d.id ? "bg-brand-soft/40 hover:bg-brand-soft/40" : undefined}>
                  <TableCell className="text-ink/40">{(cur - 1) * PAGE_SIZE + i + 1}</TableCell>
                  <TableCell className="font-medium">{d.code}</TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>{d.shortName}</TableCell>
                  <TableCell><Badge className="rounded-full bg-ink/5 font-normal text-ink">{d.level}</Badge></TableCell>
                  <TableCell><StatusBadge status={d.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" aria-label="View degree" onClick={() => setViewing(d)}><Eye className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Edit degree" onClick={() => editRow(d)}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro || d.status === "Inactive"} aria-label="Deactivate degree" onClick={() => setDeleting(d)}><Trash2 className="size-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={cur} pageCount={pageCount} total={filtered.length} onPage={setPage} />
        </div>
      </div>

      {/* View degree */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{viewing?.name}</DialogTitle></DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-4">
              <Detail l="Degree Code">{viewing.code}</Detail>
              <Detail l="Short Name">{viewing.shortName}</Detail>
              <Detail l="Degree Level">{viewing.level}</Detail>
              <Detail l="Status"><StatusBadge status={viewing.status} /></Detail>
              <div className="col-span-2"><Detail l="Description">{viewing.description || "—"}</Detail></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate {deleting?.code}?</DialogTitle>
            <DialogDescription>{inUse > 0
              ? `${inUse} programme(s) use this degree. Deactivation preserves those records and prevents it from being used for new records.`
              : "This degree will be marked inactive in the backend. Its academic history will be preserved."}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button disabled={saving || deleting?.status === "Inactive"} onClick={deactivate}>{saving ? "Saving…" : "Deactivate degree"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
