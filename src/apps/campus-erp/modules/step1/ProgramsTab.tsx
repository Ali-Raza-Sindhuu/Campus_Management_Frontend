import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Program, upsertProgram } from "@/apps/campus-erp/store/erpSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "./common";

const blank: Program = { code: "", title: "", dept: "", faculty: "", hecCode: "", level: "BS 4-Year", credits: 130, semesters: 8, eligibility: "50% in HSSC", minPct: 50, shifts: ["Morning"], seats: 50 };

export default function ProgramsTab() {
  const programs = useAppSelector((s) => s.erp.programs);
  const FACULTIES = useAppSelector((s) => s.org.faculties).map((f) => f.name);
  const dispatch = useAppDispatch(); const ro = useReadOnly();
  const [f, setF] = useState<Program | null>(null);
  const up = (k: keyof Program, v: any) => setF((p) => p && { ...p, [k]: v });
  const bad = f?.level === "BS 4-Year" && (f.credits < 130 || f.credits > 136);
  const save = () => { if (!f || !f.code.trim() || !f.title.trim() || bad) return; dispatch(upsertProgram(f)); setF(null); };

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <p className="text-sm text-ink/60">{programs.length} programs across {FACULTIES.length} faculties</p>
        <Button disabled={ro} onClick={() => setF({ ...blank, faculty: FACULTIES[0] ?? "" })}><Plus className="mr-1 h-4 w-4" />Add program</Button>
      </div>
      {FACULTIES.map((fac) => (
        <section key={fac} className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
          <h3 className="border-b border-ink/5 px-4 py-3 font-semibold">{fac}</h3>
          <Table>
            <TableHeader><TableRow>{["Code", "Title", "Level", "Cr. Hrs", "Duration", "Eligibility", "Shifts", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {programs.filter((p) => p.faculty === fac).map((p) => (
                <TableRow key={p.code}>
                  <TableCell className="font-medium">{p.code}</TableCell><TableCell>{p.title}</TableCell><TableCell>{p.level}</TableCell>
                  <TableCell>{p.credits}</TableCell><TableCell>{p.semesters} Semesters</TableCell><TableCell>{p.eligibility}</TableCell>
                  <TableCell className="space-x-1">{p.shifts.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}</TableCell>
                  <TableCell><Button size="icon" variant="ghost" disabled={ro} onClick={() => setF(p)}><Pencil className="h-4 w-4" /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      ))}
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{programs.some((p) => p.code === f?.code) ? "Edit program" : "New program"}</DialogTitle></DialogHeader>
          {f && (
            <div className="grid grid-cols-2 gap-3">
              <Field l="Program code"><Input value={f.code} onChange={(e) => up("code", e.target.value.toUpperCase())} /></Field>
              <Field l="Program title"><Input value={f.title} onChange={(e) => up("title", e.target.value)} /></Field>
              <Field l="Faculty"><Pick v={f.faculty} set={(v) => up("faculty", v)} opts={FACULTIES} /></Field>
              <Field l="Degree level"><Pick v={f.level} set={(v) => up("level", v)} opts={["BS 4-Year", "MS", "PhD"]} /></Field>
              <Field l="Total credit hours"><Input type="number" value={f.credits} onChange={(e) => up("credits", +e.target.value)} /></Field>
              <Field l="Duration (semesters)"><Input type="number" value={f.semesters} onChange={(e) => up("semesters", +e.target.value)} /></Field>
              <Field l="Minimum eligibility"><Input value={f.eligibility} onChange={(e) => up("eligibility", e.target.value)} /></Field>
              <Field l="Active shifts">
                <div className="flex gap-1">{["Morning", "Evening", "Weekend"].map((s) => (
                  <Button key={s} size="sm" type="button" variant={f.shifts.includes(s) ? "default" : "outline"}
                    onClick={() => up("shifts", f.shifts.includes(s) ? f.shifts.filter((x) => x !== s) : [...f.shifts, s])}>{s}</Button>))}</div>
              </Field>
              {bad && <p className="col-span-2 text-sm text-amber-700">BS programs need 130–136 credit hours.</p>}
              <Button className="col-span-2" onClick={save}>Save program</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
