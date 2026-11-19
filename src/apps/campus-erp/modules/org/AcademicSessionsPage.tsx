import { useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { AcademicSeason, AcademicSession, AcademicSessionStatus, academicSessionId, deleteAcademicSession, setActiveAcademicSession, upsertAcademicSession } from "@/apps/campus-erp/store/academicSessionsSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";

const SEASONS: AcademicSeason[] = ["Fall", "Spring", "Summer"];
const STATUSES: AcademicSessionStatus[] = ["Planned", "Active", "Completed"];
const fieldClass = "h-10 w-full rounded-xl border border-ink/10 bg-white px-3 text-sm outline-none focus:border-brand";
const statusClass: Record<AcademicSessionStatus, string> = {
  Planned: "border-amber-200 bg-amber-50 text-amber-700",
  Active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Completed: "border-slate-200 bg-slate-100 text-slate-600",
};

const blankSession = (): AcademicSession => ({
  id: academicSessionId("Fall", 2027), season: "Fall", year: 2027, academicYear: "2027-2028",
  startDate: "", endDate: "", registrationStart: "", registrationEnd: "", status: "Planned",
});

export default function AcademicSessionsPage() {
  const sessions = useAppSelector((state) => state.academicSessions.list);
  const activeSessionId = useAppSelector((state) => state.academicSessions.activeSessionId);
  const batches = useAppSelector((state) => state.batches.list);
  const dispatch = useAppDispatch();
  const readOnly = useReadOnly();
  const [form, setForm] = useState<AcademicSession | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [message, setMessage] = useState("");

  const orderedSessions = useMemo(() => [...sessions].sort((a, b) => b.year - a.year || SEASONS.indexOf(a.season) - SEASONS.indexOf(b.season)), [sessions]);
  const active = sessions.find((session) => session.id === activeSessionId);
  const edit = (patch: Partial<AcademicSession>) => setForm((current) => {
    if (!current) return current;
    const next = { ...current, ...patch };
    if (isNew && ("season" in patch || "year" in patch)) {
      next.id = academicSessionId(next.season, next.year);
      next.academicYear = `${next.year}-${next.year + 1}`;
    }
    return next;
  });

  const validation = !form ? "" :
    !(form.year >= 2020 && form.year <= 2035) ? "Enter a year between 2020 and 2035." :
    isNew && sessions.some((session) => session.id === form.id) ? "This academic session already exists." :
    form.startDate && form.endDate && form.endDate < form.startDate ? "Session end date must be after its start date." :
    form.registrationStart && form.registrationEnd && form.registrationEnd < form.registrationStart ? "Registration end date must be after its start date." :
    form.status === "Active" && sessions.some((session) => session.status === "Active" && session.id !== form.id) ? "Only one academic session can be active." : "";

  const save = () => {
    if (!form || validation) return;
    dispatch(upsertAcademicSession(form));
    setForm(null);
    setMessage(`${form.season} ${form.year} saved.`);
  };

  const remove = (session: AcademicSession) => {
    const linkedBatches = batches.filter((batch) => batch.season === session.season && batch.year === session.year).length;
    if (session.id === activeSessionId) {
      setMessage("The active academic session cannot be deleted. Activate another session first.");
      return;
    }
    if (linkedBatches > 0) {
      setMessage(`Cannot delete ${session.season} ${session.year}: ${linkedBatches} batch(es) are linked to it.`);
      return;
    }
    if (confirm(`Delete ${session.season} ${session.year}?`)) {
      dispatch(deleteAcademicSession(session.id));
      setMessage(`${session.season} ${session.year} deleted.`);
    }
  };

  return (
    <div className="space-y-5">
      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-ink/5 md:col-span-2">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand"><CalendarDays className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-ink/50">Active academic session</p>
              <p className="mt-1 text-xl font-semibold">{active ? `${active.season} ${active.year}` : "Not configured"}</p>
              <p className="mt-1 text-sm text-ink/60">Academic year {active?.academicYear ?? "-"}. Batch creation and the existing academic calendar use this selection.</p>
            </div>
            {active && <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700"><CheckCircle2 className="mr-1 size-3" />Active</Badge>}
          </div>
        </div>
        <div className="rounded-3xl bg-ink p-4 text-white shadow-sm">
          <p className="text-xs text-white/60">Configured sessions</p>
          <p className="mt-1 text-3xl font-semibold">{sessions.length}</p>
          <p className="mt-1 text-xs text-white/60">{sessions.filter((session) => session.status === "Planned").length} planned · {sessions.filter((session) => session.status === "Completed").length} completed</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Academic sessions</h2><p className="text-sm text-ink/60">Configure intake periods, registration windows and teaching dates.</p></div>
        <Button disabled={readOnly} onClick={() => { setIsNew(true); setForm(blankSession()); setMessage(""); }}><Plus className="mr-1 size-4" />Add session</Button>
      </div>
      {message && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{message}</p>}

      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <Table>
          <TableHeader><TableRow>{["Session", "Academic year", "Registration window", "Teaching period", "Status", "Actions"].map((heading) => <TableHead key={heading}>{heading}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {orderedSessions.map((session) => {
              const linked = batches.filter((batch) => batch.season === session.season && batch.year === session.year).length;
              return <TableRow key={session.id}>
                <TableCell className="font-semibold">{session.season} {session.year}</TableCell>
                <TableCell>{session.academicYear}</TableCell>
                <TableCell className="text-xs">{session.registrationStart || "Not set"} – {session.registrationEnd || "Not set"}</TableCell>
                <TableCell className="text-xs">{session.startDate || "Not set"} – {session.endDate || "Not set"}</TableCell>
                <TableCell><Badge className={statusClass[session.status]}>{session.status}</Badge></TableCell>
                <TableCell><div className="flex items-center justify-end gap-1">
                  {session.status !== "Completed" && session.id !== activeSessionId && <Button size="sm" variant="outline" disabled={readOnly} onClick={() => { dispatch(setActiveAcademicSession(session.id)); setMessage(`${session.season} ${session.year} is now active.`); }}>Set active</Button>}
                  <Button size="icon" variant="ghost" aria-label="Edit session" disabled={readOnly} onClick={() => { setIsNew(false); setForm(session); setMessage(""); }}><Pencil className="size-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Delete session" disabled={readOnly || session.id === activeSessionId || linked > 0} onClick={() => remove(session)}><Trash2 className="size-4" /></Button>
                </div></TableCell>
              </TableRow>;
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{isNew ? "Create academic session" : "Edit academic session"}</DialogTitle></DialogHeader>
          {form && <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm"><span className="font-medium">Intake season</span><select className={fieldClass} disabled={!isNew} value={form.season} onChange={(event) => edit({ season: event.target.value as AcademicSeason })}>{SEASONS.map((season) => <option key={season}>{season}</option>)}</select></label>
            <label className="space-y-1.5 text-sm"><span className="font-medium">Start year</span><Input disabled={!isNew} type="number" min={2020} max={2035} value={form.year} onChange={(event) => edit({ year: Number(event.target.value) })} /></label>
            <label className="space-y-1.5 text-sm"><span className="font-medium">Academic year</span><Input value={form.academicYear} disabled /></label>
            <label className="space-y-1.5 text-sm"><span className="font-medium">Status</span><select className={fieldClass} disabled={form.id === activeSessionId} value={form.status} onChange={(event) => edit({ status: event.target.value as AcademicSessionStatus })}>{STATUSES.map((status) => <option key={status} disabled={status === "Active" && form.id !== activeSessionId}>{status}</option>)}</select></label>
            <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold">Registration period</p><div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm"><span className="text-ink/60">Registration opens</span><Input type="date" value={form.registrationStart} onChange={(event) => edit({ registrationStart: event.target.value })} /></label>
              <label className="space-y-1.5 text-sm"><span className="text-ink/60">Registration closes</span><Input type="date" value={form.registrationEnd} onChange={(event) => edit({ registrationEnd: event.target.value })} /></label>
            </div></div>
            <div className="sm:col-span-2"><p className="mb-2 text-sm font-semibold">Teaching period</p><div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1.5 text-sm"><span className="text-ink/60">Classes commence</span><Input type="date" value={form.startDate} onChange={(event) => edit({ startDate: event.target.value })} /></label>
              <label className="space-y-1.5 text-sm"><span className="text-ink/60">Session ends</span><Input type="date" value={form.endDate} onChange={(event) => edit({ endDate: event.target.value })} /></label>
            </div></div>
            {validation && <p className="sm:col-span-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{validation}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="outline" onClick={() => setForm(null)}>Cancel</Button><Button disabled={!!validation || readOnly} onClick={save}>Save session</Button></div>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
