import { useState } from "react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { crHrs } from "@/apps/campus-erp/store/erpSlice";
import { addAsg, addLecture, setMark } from "@/apps/campus-erp/store/lmsSlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { WEIGHTS, offerings, result, roster } from "./calc";

export function Lms() {
  const st = useAppSelector((s) => s);
  const { courses, role } = st.erp, { people, assign } = st.hr, { lectures, assignments, marks } = st.lms;
  const dispatch = useAppDispatch();
  const edit = ["Super Admin", "Faculty"].includes(role);
  const teachers = people.filter((p) => p.kind === "Faculty" && Object.values(assign).includes(p.id));
  const [tn, setTn] = useState(""), [on, setOn] = useState("");
  const [lt, setLt] = useState(""), [lw, setLw] = useState("1"), [ll, setLl] = useState("");
  const [at, setAt] = useState(""), [tot, setTot] = useState("10"), [due, setDue] = useState("");
  const t = teachers.find((x) => x.name === tn) ?? teachers[0];
  if (!t) return <p className="text-sm text-ink/60">No course has a teacher yet. Assign teachers in the Faculty workload tab.</p>;
  const mine = offerings(st).filter((o) => assign[o.key] === t.id);
  const label = (k: string) => `${k.split("|")[0]} ${courses.find((c) => c.code === k.split("|")[0])?.title} · Section ${k.split("|")[1]}`;
  const off = mine.find((o) => label(o.key) === on) ?? mine[0];
  const lec = lectures.filter((l) => l.offering === off.key), asg = assignments.filter((a) => a.offering === off.key);
  const rows = roster(st, off.course, off.section);
  const num = (v: string, max: number) => (v === "" ? undefined : Math.max(0, Math.min(max, +v)));

  return (
    <div className="space-y-4">
      {!edit && <p className="text-sm text-amber-700">Only Super Admin and Faculty can change course content or marks. Viewing as {role}.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        <Field l="Teaching as"><Pick v={t.name} set={setTn} opts={teachers.map((x) => x.name)} /></Field>
        <Field l="Course workspace"><Pick v={label(off.key)} set={setOn} opts={mine.map((o) => label(o.key))} /></Field>
      </div>
      <Tabs defaultValue="lec" className="space-y-3">
        <TabsList><TabsTrigger value="lec">Lectures ({lec.length})</TabsTrigger><TabsTrigger value="asg">Assignments ({asg.length})</TabsTrigger><TabsTrigger value="marks">Marks & grades</TabsTrigger></TabsList>

        <TabsContent value="lec" className="space-y-3">
          <div className="grid gap-2 md:grid-cols-4">
            <Input disabled={!edit} placeholder="Lecture title" value={lt} onChange={(e) => setLt(e.target.value)} className="md:col-span-2" />
            <Input disabled={!edit} type="number" min={1} max={16} value={lw} onChange={(e) => setLw(e.target.value)} />
            <Input disabled={!edit} placeholder="File name or link" value={ll} onChange={(e) => setLl(e.target.value)} />
          </div>
          <Button disabled={!edit || !lt.trim()} onClick={() => { dispatch(addLecture({ id: "L" + Date.now(), offering: off.key, title: lt.trim(), week: +lw || 1, link: ll.trim() })); setLt(""); setLl(""); }}>Upload lecture</Button>
          <ul className="space-y-1 text-sm">{lec.length === 0 && <li className="text-ink/60">No lectures yet. Upload the first lecture above.</li>}
            {[...lec].sort((a, b) => a.week - b.week).map((l) => <li key={l.id} className="rounded border border-ink/5 bg-white px-3 py-2"><b>Week {l.week}</b> · {l.title}{l.link && <span className="text-ink/60"> · {l.link}</span>}</li>)}</ul>
        </TabsContent>

        <TabsContent value="asg" className="space-y-3">
          <div className="grid gap-2 md:grid-cols-4">
            <Input disabled={!edit} placeholder="Assignment title" value={at} onChange={(e) => setAt(e.target.value)} className="md:col-span-2" />
            <Input disabled={!edit} type="number" min={1} value={tot} onChange={(e) => setTot(e.target.value)} />
            <Input disabled={!edit} type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
          <Button disabled={!edit || !at.trim() || !(+tot > 0)} onClick={() => { dispatch(addAsg({ id: "A" + Date.now(), offering: off.key, title: at.trim(), total: +tot, due })); setAt(""); }}>Create assignment</Button>
          <p className="text-xs text-ink/60">Marks field is the total marks for the assignment. Scores are entered in Marks & grades and count toward the {WEIGHTS.sessional}-mark sessional.</p>
          <ul className="space-y-1 text-sm">{asg.length === 0 && <li className="text-ink/60">No assignments yet.</li>}
            {asg.map((a) => <li key={a.id} className="rounded border border-ink/5 bg-white px-3 py-2"><b>{a.title}</b> · {a.total} marks{a.due && ` · due ${a.due}`}</li>)}</ul>
        </TabsContent>

        <TabsContent value="marks" className="space-y-2">
          <p className="text-xs text-ink/60">Sessional {WEIGHTS.sessional} (from assignments) + Midterm {WEIGHTS.mid} + Final {WEIGHTS.fin} = 100. A grade appears once Midterm and Final are entered.</p>
          <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>
              <TableHead>Roll no.</TableHead><TableHead>Student</TableHead>
              {asg.map((a) => <TableHead key={a.id}>{a.title} /{a.total}</TableHead>)}
              <TableHead>Midterm /{WEIGHTS.mid}</TableHead><TableHead>Final /{WEIGHTS.fin}</TableHead><TableHead>Sessional</TableHead><TableHead>Total</TableHead><TableHead>Grade</TableHead>
            </TableRow></TableHeader>
            <TableBody>{rows.map((s) => { const key = `${s.id}|${off.course}`, m = marks[key], r = result(m, asg);
              const cell = (field: string, val: number | undefined, max: number) => (
                <Input disabled={!edit} type="number" className="w-20" value={val ?? ""} onChange={(e) => dispatch(setMark({ key, field, value: num(e.target.value, max) }))} />);
              return (<TableRow key={s.id}>
                <TableCell className="font-mono">{s.rollNo}</TableCell><TableCell className="font-medium">{s.name}</TableCell>
                {asg.map((a) => <TableCell key={a.id}>{cell(a.id, m?.asg[a.id], a.total)}</TableCell>)}
                <TableCell>{cell("mid", m?.mid, WEIGHTS.mid)}</TableCell><TableCell>{cell("fin", m?.fin, WEIGHTS.fin)}</TableCell>
                <TableCell>{r.ses.toFixed(1)}</TableCell><TableCell>{r.total.toFixed(1)}</TableCell>
                <TableCell>{r.complete ? <Badge className={r.gp === 0 ? "bg-ink" : "bg-emerald-600"}>{r.letter} · {r.gp.toFixed(2)}</Badge> : <span className="text-xs text-ink/60">Pending</span>}</TableCell>
              </TableRow>); })}</TableBody>
          </Table></div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function Results() {
  const st = useAppSelector((s) => s);
  const { courses, policy } = st.erp, { section, enrol } = st.sis, { assignments, marks } = st.lms;
  const students = st.admissions.list.filter((a) => a.status === "Admitted" && section[a.id]);
  const rows = students.map((a) => {
    let cr = 0, pts = 0;
    const done = (enrol[a.id] ?? []).flatMap((c) => {
      const r = result(marks[`${a.id}|${c}`], assignments.filter((x) => x.offering === `${c}|${section[a.id]}`));
      if (!r.complete) return [];
      const ch = crHrs(courses.find((x) => x.code === c)!); cr += ch; pts += r.gp * ch;
      return [`${c} ${r.letter}`];
    });
    return { a, done, cr, gpa: cr ? pts / cr : null };
  });
  return (
    <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
      <TableHeader><TableRow>{["Roll no.", "Student", "Graded courses", "Credit hrs", "GPA", "CGPA", "Standing"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>
        {rows.length === 0 && <TableRow><TableCell colSpan={7} className="text-ink/60">No sectioned students yet. Assign sections in Step 4.</TableCell></TableRow>}
        {rows.map(({ a, done, cr, gpa }) => (<TableRow key={a.id}>
          <TableCell className="font-mono">{a.rollNo}</TableCell><TableCell className="font-medium">{a.name}</TableCell>
          <TableCell>{done.join(", ") || "None yet"}</TableCell><TableCell>{cr}</TableCell>
          <TableCell>{gpa === null ? "-" : gpa.toFixed(2)}</TableCell><TableCell>{gpa === null ? "-" : gpa.toFixed(2)}</TableCell>
          <TableCell>{gpa === null ? <span className="text-xs text-ink/60">Results pending</span> : <Badge className={gpa < policy.probationCGPA ? "bg-amber-600" : "bg-emerald-600"}>{gpa < policy.probationCGPA ? `Probation (below ${policy.probationCGPA.toFixed(2)})` : "Good standing"}</Badge>}</TableCell>
        </TableRow>))}
      </TableBody>
    </Table></div>
  );
}
