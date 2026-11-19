import { useState } from "react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { addApplicant, issueVoucher, payVoucher, Applicant } from "@/apps/campus-erp/store/admissionsSlice";
import { Mark, Session, setEnrol, setSection, upsertSession } from "@/apps/campus-erp/store/sisSlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { fees } from "../step3/calc";

const DEMO: [string, string, string][] = [["Ayesha Siddiqui", "BSCS", "35202-4412907-2"], ["Usman Ghani", "BSCS", "35201-7783120-5"], ["Fatima Noor", "BSCS", "35202-9051836-4"],
  ["Hassan Raza", "BSCS", "35200-3318472-9"], ["Maryam Iqbal", "BBA", "35202-2267419-0"], ["Bilal Ahmed", "BBA", "35201-5590283-7"]];
const today = () => new Date().toISOString().slice(0, 10);

export default function Step4() {
  const st = useAppSelector((s) => s);
  const { programs, courses, scheme, policy } = st.erp, { section, enrol, sessions } = st.sis;
  const students = st.admissions.list.filter((a) => a.status === "Admitted").sort((a, b) => a.rollNo!.localeCompare(b.rollNo!));
  const dispatch = useAppDispatch();
  const min = policy.minAttendance;
  const sem1 = (code: string) => scheme[code]?.[1] ?? [];
  const title = (c: string) => courses.find((x) => x.code === c)?.title ?? c;
  const [dlg, setDlg] = useState<Applicant | null>(null);
  const [course, setCourse] = useState(""), [sec, setSec] = useState("A"), [date, setDate] = useState(today());
  const [draft, setDraft] = useState<{ key: string; marks: Record<string, Mark> }>({ key: "", marks: {} });

  const assign = (a: Applicant, s: string | null) => {
    dispatch(setSection({ id: a.id, section: s }));
    if (s && !enrol[a.id]) dispatch(setEnrol({ id: a.id, codes: sem1(a.programCode) }));
  };
  const seed = () => DEMO.forEach(([name, programCode, cnic], i) => {
    const id = "D" + i + Date.now(), a: Applicant = { id, name, cnic, mobile: "0300-0000000", programCode, shift: "Morning", hsscPct: 75, date: today(), docs: [true, true, true, true], admission: "Regular", status: "Applied", fee: fees(st, programCode, "")! };
    dispatch(addApplicant(a)); dispatch(issueVoucher({ id, voucherNo: "99" + i + "0000000" })); dispatch(payVoucher(id));
  });

  const courseOpts = [...new Set(students.flatMap((s) => enrol[s.id] ?? []))];
  const cur = courseOpts.includes(course) ? course : courseOpts[0] ?? "";
  const key = `${cur}|${sec}|${date}`;
  const roster = students.filter((s) => section[s.id] === sec && enrol[s.id]?.includes(cur));
  const saved = sessions.find((x) => x.id === key);
  const marks = draft.key === key ? draft.marks : saved?.marks ?? {};
  const mk = (id: string): Mark => marks[id] ?? "P";
  const setMk = (id: string, m: Mark) => setDraft({ key, marks: { ...Object.fromEntries(roster.map((r) => [r.id, mk(r.id)])), [id]: m } });
  const stat = (id: string, c: string, live: boolean) => {
    const held = sessions.filter((x) => x.course === c && id in x.marks && !(live && x.id === key));
    let present = held.filter((x) => x.marks[id] === "P").length, total = held.length;
    if (live) { total++; present += mk(id) === "P" ? 1 : 0; }
    return { total, present, pct: total ? (present / total) * 100 : 100 };
  };
  const save = () => dispatch(upsertSession({ id: key, course: cur, section: sec, date, marks: Object.fromEntries(roster.map((r) => [r.id, mk(r.id)])) as Record<string, Mark> }));
  const low = roster.filter((r) => stat(r.id, cur, true).pct < min).length;

  const shortage = students.flatMap((s) => (enrol[s.id] ?? []).map((c) => ({ s, c, ...stat(s.id, c, false) }))).filter((r) => r.total > 0 && r.pct < min);

  if (students.length === 0) return (
    <div className="space-y-3 rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-6">
      <h1 className="text-xl font-semibold">Student lifecycle, sections & attendance</h1>
      <p className="text-sm text-ink/60">No enrolled students yet. Students appear here once their fee voucher is paid in Step 3.</p>
      <Button variant="outline" onClick={seed}>Add 6 demo students</Button>
    </div>);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Student lifecycle, sections & attendance</h1>
      <Tabs defaultValue="students" className="space-y-4">
        <TabsList><TabsTrigger value="students">Students & sections</TabsTrigger><TabsTrigger value="att">Attendance sheet</TabsTrigger><TabsTrigger value="short">Shortage report ({shortage.length})</TabsTrigger></TabsList>

        <TabsContent value="students" className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink/60">{students.length} enrolled students from Step 3</p>
            <Button variant="outline" onClick={() => students.filter((s) => !section[s.id]).forEach((s, i) => assign(s, i % 2 ? "B" : "A"))}>Auto-split unassigned into A / B</Button>
          </div>
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["Roll no.", "Student", "Program", "Section", "Semester 1 courses", "Lifecycle"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{students.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-mono">{a.rollNo}</TableCell>
                <TableCell className="font-medium">{a.name}{a.admission === "Provisional" && <Badge variant="outline" className="ml-2">Provisional</Badge>}</TableCell>
                <TableCell>{a.programCode}</TableCell>
                <TableCell className="w-36"><Pick v={section[a.id] ?? "Unassigned"} set={(v) => assign(a, v === "Unassigned" ? null : v)} opts={["Unassigned", "A", "B"]} /></TableCell>
                <TableCell><Button size="sm" variant="outline" disabled={!sem1(a.programCode).length} onClick={() => setDlg(a)}>{sem1(a.programCode).length ? `${enrol[a.id]?.length ?? 0} of ${sem1(a.programCode).length} enrolled` : "No Semester 1 scheme"}</Button></TableCell>
                <TableCell><Badge className={section[a.id] && enrol[a.id]?.length ? "bg-emerald-600" : "bg-amber-600"}>{section[a.id] && enrol[a.id]?.length ? "Active · Semester 1" : "Awaiting section"}</Badge></TableCell>
              </TableRow>))}</TableBody>
          </Table></div>
          {students.some((a) => !sem1(a.programCode).length) && <p className="text-sm text-amber-700">Some programs have no Semester 1 courses. Assign them in Step 1 under Study scheme.</p>}
        </TabsContent>

        <TabsContent value="att" className="space-y-3">
          {courseOpts.length === 0 ? <p className="text-sm text-ink/60">Assign a section to at least one student to enroll them in Semester 1 courses.</p> : (<>
            <div className="grid gap-3 md:grid-cols-3">
              <Field l="Course"><Pick v={cur} set={setCourse} opts={courseOpts} /></Field>
              <Field l="Section"><Pick v={sec} set={setSec} opts={["A", "B"]} /></Field>
              <Field l="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            </div>
            <p className="text-sm text-ink/60">{title(cur)} · Section {sec} · {roster.length} students · {saved ? "Saved sheet, editing" : "New sheet, everyone starts as present"}</p>
            {low > 0 && <p className="text-sm font-medium text-amber-700">{low} student(s) would be below {min}% with this sheet.</p>}
            <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
              <TableHeader><TableRow>{["Roll no.", "Student", "Mark", `Attendance (min ${min}%)`].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {roster.length === 0 && <TableRow><TableCell colSpan={4} className="text-ink/60">No students in Section {sec} for this course.</TableCell></TableRow>}
                {roster.map((r) => { const t = stat(r.id, cur, true); const bad = t.pct < min; return (
                  <TableRow key={r.id} className={bad ? "bg-amber-50" : ""}>
                    <TableCell className="font-mono">{r.rollNo}</TableCell><TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell className="space-x-1">{(["P", "A"] as Mark[]).map((m) => (
                      <Button key={m} size="sm" variant={mk(r.id) === m ? "default" : "outline"} className={mk(r.id) === m ? (m === "P" ? "bg-emerald-600" : "bg-ink") : ""} onClick={() => setMk(r.id, m)}>{m === "P" ? "Present" : "Absent"}</Button>))}</TableCell>
                    <TableCell><Badge className={bad ? "bg-ink" : "bg-emerald-600"}>{t.pct.toFixed(0)}%</Badge> <span className="text-xs text-ink/60">{t.present}/{t.total} classes{bad && " · below minimum"}</span></TableCell>
                  </TableRow>); })}
              </TableBody>
            </Table></div>
            <div className="flex gap-2"><Button disabled={!roster.length} onClick={save}>Save attendance</Button>
              <Button variant="outline" disabled={!roster.length} onClick={() => setDraft({ key, marks: Object.fromEntries(roster.map((r) => [r.id, "P"])) })}>Mark all present</Button></div>
          </>)}
        </TabsContent>

        <TabsContent value="short">
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["Roll no.", "Student", "Course", "Attended", "Percentage", "Exam status"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {shortage.length === 0 && <TableRow><TableCell colSpan={6} className="text-ink/60">No student is below {min}% in a saved sheet.</TableCell></TableRow>}
              {shortage.map((r) => (<TableRow key={r.s.id + r.c}>
                <TableCell className="font-mono">{r.s.rollNo}</TableCell><TableCell>{r.s.name}</TableCell><TableCell>{r.c} {title(r.c)}</TableCell>
                <TableCell>{r.present}/{r.total}</TableCell><TableCell><Badge className="bg-ink">{r.pct.toFixed(0)}%</Badge></TableCell><TableCell>Not allowed to sit exam</TableCell>
              </TableRow>))}
            </TableBody>
          </Table></div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!dlg} onOpenChange={(o) => !o && setDlg(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Semester 1 courses · {dlg?.name}</DialogTitle></DialogHeader>
          {dlg && sem1(dlg.programCode).map((c) => { const on = enrol[dlg.id]?.includes(c) ?? false; return (
            <label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={on}
              onChange={() => dispatch(setEnrol({ id: dlg.id, codes: on ? (enrol[dlg.id] ?? []).filter((x) => x !== c) : [...(enrol[dlg.id] ?? []), c] }))} />{c} · {title(c)}</label>); })}
        </DialogContent>
      </Dialog>
    </div>
  );
}
