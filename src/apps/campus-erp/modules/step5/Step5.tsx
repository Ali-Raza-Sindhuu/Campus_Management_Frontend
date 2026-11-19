import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { crHrs } from "@/apps/campus-erp/store/erpSlice";
import { DESIGNATIONS, LOAD, Person, assignOffering, kindOf, upsertPerson } from "@/apps/campus-erp/store/hrSlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { Lms, Results } from "./Lms";
import { offerings } from "./calc";

const blank: Person = { id: "", name: "", kind: "Faculty", designation: "Lecturer", dept: "", qualification: "MS/MPhil", email: "", maxLoad: 15 };

export default function Step5() {
  const st = useAppSelector((s) => s);
  const { courses, role } = st.erp, { people, assign } = st.hr;
  const dispatch = useAppDispatch();
  const hrEdit = role === "Super Admin";
  const [f, setF] = useState<Person | null>(null);
  const up = (p: Partial<Person>) => setF((x) => x && { ...x, ...p });
  const faculty = people.filter((p) => p.kind === "Faculty");
  const offs = offerings(st);
  const title = (c: string) => courses.find((x) => x.code === c)?.title ?? c;
  const load = (id: string) => offs.filter((o) => assign[o.key] === id).reduce((n, o) => n + crHrs(courses.find((c) => c.code === o.course)!), 0);
  const ok = !!f && f.name.trim().length > 2 && f.email.includes("@") && f.dept.trim();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">HR, faculty workload & LMS</h1>
      <Tabs defaultValue="hr" className="space-y-4">
        <TabsList><TabsTrigger value="hr">Staff directory</TabsTrigger><TabsTrigger value="load">Faculty workload</TabsTrigger><TabsTrigger value="lms">LMS course workspace</TabsTrigger><TabsTrigger value="res">GPA & CGPA</TabsTrigger></TabsList>

        <TabsContent value="hr" className="space-y-3">
          <div className="flex justify-between"><p className="text-sm text-ink/60">{faculty.length} faculty, {people.length - faculty.length} non-teaching staff. Only Super Admin can edit HR records.</p>
            <Button disabled={!hrEdit} onClick={() => setF({ ...blank, id: "P" + Date.now() })}><Plus className="mr-1 h-4 w-4" />Add employee</Button></div>
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["Name", "Designation", "Department", "Qualification", "Email", "Max load", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{people.map((p) => (<TableRow key={p.id}>
              <TableCell className="font-medium">{p.name}</TableCell><TableCell><Badge variant={p.kind === "Faculty" ? "default" : "secondary"}>{p.designation}</Badge></TableCell>
              <TableCell>{p.dept}</TableCell><TableCell>{p.qualification}</TableCell><TableCell>{p.email}</TableCell><TableCell>{p.kind === "Faculty" ? `${p.maxLoad} Cr. Hrs` : "-"}</TableCell>
              <TableCell><Button size="icon" variant="ghost" disabled={!hrEdit} onClick={() => setF(p)}><Pencil className="h-4 w-4" /></Button></TableCell>
            </TableRow>))}</TableBody>
          </Table></div>
        </TabsContent>

        <TabsContent value="load" className="space-y-4">
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["Course", "Section", "Students", "Assigned teacher"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {offs.length === 0 && <TableRow><TableCell colSpan={4} className="text-ink/60">No courses are running yet. Enroll students in sections in Step 4 first.</TableCell></TableRow>}
              {offs.map((o) => (<TableRow key={o.key}>
                <TableCell className="font-medium">{o.course} {title(o.course)}</TableCell><TableCell>{o.section}</TableCell><TableCell>{o.n}</TableCell>
                <TableCell className="w-64"><Pick off={!hrEdit && role !== "Admission Counselor"} v={people.find((p) => p.id === assign[o.key])?.name ?? "Unassigned"}
                  set={(v) => dispatch(assignOffering({ key: o.key, id: faculty.find((p) => p.name === v)?.id ?? null }))} opts={["Unassigned", ...faculty.map((p) => p.name)]} /></TableCell>
              </TableRow>))}
            </TableBody>
          </Table></div>
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["Faculty", "Designation", "Sections", "Credit hours", "Max", "Status"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{faculty.map((p) => { const l = load(p.id); return (<TableRow key={p.id}>
              <TableCell className="font-medium">{p.name}</TableCell><TableCell>{p.designation}</TableCell><TableCell>{offs.filter((o) => assign[o.key] === p.id).length}</TableCell>
              <TableCell>{l}</TableCell><TableCell>{p.maxLoad}</TableCell><TableCell><Badge className={l > p.maxLoad ? "bg-ink" : "bg-emerald-600"}>{l > p.maxLoad ? `Overloaded by ${l - p.maxLoad}` : "Within load"}</Badge></TableCell>
            </TableRow>); })}</TableBody>
          </Table></div>
        </TabsContent>

        <TabsContent value="lms"><Lms /></TabsContent>
        <TabsContent value="res" className="space-y-2">
          <p className="text-xs text-ink/60">GPA = grade points weighted by credit hours across graded courses. Probation applies below the CGPA threshold set in Step 1.</p><Results />
        </TabsContent>
      </Tabs>

      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Employee record</DialogTitle></DialogHeader>
          {f && (<div className="grid grid-cols-2 gap-3">
            <Field l="Full name"><Input value={f.name} onChange={(e) => up({ name: e.target.value })} /></Field>
            <Field l="Designation"><Pick v={f.designation} set={(d) => up({ designation: d, kind: kindOf(d), maxLoad: LOAD[d] ?? 0 })} opts={DESIGNATIONS} /></Field>
            <Field l="Department"><Input value={f.dept} onChange={(e) => up({ dept: e.target.value })} /></Field>
            <Field l="Qualification"><Pick v={f.qualification} set={(q) => up({ qualification: q })} opts={["BS", "MS/MPhil", "PhD"]} /></Field>
            <Field l="Email"><Input value={f.email} onChange={(e) => up({ email: e.target.value })} /></Field>
            {f.kind === "Faculty" && <Field l="Max credit hours"><Input type="number" value={f.maxLoad} onChange={(e) => up({ maxLoad: +e.target.value })} /></Field>}
            <Button className="col-span-2" disabled={!ok} onClick={() => { dispatch(upsertPerson(f)); setF(null); }}>Save employee</Button>
          </div>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
