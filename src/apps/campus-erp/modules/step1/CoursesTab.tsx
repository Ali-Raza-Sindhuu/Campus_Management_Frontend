import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Course, crHrs, upsertCourse } from "@/apps/campus-erp/store/erpSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "./common";

const blank: Course = { code: "", title: "", theory: 3, lab: 0, type: "Core", prereqs: [], coreqs: [] };

export default function CoursesTab() {
  const courses = useAppSelector((s) => s.erp.courses);
  const dispatch = useAppDispatch(); const ro = useReadOnly();
  const [f, setF] = useState<Course | null>(null);
  const up = (k: keyof Course, v: any) => setF((p) => p && { ...p, [k]: v });
  const save = () => { if (!f || !f.code.trim() || !f.title.trim() || f.prereqs.includes(f.code)) return; dispatch(upsertCourse(f)); setF(null); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between">
        <p className="text-sm text-ink/60">{courses.length} courses in the master catalog</p>
        <Button disabled={ro} onClick={() => setF(blank)}><Plus className="mr-1 h-4 w-4" />Add new course</Button>
      </div>
      <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <Table>
          <TableHeader><TableRow>{["Code", "Title", "Cr. Hrs", "Type", "Pre-requisite"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{courses.map((c) => (
            <TableRow key={c.code} className={ro ? "" : "cursor-pointer"} onClick={() => !ro && setF(c)}>
              <TableCell className="font-medium">{c.code}</TableCell><TableCell>{c.title}</TableCell>
              <TableCell>{c.theory}+{c.lab} <span className="text-ink/60">({crHrs(c)})</span></TableCell>
              <TableCell><Badge variant="secondary">{c.type}</Badge></TableCell><TableCell>{c.prereqs.join(", ") || "None"}</TableCell>
            </TableRow>))}</TableBody>
        </Table>
      </div>
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Course details</DialogTitle></DialogHeader>
          {f && (
            <div className="grid grid-cols-2 gap-3">
              <Field l="Course code"><Input value={f.code} onChange={(e) => up("code", e.target.value.toUpperCase())} /></Field>
              <Field l="Course title"><Input value={f.title} onChange={(e) => up("title", e.target.value)} /></Field>
              <Field l="Theory credit hours"><Input type="number" min={0} value={f.theory} onChange={(e) => up("theory", +e.target.value)} /></Field>
              <Field l="Lab credit hours"><Input type="number" min={0} value={f.lab} onChange={(e) => up("lab", +e.target.value)} /></Field>
              <Field l="Course type"><Pick v={f.type} set={(v) => up("type", v)} opts={["Core", "Elective", "General Ed"]} /></Field>
              <Field l="Pre-requisite">
                <Pick v={f.prereqs[0] ?? "None"} set={(v) => up("prereqs", v === "None" ? [] : [v])}
                  opts={["None", ...courses.filter((c) => c.code !== f.code).map((c) => c.code)]} />
              </Field>
              <Button className="col-span-2" onClick={save}>Save course</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
