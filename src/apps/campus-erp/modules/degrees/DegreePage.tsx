import { useRef, useState } from "react";
import { Check, Eye, GraduationCap, Info, Pencil, Search, Trash2, X } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { DEGREE_LEVELS, Degree, DegreeLevel, deleteDegree, upsertDegree } from "@/apps/campus-erp/store/degreeSlice";
import { ProgramMaster } from "@/apps/campus-erp/store/programMasterSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { ConfirmDelete, Detail, Notice, NoticeState, PAGE_SIZE, Pager, StatusBadge, StatusToggle } from "../org/OrgShared";

type Form = Omit<Degree, "level"> & { level: DegreeLevel | "" };
const blank = (): Form => ({ id: "", code: "", name: "", shortName: "", level: "", description: "", status: "Active", createdAt: 0 });
const PLACEHOLDER = "Select degree level";

const programsOf = (degreeId: string, programs: ProgramMaster[]) => programs.filter((program) => program.degreeId === degreeId);

export default function DegreePage() {
  const degrees = useAppSelector((s) => s.degrees.list);
  const programs = useAppSelector((s) => s.programMaster.list);
  const dispatch = useAppDispatch(), ro = useReadOnly();

  const [form, setForm] = useState<Form>(blank());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Degree | null>(null);
  const [deleting, setDeleting] = useState<Degree | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const term = q.trim().toLowerCase();
  const filtered = [...degrees]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((d) => !term || (d.code + " " + d.name + " " + d.shortName + " " + d.level + " " + d.status).toLowerCase().includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const editing = degrees.find((d) => d.id === editingId);
  const codeLocked = !!editing && (programsOf(editing.id, programs).length > 0);
  const code = form.code.trim(), name = form.name.trim(), shortName = form.shortName.trim();
  const err = !code || !name || !shortName ? "Degree code, degree name and short name are required."
    : !/^[A-Z0-9_-]+$/.test(code) ? "Degree code may only contain letters, numbers, hyphen and underscore."
    : degrees.some((d) => d.id !== editingId && d.code.toLowerCase() === code.toLowerCase()) ? "This degree code is already used."
    : !form.level ? "Select a degree level." : "";
  const dirty = !!(code || name || shortName);

  const resetForm = () => { setForm(blank()); setEditingId(null); };
  const editRow = (d: Degree) => {
    setForm({ ...d }); setEditingId(d.id); setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const save = () => {
    if (err || !form.level) return;
    const isNew = !editingId;
    dispatch(upsertDegree({ ...form, level: form.level, id: isNew ? "DG" + Date.now() : form.id, code, name, shortName, description: form.description.trim(), createdAt: isNew ? Date.now() : form.createdAt }));
    resetForm();
    if (isNew) { setQ(""); setPage(1); } // make sure the new record is visible at the top of the table
    setNotice({ kind: "ok", text: isNew ? `Degree ${code} created.` : `Degree ${code} updated.` });
  };

  const inUse = deleting ? programsOf(deleting.id, programs).length : 0;
  const confirmDelete = () => {
    if (!deleting || inUse) return;
    dispatch(deleteDegree(deleting.id));
    if (editingId === deleting.id) resetForm();
    setNotice({ kind: "ok", text: `Degree ${deleting.code} deleted.` });
    setDeleting(null);
  };
  const deactivate = () => {
    if (!deleting) return;
    dispatch(upsertDegree({ ...deleting, status: "Inactive" }));
    if (editingId === deleting.id) resetForm();
    setNotice({ kind: "ok", text: `Degree ${deleting.code} deactivated.` });
    setDeleting(null);
  };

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
              <Field l="Degree Code *"><Input disabled={codeLocked} placeholder="BS" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
              {codeLocked && <p className="text-xs text-ink/60">Locked — programs use this degree.</p>}
            </div>
            <Field l="Degree Name *"><Input placeholder="e.g. Bachelor of Science" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field l="Short Name *"><Input placeholder="BS" value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} /></Field>
            <Field l="Degree Level *">
              <Pick v={form.level || PLACEHOLDER} set={(v) => setForm({ ...form, level: v === PLACEHOLDER ? "" : (v as DegreeLevel) })} opts={[PLACEHOLDER, ...DEGREE_LEVELS]} />
            </Field>
            <Field l="Status *"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field l="Description"><Textarea placeholder="A short description of this degree" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            </div>
          </div>

          <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <Info className="mt-0.5 size-3.5 shrink-0" />Backend not connected: degrees are kept in this browser session only and are lost on reload until a Degree API is available.
          </p>
          {dirty && err && <p className="text-sm text-amber-700">{err}</p>}

          <div className="flex items-center gap-2">
            <Button disabled={ro || !!err} onClick={save}><Check className="mr-1 size-4" />{editingId ? "Update Degree" : "Save Degree"}</Button>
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
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete degree" onClick={() => setDeleting(d)}><Trash2 className="size-4" /></Button>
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

      {/* Delete: refused (with a deactivate option) while programs use the degree */}
      {inUse > 0 ? (
        <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cannot delete {deleting?.code}</DialogTitle>
              <DialogDescription>{inUse} degree program(s) use this degree. Deactivate it instead to stop it being used for new records while keeping the existing programs intact.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>Close</Button>
              <Button disabled={deleting?.status === "Inactive"} onClick={deactivate}>{deleting?.status === "Inactive" ? "Already inactive" : "Deactivate instead"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : (
        <ConfirmDelete open={!!deleting} title={`Delete ${deleting?.code ?? "degree"}?`} message={deleting ? `${deleting.name} will be permanently removed.` : ""} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />
      )}
    </div>
  );
}
