import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, X, Layers3 } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/apps/campus-erp/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Batch, Season, batchId, defaultPrefix, deleteBatch, upsertBatch } from "@/apps/campus-erp/store/batchSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { Pager, PAGE_SIZE } from "../org/OrgShared";

const roll = (b: { prefix: string; program: string }, n: number) => `${b.prefix}-${b.program}-${String(n).padStart(3, "0")}`;
export default function BatchTab() {
  const list = useAppSelector((s) => s.batches.list), { session } = useAppSelector((s) => s.erp), masterPrograms = useAppSelector((s) => s.programMaster.list), applicants = useAppSelector((s) => s.admissions.list), academicSessions = useAppSelector((s) => s.academicSessions.list), activeSessionId = useAppSelector((s) => s.academicSessions.activeSessionId);
  const programs = masterPrograms.map((program) => ({ code: program.code, title: program.name, seats: program.maximumIntake }));
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [f, setF] = useState<Batch | null>(null), [isNew, setIsNew] = useState(false), [auto, setAuto] = useState(true), [note, setNote] = useState(""), [page, setPage] = useState(1), [q, setQ] = useState("");
  const formRef = useRef<HTMLElement>(null);
  const live = (b: Batch) => (`${b.season} ${b.year}` === session ? applicants.filter((a) => a.status === "Admitted" && a.programCode === b.program).length : 0);
  const filled = (b: Batch) => b.enrolled + live(b);
  const cap = programs.find((p) => p.code === f?.program)?.seats ?? 0;
  const selectableSessions = academicSessions;
  const selectedSession = academicSessions.find((item) => item.id === activeSessionId) ?? selectableSessions[0];
  const term = q.trim().toLowerCase();
  const filtered = list.filter((b) => [b.id, b.program, programs.find((p) => p.code === b.program)?.title ?? "", b.status].join(" ").toLowerCase().includes(term));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)), currentPage = Math.min(page, pageCount), rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  useEffect(() => { if (f) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [f]);
  const err = !f ? "" : !/^[A-Z0-9]{2,4}$/.test(f.prefix) ? "Roll prefix must be 2 to 4 letters or digits."
    : !(f.year >= 2020 && f.year <= 2035) ? "Enter a year between 2020 and 2035." : isNew && list.some((b) => b.id === f.id) ? "This batch already exists."
    : !(f.seats >= 1 && f.seats <= cap) ? `Capacity must be between 1 and the program's maximum intake (${cap}).` : "";
  const edit = (p: Partial<Batch>) => setF((x) => { if (!x) return x; const n = { ...x, ...p }; if (isNew) { n.id = batchId(n.season, n.year, n.program); if (auto && !("prefix" in p)) n.prefix = defaultPrefix(n.season, n.year); } return n; });
  const openNew = () => { const p = programs[0]; if (!p) { setNote("Create a program before creating an intake batch."); return; } const target = selectedSession ?? { season: "Fall" as Season, year: 2026 }; setIsNew(true); setAuto(true); setF({ id: batchId(target.season, target.year, p.code), program: p.code, season: target.season, year: target.year, prefix: defaultPrefix(target.season, target.year), seats: Math.min(p.seats, 40), enrolled: 0, status: "Active" }); setNote(""); };
  const del = (b: Batch) => live(b) ? setNote(`Cannot delete ${b.id}: ${live(b)} admitted student(s) belong to it.`) : confirm(`Delete ${b.id}?`) && (dispatch(deleteBatch(b.id)), setNote("Batch deleted."));
  const save = () => { if (!f || err || ro) return; dispatch(upsertBatch(f)); setF(null); setQ(""); setPage(1); setNote(`${isNew ? "Created" : "Updated"} batch ${f.id}.`); };
  const capacityOptions = [...new Set([20, 25, 30, 40, 50, 60, 80, 100, cap, f?.seats ?? 0].filter((n) => n > 0 && n <= cap))].sort((a, b) => a - b).map(String);

  return <div className="space-y-4">
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{list.length} intake batches</p><p className="text-xs text-slate-500">Current academic session: {session}</p></div><div className="w-full sm:w-64"><Input placeholder="Search batch or program" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div><Button disabled={ro} onClick={openNew}><Plus className="mr-1 size-4" />Create batch</Button></div>
    {note && <p role="status" className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">{note}</p>}
    <AnimatePresence initial={false}>{f && <motion.section ref={formRef} key="batch-form" initial={{ opacity: 0, height: 0, y: -8 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -8 }} transition={{ duration: .22 }} className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 bg-blue-50/70 px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white"><Layers3 className="size-4" /></span><div><h3 className="font-semibold text-slate-900">{isNew ? "Create intake batch" : `Edit batch · ${f.id}`}</h3><p className="text-xs text-slate-500">Configure intake capacity and roll-number sequence</p></div></div><Button size="icon" variant="ghost" aria-label="Close batch form" onClick={() => setF(null)}><X className="size-4" /></Button></div>
      <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
        <Field l="Program *"><Pick off={!isNew} v={programs.find((p) => p.code === f.program) ? `${f.program} · ${programs.find((p) => p.code === f.program)?.title}` : f.program} set={(v) => { const code = v.split(" · ")[0]; edit({ program: code, seats: Math.min(programs.find((p) => p.code === code)?.seats ?? 1, 40) }); }} opts={programs.map((p) => `${p.code} · ${p.title}`)} /></Field>
        <Field l="Academic session *"><Pick off={!isNew} v={`${f.season}-${f.year}`} set={(v) => { const target = selectableSessions.find((item) => item.id === v); if (target) edit({ season: target.season, year: target.year, prefix: defaultPrefix(target.season, target.year) }); }} opts={selectableSessions.filter((item) => !isNew || item.status !== "Completed").map((item) => item.id)} /></Field>
        <Field l="Roll number prefix *"><Input value={f.prefix} onChange={(e) => { setAuto(false); edit({ prefix: e.target.value.toUpperCase() }); }} placeholder="e.g. F27" /></Field>
        <Field l={`Batch capacity * · Maximum ${cap}`}><Select value={String(f.seats)} onValueChange={(v) => edit({ seats: Number(v) })}><SelectTrigger><SelectValue placeholder="Choose batch capacity" /></SelectTrigger><SelectContent>{capacityOptions.map((value) => <SelectItem key={value} value={value}>{value} seats</SelectItem>)}</SelectContent></Select></Field>
        <Field l="Batch status *"><Pick v={f.status} set={(v) => edit({ status: v as Batch["status"] })} opts={["Active", "Closed"]} /></Field>
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">Capacity utilization</p><p className="mt-1 text-xl font-bold text-slate-900">{f.enrolled} / {f.seats}</p><p className="text-xs text-slate-500">{Math.round((f.enrolled / Math.max(1, f.seats)) * 100)}% occupied · {Math.max(0, f.seats - f.enrolled)} seats available</p></div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-2 lg:col-span-3"><p className="text-xs text-slate-500">Roll-number preview</p><p className="mt-1 font-mono text-lg font-semibold text-slate-900">{roll(f, 1)}</p><p className="font-mono text-xs text-slate-500">{roll(f, 2)}, {roll(f, 3)} ... {roll(f, f.seats)}</p></div>
        {err && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2 lg:col-span-3">{err}</p>}
        <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3"><Button variant="outline" onClick={() => setF(null)}>Cancel</Button><Button disabled={!!err || ro} onClick={save}>{isNew ? "Create batch" : "Save changes"}</Button></div>
      </div>
    </motion.section>}</AnimatePresence>
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><Table><TableHeader><TableRow className="bg-slate-50 hover:bg-slate-50">{["Batch", "Program", "Roll number format", "Seats filled", "Status", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>
      {rows.length === 0 && <TableRow><TableCell colSpan={6} className="py-10 text-center text-slate-500">{list.length ? "No batches match your search." : "No batches created yet."}</TableCell></TableRow>}
      {rows.map((b) => { const n = filled(b), pct = Math.min(100, (n / b.seats) * 100); return <TableRow key={b.id}><TableCell className="font-semibold text-slate-800">{b.id}</TableCell><TableCell>{programs.find((p) => p.code === b.program)?.title ?? b.program}</TableCell><TableCell className="font-mono text-xs">{roll(b, 1)} <span className="block text-slate-400">Next: {roll(b, n + 1)}</span></TableCell><TableCell className="w-48"><div className="mb-1 text-xs text-slate-600">{n} / {b.seats}</div><div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${pct >= 100 ? "bg-slate-700" : pct >= 80 ? "bg-amber-500" : "bg-blue-600"}`} style={{ width: `${pct}%` }} /></div></TableCell><TableCell><Badge className={b.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}>{b.status}</Badge></TableCell><TableCell className="text-right"><Button size="icon" variant="ghost" disabled={ro} aria-label="Edit batch" onClick={() => { setIsNew(false); setAuto(false); setF({ ...b }); setNote(""); }}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" disabled={ro} aria-label="Delete batch" onClick={() => del(b)}><Trash2 className="size-4" /></Button></TableCell></TableRow>; })}
    </TableBody></Table><Pager page={currentPage} pageCount={pageCount} total={filtered.length} onPage={setPage} /></div>
  </div>;
}
