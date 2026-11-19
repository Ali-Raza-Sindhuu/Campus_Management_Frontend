import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Slab, SlabType, deleteSlab, upsertSlab } from "@/apps/campus-erp/store/financeSlice";
import { useAppDispatch, useAppSelector, useFinanceReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";

const TYPES: SlabType[] = ["Merit", "Kinship", "Sports"];

export default function SlabTab() {
  const slabs = useAppSelector((s) => s.finance.slabs);
  const dispatch = useAppDispatch(); const ro = useFinanceReadOnly();
  const [f, setF] = useState<Slab | null>(null);
  const up = (k: keyof Slab, v: any) => setF((p) => p && { ...p, [k]: v });
  const ok = !!f && f.name.trim() && f.criteria.trim() && f.percent > 0 && f.percent <= 100;

  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <p className="text-sm text-ink/60">{slabs.length} slabs. Percentages apply to tuition only.</p>
        <Button disabled={ro} onClick={() => setF({ id: "s" + Date.now(), type: "Merit", name: "", criteria: "", percent: 10 })}><Plus className="mr-1 h-4 w-4" />Add slab</Button>
      </div>
      {TYPES.map((t) => (
        <section key={t} className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
          <h3 className="border-b border-ink/5 px-4 py-3 font-semibold">{t} scholarships</h3>
          <Table>
            <TableHeader><TableRow>{["Slab", "Eligibility criteria", "Tuition waiver", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {slabs.filter((s) => s.type === t).sort((a, b) => b.percent - a.percent).map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell><TableCell>{s.criteria}</TableCell>
                  <TableCell><Badge className="bg-emerald-600">{s.percent}%</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" disabled={ro} onClick={() => setF(s)}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} onClick={() => dispatch(deleteSlab(s.id))}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>))}
              {!slabs.some((s) => s.type === t) && <TableRow><TableCell colSpan={4} className="text-ink/60">No {t.toLowerCase()} slabs yet. Add one to offer it at the admission desk.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </section>))}
      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Scholarship slab</DialogTitle></DialogHeader>
          {f && (
            <div className="grid gap-3">
              <Field l="Scholarship type"><Pick v={f.type} set={(v) => up("type", v)} opts={TYPES} /></Field>
              <Field l="Slab name"><Input value={f.name} onChange={(e) => up("name", e.target.value)} /></Field>
              <Field l="Eligibility criteria"><Input value={f.criteria} onChange={(e) => up("criteria", e.target.value)} /></Field>
              <Field l="Tuition waiver (%)"><Input type="number" min={1} max={100} value={f.percent} onChange={(e) => up("percent", +e.target.value)} /></Field>
              {f.percent > 100 && <p className="text-sm text-amber-700">A waiver can't exceed 100%.</p>}
              <Button disabled={!ok} onClick={() => { dispatch(upsertSlab(f)); setF(null); }}>Save slab</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
