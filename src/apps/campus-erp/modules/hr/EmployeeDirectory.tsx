import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Employee, EMPTY, deletePerson, full } from "@/apps/campus-erp/store/hrSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { ConfirmDelete, NoticeState, Notice, PAGE_SIZE, Pager, fmtDate } from "../org/OrgShared";
import { Pick } from "../step1/common";
import EmployeeForm from "./EmployeeForm";

const daysTo = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
const tone: Record<string, string> = { Active: "bg-emerald-600", "On Leave": "bg-amber-600", Resigned: "bg-ink/60", Terminated: "bg-ink" };
const blank = (): Employee => ({ id: "", name: "", kind: "Faculty", designation: "Lecturer", dept: "", qualification: "MS/MPhil", email: "", maxLoad: 15, ...EMPTY, joiningDate: new Date().toISOString().slice(0, 10) });

export default function EmployeeDirectory() {
  const people = useAppSelector((s) => s.hr.people), assign = useAppSelector((s) => s.hr.assign), { faculties, depts } = useAppSelector((s) => s.org);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const emps = useMemo(() => people.map(full), [people]);
  const [q, setQ] = useState(""), [dept, setDept] = useState("All departments"), [cat, setCat] = useState("All categories"), [type, setType] = useState("All types"), [st, setSt] = useState("All statuses"), [page, setPage] = useState(1);
  const [form, setForm] = useState<{ e: Employee; isNew: boolean } | null>(null), [del, setDel] = useState<Employee | null>(null), [notice, setNotice] = useState<NoticeState>(null);
  const shown = emps.filter((p) => (dept === "All departments" || p.dept === dept) && (cat === "All categories" || p.kind === (cat === "Academic Faculty" ? "Faculty" : "Staff"))
    && (type === "All types" || p.employmentType === type) && (st === "All statuses" || p.status === st) && (p.name + p.empId + p.cnic + p.email + p.designation).toLowerCase().includes(q.toLowerCase()));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE)), cur = Math.min(page, pages), rows = shown.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);
  const f = (set: (v: string) => void) => (v: string) => { set(v); setPage(1); };
  const ending = emps.filter((p) => p.contractEnd && daysTo(p.contractEnd) >= 0 && daysTo(p.contractEnd) <= 60), prob = emps.filter((p) => p.probationEnd && daysTo(p.probationEnd) >= 0 && daysTo(p.probationEnd) <= 60);
  const kpis: [string, number][] = [["Total employees", emps.length], ["Academic faculty", emps.filter((p) => p.kind === "Faculty").length], ["Administrative / support", emps.filter((p) => p.kind === "Staff").length], ["On leave", emps.filter((p) => p.status === "On Leave").length], ["Contracts ending in 60 days", ending.length], ["Probation ending in 60 days", prob.length]];
  const blocker = (p: Employee) => {
    const why = [faculties.some((x) => x.deanId === p.id) && "Dean of a faculty", depts.some((d) => d.hodId === p.id) && "Head of a department", Object.values(assign).includes(p.id) && "assigned to course sections",
      emps.some((x) => x.reportsTo === p.id) && "the reporting manager of other employees"].filter(Boolean);
    return why.length ? `${p.name} is ${why.join(", ")}. Reassign those first, or set the status to Resigned instead.` : undefined;
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">{kpis.map(([l, v], i) => (
        <div key={l} className={`rounded-3xl p-4 shadow-sm ring-1 ring-ink/5 ${i === 4 && v ? "bg-amber-50" : "bg-white"}`}><p className="text-xs text-ink/60">{l}</p><p className="mt-1 text-2xl font-semibold tracking-tight">{v}</p></div>))}</div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-64"><Search className="absolute left-3 top-2.5 size-4 text-ink/40" /><Input className="pl-9" placeholder="Search name, ID, CNIC, email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <div className="w-56"><Pick v={dept} set={f(setDept)} opts={["All departments", ...new Set(emps.map((p) => p.dept))]} /></div>
        <div className="w-52"><Pick v={cat} set={f(setCat)} opts={["All categories", "Academic Faculty", "Administrative / Support Staff"]} /></div>
        <div className="w-44"><Pick v={type} set={f(setType)} opts={["All types", "Permanent / Regular", "Contract", "Visiting"]} /></div>
        <div className="w-40"><Pick v={st} set={f(setSt)} opts={["All statuses", "Active", "On Leave", "Resigned", "Terminated"]} /></div>
        <Button className="ml-auto" disabled={ro} onClick={() => setForm({ e: blank(), isNew: true })}><Plus className="mr-1 size-4" />Hire employee</Button>
      </div>
      <Notice notice={notice} />
      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
        <TableHeader><TableRow>{["Employee", "Designation", "Department", "Type", "Joined", "Status", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-ink/60">No employees match these filters.</TableCell></TableRow>}
          {rows.map((p) => (<TableRow key={p.id}>
            <TableCell><span className="font-medium">{p.name}</span><span className="block font-mono text-xs text-ink/50">{p.empId}</span></TableCell>
            <TableCell>{p.designation}<span className="block text-xs text-ink/50">{p.kind === "Faculty" ? "Academic" : "Administrative"} · {p.qualification}</span></TableCell>
            <TableCell className="max-w-56 whitespace-normal">{p.dept}</TableCell>
            <TableCell><Badge variant="secondary">{p.employmentType}</Badge>
              {p.contractEnd && daysTo(p.contractEnd) <= 60 && <span className="mt-1 block text-xs text-amber-700">{daysTo(p.contractEnd) < 0 ? "Contract ended" : `Ends in ${daysTo(p.contractEnd)} days`}</span>}
              {p.probationEnd && daysTo(p.probationEnd) >= 0 && daysTo(p.probationEnd) <= 60 && <span className="mt-1 block text-xs text-amber-700">Probation ends in {daysTo(p.probationEnd)} days</span>}</TableCell>
            <TableCell>{fmtDate(p.joiningDate)}</TableCell><TableCell><Badge className={tone[p.status]}>{p.status}</Badge></TableCell>
            <TableCell className="text-right"><Button size="icon" variant="ghost" disabled={ro} aria-label="Edit employee" onClick={() => setForm({ e: p, isNew: false })}><Pencil className="size-4" /></Button>
              <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete employee" onClick={() => setDel(p)}><Trash2 className="size-4" /></Button></TableCell>
          </TableRow>))}
        </TableBody></Table></div>
      <Pager page={cur} pageCount={pages} total={shown.length} onPage={setPage} />
      {form && <EmployeeForm key={form.e.id || "new"} init={form.e} isNew={form.isNew} onClose={() => setForm(null)} />}
      <ConfirmDelete open={!!del} title="Delete employee" message={del ? `Delete ${del.name} (${del.empId}) permanently?` : ""} blocked={del ? blocker(del) : undefined} onCancel={() => setDel(null)}
        onConfirm={() => { if (del) { dispatch(deletePerson(del.id)); setNotice({ kind: "ok", text: `${del.name} was removed from the directory.` }); } setDel(null); }} />
    </div>
  );
}
