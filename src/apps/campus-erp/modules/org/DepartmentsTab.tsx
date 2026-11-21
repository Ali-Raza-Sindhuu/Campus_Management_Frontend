import { useRef, useState } from "react";
import { Check, Eye, Layers, MapPin, Pencil, Search, Trash2, X } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Dept, replaceAcademicOrganization } from "@/apps/campus-erp/store/orgSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field } from "../step1/common";
import { ConfirmDelete, Detail, NoticeState, Notice, PAGE_SIZE, Pager, StatusBadge, StatusToggle, fmtDate } from "./OrgShared";
import { getApiErrorMessage } from "@/services/apiErrors";
import {
  createAcademicDepartment,
  deleteAcademicDepartment,
  getAcademicOrganization,
  updateAcademicDepartment,
} from "@/services/academicStructureService";

const blankDept = (): Dept =>
  ({ code: "", name: "", shortName: "", facultyId: "", hodId: "", hod: "", description: "", establishedDate: "", status: "Active", createdAt: 0 });

export default function DepartmentsTab() {
  const { faculties, depts } = useAppSelector((s) => s.org);
  const programs = useAppSelector((s) => s.programMaster.list);
  const dispatch = useAppDispatch(), ro = useReadOnly();

  const [form, setForm] = useState<Dept>(blankDept());
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [apiError, setApiError] = useState("");
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Dept | null>(null);
  const [deleting, setDeleting] = useState<Dept | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const hodName = (d: Dept) => d.hod.trim() || "—";
  const facName = (id: string) => faculties.find((f) => f.id === id)?.name ?? "";

  // Newest first, then filtered by the search box.
  const term = q.trim().toLowerCase();
  const filtered = [...depts]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((d) => !term || (d.code + " " + d.shortName + " " + d.name + " " + hodName(d) + " " + facName(d.facultyId) + " " + d.status).toLowerCase().includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const code = form.code.trim(), shortName = form.shortName.trim(), name = form.name.trim();
  const fErr = !code || !shortName || !name ? "Department code, short name and department name are required."
    : depts.some((d) => d.code !== editingCode && d.code.toLowerCase() === code.toLowerCase()) ? "This department code is already used."
    : depts.some((d) => d.code !== editingCode && d.name.trim().toLowerCase() === name.toLowerCase()) ? "A department with this name already exists." : "";
  const dirty = !!(code || shortName || name);

  const resetForm = () => { setForm(blankDept()); setEditingCode(null); };
  const editRow = (d: Dept) => {
    setForm({ ...d, hodId: "", hod: d.hod || "" }); setEditingCode(d.code); setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const refreshOrganization = async () => {
    dispatch(replaceAcademicOrganization(await getAcademicOrganization()));
  };
  const save = async () => {
    if (fErr || saving) return;
    const isNew = !editingCode;
    const existing = isNew ? undefined : depts.find((department) => department.code === editingCode);
    setSaving(true);
    setApiError("");
    try {
      const input = {
        code,
        shortName,
        name,
        description: form.description.trim() || null,
        headName: form.hod.trim() || null,
        establishedOn: form.establishedDate || null,
        academicUnitId: existing?.facultyId ? Number(existing.facultyId) : null,
        headEmployeeId: existing?.hodId ? Number(existing.hodId) : null,
        isActive: form.status === "Active",
      };
      if (isNew) {
        await createAcademicDepartment(input);
      } else if (existing?.apiId != null) {
        await updateAcademicDepartment(existing.apiId, input);
      } else {
        throw new Error("The department no longer has a backend record. Reload the page before editing.");
      }
      await refreshOrganization();
      resetForm();
      if (isNew) { setQ(""); setPage(1); }
      setNotice({ kind: "ok", text: isNew ? `Department ${code} created.` : `Department ${code} updated.` });
    } catch (requestError) {
      const message = getApiErrorMessage(requestError, "Unable to save the department.");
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

  const progCount = deleting ? programs.filter((p) => p.departmentId === deleting.code).length : 0;
  const delFac = deleting ? facName(deleting.facultyId) : "";
  const confirmDelete = async () => {
    if (!deleting || progCount || deleting.apiId == null || saving) return;
    setSaving(true);
    setApiError("");
    try {
      await deleteAcademicDepartment(deleting.apiId);
      await refreshOrganization();
      if (editingCode === deleting.code) resetForm();
      setNotice({ kind: "ok", text: `Department ${deleting.code} deleted.` });
      setDeleting(null);
    } catch (requestError) {
      setApiError(getApiErrorMessage(requestError, "Unable to delete the department."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create / edit department */}
      <div ref={formRef} className="scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-white"><Layers className="size-5" /></div>
          <div>
            <h3 className="font-semibold leading-tight">{editingCode ? `Edit Department · ${editingCode}` : "Add New Department"}</h3>
            <p className="text-xs text-ink/60">Department Information</p>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field l="Department Code *">
              <Input disabled={!!editingCode} placeholder="CS" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            </Field>
            <Field l="Department Short Name *">
              <Input placeholder="CS" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
            </Field>
            <Field l="Department Name *">
              <Input placeholder="e.g. Department of Computer Science" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field l="Head of Department">
              <Input placeholder="Enter academic lead name" value={form.hod} onChange={(e) => setForm({ ...form, hod: e.target.value })} />
            </Field>
            <Field l="Establishment Date">
              <Input type="date" value={form.establishedDate} onChange={(e) => setForm({ ...form, establishedDate: e.target.value })} />
            </Field>
            <Field l="Status *"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field l="Description">
                <Textarea placeholder="A short description of this department" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
            </div>
          </div>

          <p className="flex items-center gap-1.5 rounded-xl bg-ink/[0.03] px-3 py-2 text-xs text-ink/50">
            <MapPin className="size-3.5 shrink-0" />Campus: Main Campus (fixed). Assign this department to a faculty from the Faculties tab.
          </p>
          {dirty && fErr && <p className="text-sm text-amber-700">{fErr}</p>}
          {apiError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{apiError}</p>}

          <div className="flex items-center gap-2">
            <Button disabled={ro || !!fErr || saving} onClick={save}><Check className="mr-1 size-4" />{saving ? "Saving…" : editingCode ? "Update Department" : "Save Department"}</Button>
            {editingCode && <Button variant="outline" onClick={() => { resetForm(); setNotice(null); }}><X className="mr-1 size-4" />Cancel</Button>}
            <p className="ml-auto text-xs text-ink/40">* Mandatory fields</p>
          </div>
        </div>
      </div>

      <Notice notice={notice} />

      {/* Department records */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
            <Input className="pl-9" placeholder="Search code, department or HOD" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <p className="whitespace-nowrap text-sm text-ink/60">{filtered.length} of {depts.length} departments</p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
          <Table>
            <TableHeader>
              <TableRow className="bg-ink/[0.02] hover:bg-ink/[0.02]">
                <TableHead className="whitespace-nowrap">Serial Number</TableHead>
                <TableHead>Department Code</TableHead>
                <TableHead>Department Name</TableHead>
                <TableHead>Faculty</TableHead>
                <TableHead>Programs</TableHead>
                <TableHead>HOD</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-ink/50">
                    {depts.length === 0 ? "No departments yet. Add the first department using the form above." : "No departments match your search."}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((d, i) => (
                <TableRow key={d.code} className={editingCode === d.code ? "bg-brand-soft/40 hover:bg-brand-soft/40" : undefined}>
                  <TableCell className="text-ink/40">{(cur - 1) * PAGE_SIZE + i + 1}</TableCell>
                  <TableCell className="font-medium">{d.code}</TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell className="text-ink/70">{facName(d.facultyId) || "Unassigned"}</TableCell>
                  <TableCell><Badge className="rounded-full bg-brand-soft font-normal text-ink">{programs.filter((program) => program.departmentId === d.code).length}</Badge></TableCell>
                  <TableCell className="text-ink/70">{hodName(d)}</TableCell>
                  <TableCell><StatusBadge status={d.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" aria-label="View department" onClick={() => setViewing(d)}><Eye className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Edit department" onClick={() => editRow(d)}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete department" onClick={() => setDeleting(d)}><Trash2 className="size-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={cur} pageCount={pageCount} total={filtered.length} onPage={setPage} />
        </div>
      </div>

      {/* View department */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{viewing?.name}</DialogTitle></DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-4">
              <Detail l="Department Code">{viewing.code}</Detail>
              <Detail l="Short Name">{viewing.shortName}</Detail>
              <Detail l="HOD">{hodName(viewing)}</Detail>
              <Detail l="Status"><StatusBadge status={viewing.status} /></Detail>
              <Detail l="Faculty">{facName(viewing.facultyId) || "Not assigned"}</Detail>
              <Detail l="Academic Programs">{programs.filter((program) => program.departmentId === viewing.code).length}</Detail>
              <Detail l="Establishment Date">{fmtDate(viewing.establishedDate)}</Detail>
              <Detail l="Campus">Main Campus</Detail>
              <div className="col-span-2"><Detail l="Description">{viewing.description || "—"}</Detail></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDelete
        open={!!deleting}
        title={`Delete ${deleting?.code ?? "department"}?`}
        message={deleting ? `${deleting.name} will be permanently removed.${delFac ? ` It is currently assigned to ${delFac}, whose department count will decrease.` : ""}` : ""}
        blocked={progCount ? `Cannot delete ${deleting?.name}: ${progCount} degree program(s) belong to it. Reassign or remove those programs first.` : ""}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
