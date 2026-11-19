import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { CATEGORIES, Course, crHrs, deleteCourse, upsertCourse } from "@/apps/campus-erp/store/erpSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { PAGE_SIZE, Pager } from "../org/OrgShared";

const closure = (code: string, map: Map<string, Course>, seen = new Set<string>()) => {
  for (const p of map.get(code)?.prereqs ?? []) if (!seen.has(p)) { seen.add(p); closure(p, map, seen); }
  return seen;
};
const blank: Course = { code: "", title: "", theory: 3, lab: 0, type: "Core", prereqs: [], coreqs: [], minCredits: undefined };

function MultiPick({ label, all, value, onChange, exclude }: { label: string; all: Course[]; value: string[]; onChange: (v: string[]) => void; exclude: string }) {
  const [q, setQ] = useState("");
  const opts = all.filter((c) => c.code !== exclude && (c.code + c.title).toLowerCase().includes(q.toLowerCase()));
  return <Field l={label}>
    <div className="flex min-h-7 flex-wrap gap-1">{value.map((v) => <button key={v} type="button" onClick={() => onChange(value.filter((x) => x !== v))} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{v} ×</button>)}</div>
    <Input placeholder="Search courses to add" value={q} onChange={(e) => setQ(e.target.value)} />
    <div className="max-h-32 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 text-sm">{opts.map((c) => <label key={c.code} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-blue-50"><input type="checkbox" checked={value.includes(c.code)} onChange={() => onChange(value.includes(c.code) ? value.filter((x) => x !== c.code) : [...value, c.code])} />{c.code} · {c.title}</label>)}{opts.length === 0 && <p className="px-2 py-3 text-xs text-slate-400">No matching courses.</p>}</div>
  </Field>;
}
const Chips = ({ list }: { list: string[] }): ReactNode => list.length ? <span className="flex flex-wrap gap-1">{list.map((c) => <Badge key={c} variant="secondary">{c}</Badge>)}</span> : <span className="text-slate-400">None</span>;

export default function CourseCatalog() {
  const courses = useAppSelector((s) => s.erp.courses), scheme = useAppSelector((s) => s.erp.scheme), enrol = useAppSelector((s) => s.sis.enrol);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [f, setF] = useState<Course | null>(null), [isNew, setIsNew] = useState(false), [note, setNote] = useState("");
  const [cat, setCat] = useState("All categories"), [pre, setPre] = useState("All prefixes"), [q, setQ] = useState(""), [page, setPage] = useState(1);
  const formRef = useRef<HTMLElement>(null);
  const map = new Map(courses.map((c) => [c.code, c]));
  const prefixes = [...new Set(courses.map((c) => c.code.split("-")[0]))];
  const shown = courses.filter((c) => (cat === "All categories" || c.type === cat) && (pre === "All prefixes" || c.code.startsWith(pre + "-")) && (c.code + c.title).toLowerCase().includes(q.toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = shown.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  useEffect(() => { if (f) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [f]);
  const up = (p: Partial<Course>) => setF((x) => x && { ...x, ...p });
  const normalizedCode = f?.code.trim().toUpperCase() ?? "";
  const duplicateCode = courses.some((course) => course.code.toUpperCase() === normalizedCode && course.code !== f?.code);
  const missingReference = f && [...f.prereqs, ...f.coreqs].find((code) => !map.has(code));
  const circularReference = f ? f.prereqs.find((code) => closure(code, map).has(f.code) || code === f.code) : undefined;
  const err = !f ? "" : !normalizedCode || !f.title.trim() ? "Course code and title are required."
    : duplicateCode ? "This course code already exists."
    : !(Number.isFinite(f.theory) && Number.isFinite(f.lab) && f.theory >= 0 && f.lab >= 0 && f.theory + f.lab >= 1) ? "Credit hours must be valid numbers and total at least 1."
    : missingReference ? `Referenced course ${missingReference} does not exist in the catalogue.`
    : f.prereqs.includes(f.code) || f.coreqs.includes(f.code) ? "A course cannot reference itself."
    : f.prereqs.some((code) => f.coreqs.includes(code)) ? "A course cannot be both a pre-requisite and a co-requisite."
    : circularReference ? `Circular chain: ${circularReference} already depends on ${f.code}.`
    : f.minCredits !== undefined && !(Number.isFinite(f.minCredits) && f.minCredits >= 1 && f.minCredits <= 200) ? "Minimum earned credit hours must be between 1 and 200." : "";
  const openNew = () => { setIsNew(true); setF({ ...blank }); setNote(""); };
  const openEdit = (course: Course) => { setIsNew(false); setF({ ...course, prereqs: [...course.prereqs], coreqs: [...course.coreqs] }); setNote(""); };
  const save = () => {
    if (!f || err || ro) return;
    const c = { ...f, code: f.code.trim().toUpperCase(), title: f.title.trim() };
    dispatch(upsertCourse(c));
    courses.forEach((o) => { const has = o.coreqs.includes(c.code), want = c.coreqs.includes(o.code); if (o.code !== c.code && has !== want) dispatch(upsertCourse({ ...o, coreqs: want ? [...o.coreqs, c.code] : o.coreqs.filter((x) => x !== c.code) })); });
    setF(null); setQ(""); setPage(1); setNote(`${isNew ? "Created" : "Updated"} course ${c.code}.`);
  };
  const del = (c: Course) => {
    const dependentCourses = courses.filter((o) => o.code !== c.code && (o.prereqs.includes(c.code) || o.coreqs.includes(c.code)));
    const why = [Object.entries(scheme).filter(([, sems]) => Object.values(sems).flat().includes(c.code)).map(([p]) => `${p} study scheme`).join(", "), dependentCourses.length > 0 && `referenced by ${dependentCourses.map((course) => course.code).join(", ")} as a pre-requisite or co-requisite`, Object.values(enrol).some((l) => l.includes(c.code)) && "student enrollments"].filter(Boolean);
    if (why.length) return setNote(`Cannot delete ${c.code}: used in ${why.join("; ")}.`);
    if (confirm(`Delete ${c.code}?`)) { dispatch(deleteCourse(c.code)); setNote(`${c.code} deleted.`); }
  };

  return <div className="space-y-4">
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:flex-wrap sm:items-center">
      <div className="w-full sm:w-48"><Pick v={cat} set={(v) => { setCat(v); setPage(1); }} opts={["All categories", ...CATEGORIES]} /></div>
      <div className="w-full sm:w-40"><Pick v={pre} set={(v) => { setPre(v); setPage(1); }} opts={["All prefixes", ...prefixes]} /></div>
      <Input className="w-full sm:w-56" placeholder="Search code or title" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      <p className="text-xs text-slate-500">{shown.length} courses · {courses.filter((c) => c.prereqs.length).length} with pre-requisites · {courses.filter((c) => c.minCredits).length} with credit thresholds</p>
      <Button className="w-full sm:ml-auto sm:w-auto" disabled={ro} onClick={openNew}><Plus className="mr-1 size-4" />Add course</Button>
    </div>
    {note && <p role="status" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">{note}</p>}
    <AnimatePresence mode="wait" initial={false}>
      {f ? (
        <motion.section ref={formRef} key="course-form" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 bg-blue-50/70 px-5 py-4"><div><h3 className="font-semibold text-slate-900">{isNew ? "Create course" : `Edit course · ${f.code}`}</h3><p className="mt-0.5 text-xs text-slate-500">Course catalogue information</p></div><Button size="icon" variant="ghost" aria-label="Close course form" onClick={() => setF(null)}><X className="size-4" /></Button></div>
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field l="Course code *"><Input disabled={!isNew} placeholder="CS-101" value={f.code} onChange={(e) => up({ code: e.target.value.toUpperCase() })} /></Field>
            <Field l="Category *"><Pick v={f.type} set={(v) => up({ type: v })} opts={CATEGORIES} /></Field>
            <Field l="Course title *"><Input value={f.title} onChange={(e) => up({ title: e.target.value })} /></Field>
            <Field l="Theory credit hours *"><Input type="number" min={0} value={f.theory} onChange={(e) => up({ theory: +e.target.value })} /></Field>
            <Field l="Lab credit hours"><Input type="number" min={0} value={f.lab} onChange={(e) => up({ lab: +e.target.value })} /></Field>
            <Field l="Minimum earned credit hours"><Input type="number" min={1} max={200} placeholder="Optional" value={f.minCredits ?? ""} onChange={(e) => up({ minCredits: e.target.value === "" ? undefined : +e.target.value })} /></Field>
            <MultiPick label="Pre-requisite courses" all={courses} exclude={f.code} value={f.prereqs} onChange={(v) => up({ prereqs: v })} />
            <MultiPick label="Co-requisite courses" all={courses} exclude={f.code} value={f.coreqs} onChange={(v) => up({ coreqs: v })} />
            {err && <p className="sm:col-span-2 lg:col-span-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2 lg:col-span-3"><Button variant="outline" onClick={() => setF(null)}>Cancel</Button><Button disabled={!!err || ro} onClick={save}>{isNew ? "Create course" : "Save changes"}</Button></div>
          </div>
        </motion.section>
      ) : (
        <motion.div key="course-table" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <Table>
            <TableHeader><TableRow className="bg-slate-50 hover:bg-slate-50">{["Code", "Title", "Cr. Hrs", "Category", "Pre-requisites", "Co-requisites", "Min. earned Cr. Hrs", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {rows.length === 0 && <TableRow><TableCell colSpan={8} className="py-10 text-center text-slate-500">No courses match these filters.</TableCell></TableRow>}
              {rows.map((c) => { const all = [...closure(c.code, map)].filter((x) => !c.prereqs.includes(x)); return <TableRow key={c.code}><TableCell className="font-semibold text-slate-800">{c.code}</TableCell><TableCell>{c.title}</TableCell><TableCell>{c.theory}+{c.lab} <span className="text-slate-400">({crHrs(c)})</span></TableCell><TableCell><Badge variant="secondary">{c.type}</Badge></TableCell><TableCell><Chips list={c.prereqs} />{all.length > 0 && <span className="mt-1 block text-xs text-slate-500">Chain also needs {all.join(", ")}</span>}</TableCell><TableCell><Chips list={c.coreqs} /></TableCell><TableCell>{c.minCredits ? <Badge className="bg-amber-100 text-amber-800">{c.minCredits} Cr. Hrs</Badge> : <span className="text-slate-400">-</span>}</TableCell><TableCell className="text-right"><Button size="icon" variant="ghost" disabled={ro} aria-label="Edit course" onClick={() => openEdit(c)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" disabled={ro} aria-label="Delete course" onClick={() => del(c)}><Trash2 className="size-4" /></Button></TableCell></TableRow>; })}
            </TableBody>
          </Table>
          <Pager page={currentPage} pageCount={pageCount} total={shown.length} onPage={setPage} />
        </motion.div>
      )}
    </AnimatePresence>
  </div>;
}
