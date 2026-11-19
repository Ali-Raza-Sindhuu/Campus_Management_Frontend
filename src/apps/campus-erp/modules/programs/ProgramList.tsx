import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Program, deleteProgram, upsertProgram } from "@/apps/campus-erp/store/erpSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";

const LEVELS = ["BS 4-Year", "MS/MPhil", "PhD"], SHIFTS = ["Morning", "Evening", "Weekend"];
const RANGE: Record<string, [number, number]> = { "BS 4-Year": [130, 136], "MS/MPhil": [30, 66], PhD: [18, 36] };
const blank = (dept: string): Program => ({ code: "", title: "", dept, faculty: "", hecCode: "", level: "BS 4-Year", credits: 132, semesters: 8, eligibility: "50% in HSSC Pre-Eng / ICS", minPct: 50, shifts: ["Morning"], seats: 60 });

export default function ProgramList() {
  const { programs, scheme } = useAppSelector((s) => s.erp), { depts, faculties } = useAppSelector((s) => s.org);
  const batches = useAppSelector((s) => s.batches.list), applicants = useAppSelector((s) => s.admissions.list);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [f, setF] = useState<Program | null>(null), [isNew, setIsNew] = useState(false), [note, setNote] = useState("");
  const [lvl, setLvl] = useState("All levels"), [q, setQ] = useState("");
  const up = (p: Partial<Program>) => setF((x) => x && { ...x, ...p });
  const dLabel = (c: string) => { const d = depts.find((x) => x.code === c); return d ? `${d.code} · ${d.name}` : ""; };
  const shown = programs.filter((p) => (lvl === "All levels" || p.level === lvl) && (p.code + p.title).toLowerCase().includes(q.toLowerCase()));
  const [lo, hi] = f ? RANGE[f.level] : [0, 0];
  const err = !f ? "" : !f.code.trim() || !f.title.trim() || !f.hecCode.trim() || !f.dept ? "Code, title, HEC code and department are required."
    : isNew && programs.some((p) => p.code === f.code.trim()) ? "This program code already exists."
    : programs.some((p) => p.code !== f.code && p.hecCode === f.hecCode.trim()) ? "This HEC program code is used by another program."
    : !(f.credits >= lo && f.credits <= hi) ? `${f.level} programs need ${lo} to ${hi} credit hours.`
    : !(f.minPct >= 0 && f.minPct <= 100) ? "Minimum eligibility % must be between 0 and 100."
    : !f.shifts.length ? "Choose at least one shift." : !(f.seats >= 1) ? "Maximum seat intake must be at least 1." : "";
  const del = (p: Program) => {
    const nb = batches.filter((b) => b.program === p.code).length, na = applicants.filter((a) => a.programCode === p.code).length, nc = Object.values(scheme[p.code] ?? {}).flat().length;
    if (nb || na || nc) return setNote(`Cannot delete ${p.code}: ${[nb && `${nb} batch(es)`, na && `${na} applicant(s)`, nc && `${nc} study scheme course(s)`].filter(Boolean).join(", ")} depend on it.`);
    if (confirm(`Delete ${p.title}?`)) { dispatch(deleteProgram(p.code)); setNote(""); }
  };
  const save = () => { const d = depts.find((x) => x.code === f!.dept)!; dispatch(upsertProgram({ ...f!, code: f!.code.trim(), title: f!.title.trim(), hecCode: f!.hecCode.trim(), faculty: faculties.find((x) => x.id === d.facultyId)?.name ?? "" })); setF(null); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-44"><Pick v={lvl} set={setLvl} opts={["All levels", ...LEVELS]} /></div>
        <Input className="w-52" placeholder="Search program" value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="text-sm text-ink/60">{shown.length} programs</p>
        <Button className="ml-auto" disabled={ro} onClick={() => { setIsNew(true); setF(blank(depts[0]?.code ?? "")); }}><Plus className="mr-1 size-4" />Add program</Button>
      </div>
      {note && <p className="rounded-2xl bg-amber-50 px-4 py-2 text-sm text-amber-700">{note}</p>}
      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
        <TableHeader><TableRow>{["Code", "Program", "Department", "HEC code", "Level", "Cr. Hrs", "Eligibility", "Shifts", "Max intake", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {shown.length === 0 && <TableRow><TableCell colSpan={10} className="text-ink/60">No programs match.</TableCell></TableRow>}
          {shown.map((p) => (<TableRow key={p.code}>
            <TableCell className="font-medium">{p.code}</TableCell><TableCell>{p.title}</TableCell><TableCell>{p.dept}</TableCell><TableCell className="font-mono text-xs">{p.hecCode}</TableCell>
            <TableCell>{p.level}</TableCell><TableCell>{p.credits}</TableCell><TableCell className="max-w-56 whitespace-normal text-xs">{p.eligibility}<span className="block text-ink/60">Min {p.minPct}%</span></TableCell>
            <TableCell className="space-x-1">{p.shifts.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}</TableCell><TableCell>{p.seats}</TableCell>
            <TableCell className="text-right"><Button size="icon" variant="ghost" disabled={ro} aria-label="Edit program" onClick={() => { setIsNew(false); setF(p); }}><Pencil className="size-4" /></Button>
              <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete program" onClick={() => del(p)}><Trash2 className="size-4" /></Button></TableCell></TableRow>))}
        </TableBody></Table></div>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>{isNew ? "New degree program" : "Edit degree program"}</DialogTitle></DialogHeader>
          {f && (<div className="grid grid-cols-2 gap-3">
            <Field l="Program code"><Input disabled={!isNew} value={f.code} onChange={(e) => up({ code: e.target.value.toUpperCase() })} /></Field>
            <Field l="HEC program code"><Input value={f.hecCode} onChange={(e) => up({ hecCode: e.target.value.toUpperCase() })} /></Field>
            <div className="col-span-2"><Field l="Program title"><Input value={f.title} onChange={(e) => up({ title: e.target.value })} /></Field></div>
            <div className="col-span-2"><Field l="Department"><Pick v={dLabel(f.dept)} set={(v) => up({ dept: v.split(" · ")[0] })} opts={depts.map((d) => dLabel(d.code))} /></Field></div>
            <Field l="Degree level"><Pick v={f.level} set={(v) => up({ level: v, credits: RANGE[v][0], semesters: v === "BS 4-Year" ? 8 : v === "PhD" ? 6 : 4 })} opts={LEVELS} /></Field>
            <Field l={`Total credit hours (${lo}-${hi})`}><Input type="number" value={f.credits} onChange={(e) => up({ credits: +e.target.value })} /></Field>
            <Field l="Duration (semesters)"><Input type="number" min={1} value={f.semesters} onChange={(e) => up({ semesters: +e.target.value })} /></Field>
            <Field l="Maximum seat intake"><Input type="number" min={1} value={f.seats} onChange={(e) => up({ seats: +e.target.value })} /></Field>
            <div className="col-span-2"><Field l="Eligibility rule (text)"><Input value={f.eligibility} onChange={(e) => up({ eligibility: e.target.value })} /></Field></div>
            <Field l="Minimum % required (used by admissions)"><Input type="number" value={f.minPct} onChange={(e) => up({ minPct: +e.target.value })} /></Field>
            <Field l="Allowed shifts"><div className="flex flex-wrap gap-1">{SHIFTS.map((s) => (
              <Button key={s} size="sm" type="button" variant={f.shifts.includes(s) ? "default" : "outline"} onClick={() => up({ shifts: f.shifts.includes(s) ? f.shifts.filter((x) => x !== s) : [...f.shifts, s] })}>{s}</Button>))}</div></Field>
            {err && <p className="col-span-2 text-sm text-amber-700">{err}</p>}
            <Button className="col-span-2" disabled={!!err} onClick={save}>Save program</Button></div>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
