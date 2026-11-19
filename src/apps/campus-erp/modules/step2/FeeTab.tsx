import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { crHrs } from "@/apps/campus-erp/store/erpSlice";
import { FeePlan, defaultPlan, setPlan } from "@/apps/campus-erp/store/financeSlice";
import { useAppDispatch, useAppSelector, useFinanceReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";

export const pkr = (n: number) => "PKR " + Math.round(n).toLocaleString("en-PK");

export default function FeeTab() {
  const { programs, scheme, courses } = useAppSelector((s) => s.erp);
  const { plans, slabs } = useAppSelector((s) => s.finance);
  const dispatch = useAppDispatch(); const ro = useFinanceReadOnly();
  const planOf = (c: string) => plans[c] ?? defaultPlan;
  const [e, setE] = useState<{ code: string; p: FeePlan } | null>(null);
  const [prog, setProg] = useState(programs[0].code);
  const [slabLabel, setSlabLabel] = useState("No scholarship");
  const patch = (x: Partial<FeePlan>) => setE((v) => v && { ...v, p: { ...v.p, ...x } });
  const setCount = (n: number) => { const b = Math.floor(100 / n); patch({ inst: { ...e!.p.inst, count: n, splits: Array.from({ length: n }, (_, i) => (i === 0 ? 100 - b * (n - 1) : b)) } }); };
  const sum = e ? e.p.inst.splits.reduce((a, b) => a + b, 0) : 0;
  const valid = !!e && sum === 100 && e.p.tuitionPerCrHr > 0;

  // fee estimator for a first-semester student
  const pr = programs.find((p) => p.code === prog)!, pl = planOf(prog);
  const cr = (scheme[prog]?.[1] ?? []).reduce((n, c) => n + crHrs(courses.find((x) => x.code === c)!), 0) || Math.round(pr.credits / pr.semesters);
  const label = (s: { type: string; name: string; percent: number }) => `${s.type} · ${s.name} (${s.percent}%)`;
  const slab = slabs.find((s) => label(s) === slabLabel);
  const gross = pl.tuitionPerCrHr * cr, net = gross * (1 - (slab?.percent ?? 0) / 100);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <Table>
          <TableHeader><TableRow>{["Program", "Tuition / Cr. Hr", "Total tuition", "Admission fee", "Security deposit", "Installments", "Late fee / day", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{programs.map((p) => { const x = planOf(p.code); return (
            <TableRow key={p.code}>
              <TableCell className="font-medium">{p.code}<span className="block text-xs text-ink/60">{p.title}</span></TableCell>
              <TableCell>{pkr(x.tuitionPerCrHr)}</TableCell><TableCell>{pkr(x.tuitionPerCrHr * p.credits)}<span className="block text-xs text-ink/60">{p.credits} Cr. Hrs</span></TableCell>
              <TableCell>{pkr(x.admissionFee)}</TableCell><TableCell>{pkr(x.securityDeposit)}</TableCell>
              <TableCell>{x.inst.splits.join(" / ")}%</TableCell><TableCell>{pkr(x.inst.lateFeePerDay)}</TableCell>
              <TableCell><Button size="icon" variant="ghost" disabled={ro} onClick={() => setE({ code: p.code, p: x })}><Pencil className="h-4 w-4" /></Button></TableCell>
            </TableRow>); })}</TableBody>
        </Table>
      </div>

      <section className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4">
        <h3 className="mb-3 font-semibold">First-semester fee estimator</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <Field l="Program"><Pick v={prog} set={setProg} opts={programs.map((p) => p.code)} /></Field>
          <Field l="Scholarship slab"><Pick v={slabLabel} set={setSlabLabel} opts={["No scholarship", ...slabs.map(label)]} /></Field>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm md:w-2/3">
          <dt>Semester 1 load</dt><dd className="text-right">{cr} Cr. Hrs</dd>
          <dt>Tuition before scholarship</dt><dd className="text-right">{pkr(gross)}</dd>
          <dt>Scholarship ({slab?.percent ?? 0}%)</dt><dd className="text-right text-emerald-700">− {pkr(gross - net)}</dd>
          <dt>Net tuition</dt><dd className="text-right font-medium">{pkr(net)}</dd>
          {pl.inst.splits.map((s: number, i: number) => (<><dt key={"l" + i}>Installment {i + 1} ({s}%)</dt><dd key={"v" + i} className="text-right">{pkr((net * s) / 100)}</dd></>))}
          <dt className="mt-2 font-semibold">Payable at admission</dt>
          <dd className="mt-2 text-right font-semibold">{pkr(pl.admissionFee + pl.securityDeposit + (net * pl.inst.splits[0]) / 100)}</dd>
        </dl>
        <p className="mt-2 text-xs text-ink/60">Admission fee + security deposit + first installment. Late fee of {pkr(pl.inst.lateFeePerDay)} per day applies after each due date.</p>
      </section>

      <Dialog open={!!e} onOpenChange={(o) => !o && setE(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Fee structure · {e?.code}</DialogTitle></DialogHeader>
          {e && (
            <div className="grid grid-cols-2 gap-3">
              <Field l="Tuition per credit hour (PKR)"><Input type="number" value={e.p.tuitionPerCrHr} onChange={(v) => patch({ tuitionPerCrHr: +v.target.value })} /></Field>
              <Field l="Admission fee (PKR)"><Input type="number" value={e.p.admissionFee} onChange={(v) => patch({ admissionFee: +v.target.value })} /></Field>
              <Field l="Security deposit, refundable (PKR)"><Input type="number" value={e.p.securityDeposit} onChange={(v) => patch({ securityDeposit: +v.target.value })} /></Field>
              <Field l="Late fee per day (PKR)"><Input type="number" value={e.p.inst.lateFeePerDay} onChange={(v) => patch({ inst: { ...e.p.inst, lateFeePerDay: +v.target.value } })} /></Field>
              <Field l="Number of installments"><Pick v={String(e.p.inst.count)} set={(v) => setCount(+v)} opts={["1", "2", "3", "4"]} /></Field>
              <div className="col-span-2 grid grid-cols-4 gap-2">
                {e.p.inst.splits.map((s, i) => (
                  <Field key={i} l={`Installment ${i + 1} %`}>
                    <Input type="number" value={s} onChange={(v) => patch({ inst: { ...e.p.inst, splits: e.p.inst.splits.map((x, j) => (j === i ? +v.target.value : x)) } })} />
                  </Field>))}
              </div>
              {sum !== 100 && <p className="col-span-2 text-sm text-amber-700">Installment percentages total {sum}%. They must add up to 100%.</p>}
              <Button className="col-span-2" disabled={!valid} onClick={() => { dispatch(setPlan({ code: e.code, plan: e.p })); setE(null); }}>Save fee structure</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
