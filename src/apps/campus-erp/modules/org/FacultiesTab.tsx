import { useRef, useState } from "react";
import { Building2, Check, ChevronsUpDown, Eye, Lock, MapPin, Pencil, Search, Trash2, X } from "lucide-react";
import { cn } from "@/apps/campus-erp/lib/utils";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/apps/campus-erp/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Dept, Faculty, replaceAcademicOrganization } from "@/apps/campus-erp/store/orgSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field } from "../step1/common";
import { ConfirmDelete, Detail, NoticeState, Notice, PAGE_SIZE, Pager, StatusBadge, StatusToggle, fmtDate } from "./OrgShared";
import { getApiErrorMessage } from "@/services/apiErrors";
import {
  createAcademicUnit,
  deleteAcademicUnit,
  getAcademicOrganization,
  updateAcademicDepartment,
  updateAcademicUnit,
} from "@/services/academicStructureService";

const blankFaculty = (): Faculty =>
  ({ id: "", code: "", name: "", shortName: "", deanId: "", description: "", establishedDate: "", status: "Active", createdAt: 0 });

// Searchable multi-select of departments. `locked` departments cannot be removed from the selection.
function DeptMultiPicker({ options, value, onChange, locked }: { options: Dept[]; value: string[]; onChange: (codes: string[]) => void; locked: Set<string> }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const results = options.filter((d) => (d.code + d.shortName + d.name).toLowerCase().includes(q.toLowerCase()));
  const toggle = (code: string) => {
    if (value.includes(code)) { if (!locked.has(code)) onChange(value.filter((c) => c !== code)); }
    else onChange([...value, code]);
  };

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) setQ(""); }}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 shadow-sm outline-none transition-all hover:border-slate-300 focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-50"
          >
            <span className={cn("truncate text-left", value.length === 0 && "text-ink/40")}>
              {value.length === 0 ? "Select departments" : `${value.length} department${value.length === 1 ? "" : "s"} selected`}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink/40" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
          <div className="flex items-center gap-2 border-b border-ink/5 px-3 py-2">
            <Search className="size-4 shrink-0 text-ink/40" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search departments by code or name"
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {options.length === 0 && <p className="px-2 py-4 text-center text-sm text-ink/40">No active, unassigned departments. Create one in the Departments tab first.</p>}
            {options.length > 0 && results.length === 0 && <p className="px-2 py-4 text-center text-sm text-ink/40">No matching departments.</p>}
            {results.map((d) => {
              const on = value.includes(d.code), isLocked = on && locked.has(d.code);
              return (
                <button
                  key={d.code}
                  type="button"
                  disabled={isLocked}
                  onClick={() => toggle(d.code)}
                  className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-60", on && "bg-brand-soft")}
                >
                  <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-brand bg-brand text-white" : "border-ink/20")}>
                    {on && <Check className="size-3" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{d.code} · {d.name}</span>
                    {isLocked && <span className="block text-xs text-ink/50">Has degree programs — cannot be removed</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((code) => (
            <Badge key={code} variant="secondary" className="gap-1 py-1 pl-2.5 pr-1.5">
              {code}
              {locked.has(code)
                ? <Lock className="size-3 text-ink/40" aria-label="Locked" />
                : <button type="button" aria-label={`Remove ${code}`} onClick={() => onChange(value.filter((c) => c !== code))} className="rounded-full p-0.5 hover:bg-ink/10"><X className="size-3" /></button>}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FacultiesTab() {
  const { faculties, depts } = useAppSelector((s) => s.org);
  const programs = useAppSelector((s) => s.programMaster.list);
  const dispatch = useAppDispatch(), ro = useReadOnly();

  const [form, setForm] = useState<Faculty>(blankFaculty());
  const [deptCodes, setDeptCodes] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [apiError, setApiError] = useState("");
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Faculty | null>(null);
  const [deleting, setDeleting] = useState<Faculty | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Department count always comes from the departments' own facultyId link, never from a stored number.
  const deptsOf = (facultyId: string) => depts.filter((d) => d.facultyId === facultyId);
  const deanName = (dean: string) => dean.trim() || "—";

  const term = q.trim().toLowerCase();
  const filtered = [...faculties]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((f) => !term || (f.code + " " + f.name + " " + f.shortName + " " + deanName(f.deanId) + " " + f.status).toLowerCase().includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  // Selectable departments: active and unassigned, plus whatever this faculty already holds (kept even if now inactive).
  const options = depts.filter((d) => (d.status === "Active" && d.facultyId === "") || (!!editingId && d.facultyId === editingId));
  const selected = deptCodes.filter((c) => options.some((d) => d.code === c)); // drops anything that became invalid since it was picked
  // A department with an academic program stays assigned to its faculty to preserve program ownership.
  const locked = new Set(editingId ? deptsOf(editingId).filter((d) => programs.some((p) => p.departmentId === d.code)).map((d) => d.code) : []);

  const editingFaculty = faculties.find((f) => f.id === editingId);
  const nameLocked = !!editingFaculty && deptsOf(editingFaculty.id).some((d) => programs.some((p) => p.departmentId === d.code));
  const code = form.code.trim(), shortName = form.shortName.trim(), name = form.name.trim();
  const fErr = !code || !name || !shortName ? "Faculty code, faculty name and short name are required."
    : faculties.some((f) => f.id !== editingId && f.code.trim().toLowerCase() === code.toLowerCase()) ? "This faculty code is already used."
    : faculties.some((f) => f.id !== editingId && f.name.trim().toLowerCase() === name.toLowerCase()) ? "A faculty with this name already exists."
    : "";
  const dirty = !!(code || shortName || name);

  const resetForm = () => { setForm(blankFaculty()); setDeptCodes([]); setEditingId(null); };
  const editRow = (f: Faculty) => {
    setForm({ ...f }); setDeptCodes(deptsOf(f.id).map((d) => d.code)); setEditingId(f.id); setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const refreshOrganization = async () => {
    dispatch(replaceAcademicOrganization(await getAcademicOrganization()));
  };
  const save = async () => {
    if (fErr || saving) return;
    const isNew = !editingId;
    setSaving(true);
    setApiError("");
    try {
      const input = {
        code,
        name,
        shortName,
        unitType: "FACULTY" as const,
        parentId: null,
        description: form.description.trim() || null,
        headName: form.deanId.trim() || null,
        establishedOn: form.establishedDate || null,
        isActive: form.status === "Active",
      };
      const saved = isNew
        ? await createAcademicUnit(input)
        : await updateAcademicUnit(Number(editingId), input);
      const facultyId = String(saved.id);
      const assignmentChanges: Array<{ id: number; academicUnitId: number | null }> = [];
      for (const department of depts) {
        if (department.apiId == null) continue;
        const shouldAssign = selected.includes(department.code);
        const shouldUpdate = shouldAssign
          ? department.facultyId !== facultyId
          : department.facultyId === facultyId;
        if (shouldUpdate) {
          assignmentChanges.push({ id: department.apiId, academicUnitId: shouldAssign ? saved.id : null });
        }
      }
      await Promise.all(assignmentChanges.map((assignment) =>
        updateAcademicDepartment(assignment.id, { academicUnitId: assignment.academicUnitId }),
      ));
      await refreshOrganization();
      resetForm();
      if (isNew) { setQ(""); setPage(1); }
      setNotice({ kind: "ok", text: isNew ? `Faculty ${code} created.` : `Faculty ${code} updated.` });
    } catch (requestError) {
      const message = getApiErrorMessage(requestError, "Unable to save the faculty.");
      try {
        await refreshOrganization();
        setApiError(message);
      } catch (refreshError) {
        setApiError(`${message} The latest server data could not be reloaded: ${getApiErrorMessage(refreshError, "refresh failed.")}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const programsOf = (facultyId: string) => {
    const departmentCodes = new Set(deptsOf(facultyId).map((dept) => dept.code));
    return programs.filter((program) => departmentCodes.has(program.departmentId)).length;
  };
  const delPrograms = deleting ? programsOf(deleting.id) : 0;
  const delDepts = deleting ? deptsOf(deleting.id).length : 0;
  const confirmDelete = async () => {
    if (!deleting || delPrograms || saving) return;
    setSaving(true);
    setApiError("");
    try {
      await deleteAcademicUnit(Number(deleting.id));
      await refreshOrganization();
      if (editingId === deleting.id) resetForm();
      setNotice({ kind: "ok", text: `Faculty ${deleting.code} deleted.` });
      setDeleting(null);
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, "Unable to delete the faculty."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create / edit faculty */}
      <div ref={formRef} className="scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-white"><Building2 className="size-5" /></div>
          <div>
            <h3 className="font-semibold leading-tight">{editingId ? `Edit Faculty · ${editingFaculty?.code ?? ""}` : "Add New Faculty"}</h3>
            <p className="text-xs text-ink/60">Faculty Information</p>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field l="Faculty Code *">
              <Input placeholder="FIT" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            </Field>
            <Field l="Faculty Short Name *">
              <Input placeholder="FIT" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
            </Field>
            <div className="space-y-1">
              <Field l="Faculty Name *">
                <Input disabled={nameLocked} placeholder="e.g. Faculty of Information Technology" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              {nameLocked && <p className="text-xs text-ink/60">Locked — degree programs use this name.</p>}
            </div>
            <Field l="Dean / Academic Lead">
              <Input placeholder="Enter academic lead name" value={form.deanId} onChange={(e) => setForm({ ...form, deanId: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field l="Department Selection *">
                <DeptMultiPicker options={options} value={selected} locked={locked} onChange={setDeptCodes} />
              </Field>
            </div>
            <Field l="Establishment Date">
              <Input type="date" value={form.establishedDate} onChange={(e) => setForm({ ...form, establishedDate: e.target.value })} />
            </Field>
            <Field l="Status *"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field l="Description">
                <Textarea placeholder="A short description of this faculty" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
            </div>
          </div>

          <p className="flex items-center gap-1.5 rounded-xl bg-ink/[0.03] px-3 py-2 text-xs text-ink/50">
            <MapPin className="size-3.5 shrink-0" />Campus: Main Campus (fixed). Only active, unassigned departments can be added. Faculties can be saved before departments are assigned.
          </p>
          {dirty && fErr && <p className="text-sm text-amber-700">{fErr}</p>}
          {apiError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{apiError}</p>}

          <div className="flex items-center gap-2">
            <Button disabled={ro || !!fErr || saving} onClick={save}><Check className="mr-1 size-4" />{saving ? "Saving…" : editingId ? "Update Faculty" : "Save Faculty"}</Button>
            {editingId && <Button variant="outline" onClick={() => { resetForm(); setNotice(null); }}><X className="mr-1 size-4" />Cancel</Button>}
            <p className="ml-auto text-xs text-ink/40">* Mandatory fields</p>
          </div>
        </div>
      </div>

      <Notice notice={notice} />

      {/* Faculty records */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
            <Input className="pl-9" placeholder="Search faculty, code or dean" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <p className="whitespace-nowrap text-sm text-ink/60">{filtered.length} of {faculties.length} faculties</p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
          <Table>
            <TableHeader>
              <TableRow className="bg-ink/[0.02] hover:bg-ink/[0.02]">
                <TableHead className="whitespace-nowrap">Serial Number</TableHead>
                <TableHead>Faculty Code</TableHead>
                <TableHead>Faculty Name</TableHead>
                <TableHead>Dean</TableHead>
                <TableHead>Departments</TableHead>
                <TableHead>Programs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-ink/50">
                    {faculties.length === 0 ? "No faculties yet. Add the first faculty using the form above." : "No faculties match your search."}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((f, i) => (
                <TableRow key={f.id} className={editingId === f.id ? "bg-brand-soft/40 hover:bg-brand-soft/40" : undefined}>
                  <TableCell className="text-ink/40">{(cur - 1) * PAGE_SIZE + i + 1}</TableCell>
                  <TableCell className="font-medium">{f.code}</TableCell>
                  <TableCell>{f.name}</TableCell>
                  <TableCell className="text-ink/70">{deanName(f.deanId)}</TableCell>
                  <TableCell><Badge className="rounded-full bg-ink/5 font-normal text-ink">{deptsOf(f.id).length}</Badge></TableCell>
                  <TableCell><Badge className="rounded-full bg-brand-soft font-normal text-ink">{programsOf(f.id)}</Badge></TableCell>
                  <TableCell><StatusBadge status={f.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" aria-label="View faculty" onClick={() => setViewing(f)}><Eye className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Edit faculty" onClick={() => editRow(f)}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete faculty" onClick={() => setDeleting(f)}><Trash2 className="size-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={cur} pageCount={pageCount} total={filtered.length} onPage={setPage} />
        </div>
      </div>

      {/* View faculty */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{viewing?.name}</DialogTitle></DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-4">
              <Detail l="Faculty Code">{viewing.code}</Detail>
              <Detail l="Short Name">{viewing.shortName}</Detail>
              <Detail l="Dean">{deanName(viewing.deanId)}</Detail>
              <Detail l="Status"><StatusBadge status={viewing.status} /></Detail>
              <Detail l="Establishment Date">{fmtDate(viewing.establishedDate)}</Detail>
              <Detail l="Campus">Main Campus</Detail>
              <div className="col-span-2">
                <Detail l={`Assigned Departments (${deptsOf(viewing.id).length})`}>
                  {deptsOf(viewing.id).length === 0 ? "—" : (
                    <ul className="space-y-1">
                      {deptsOf(viewing.id).map((d) => (
                        <li key={d.code} className="flex items-center justify-between gap-2">
                          <span>{d.code} · {d.name}</span><StatusBadge status={d.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Detail>
              </div>
              <div className="col-span-2"><Detail l="Description">{viewing.description || "—"}</Detail></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDelete
        open={!!deleting}
        title={`Delete ${deleting?.code ?? "faculty"}?`}
        message={deleting ? `${deleting.name} will be permanently removed.${delDepts ? ` Its ${delDepts} department(s) will stay in Department Management and become unassigned.` : ""}` : ""}
        blocked={delPrograms ? `Cannot delete ${deleting?.name}: ${delPrograms} degree program(s) belong to it.` : ""}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
