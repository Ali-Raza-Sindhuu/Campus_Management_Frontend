import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { DOCS, addApplicant, issueVoucher } from "@/apps/campus-erp/store/admissionsSlice";
import { addFinanceVoucher } from "@/apps/finance/store/financeWorkspaceSlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { formatPKR as pkr } from "@/apps/finance/utils/currency";
import { fees } from "./calc";

const fmtCnic = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 13); return [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join("-"); };
const fmtMob = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 11); return d.length > 4 ? d.slice(0, 4) + "-" + d.slice(4) : d; };
const blank = { name: "", cnic: "", mobile: "", shift: "Morning", hssc: "", slab: "No scholarship", docs: [false, false, false, false], type: "Regular" as "Regular" | "Provisional" };

export default function Step3() {
  const st = useAppSelector((s) => s);
  const { programs, role } = st.erp, { slabs } = st.financeWorkspace, list = st.admissions.list;
  const dispatch = useAppDispatch();
  const desk = ["Super Admin", "Admission Counselor"].includes(role);
  const [f, setF] = useState(blank);
  const [code, setCode] = useState(programs[0].code);
  const [vId, setVId] = useState<string | null>(null);
  const set = (p: Partial<typeof blank>) => setF((x) => ({ ...x, ...p }));

  const pr = programs.find((p) => p.code === code)!, min = pr.minPct, pct = parseFloat(f.hssc);
  const eligible = pct >= min && pct <= 100;
  const label = (s: { type: string; name: string; percent: number }) => `${s.type} · ${s.name} (${s.percent}%)`;
  const slabId = slabs.find((s) => label(s) === f.slab)?.id ?? "";
  const fee = fees(st, code, slabId)!;
  const allDocs = f.docs.every(Boolean);
  const type = allDocs ? f.type : "Provisional";
  const valid = f.name.trim().length > 2 && f.cnic.length === 15 && /^03\d\d-\d{7}$/.test(f.mobile) && eligible && (allDocs || f.docs[0]);

  const register = () => {
    dispatch(addApplicant({ id: "A" + Date.now(), name: f.name.trim(), cnic: f.cnic, mobile: f.mobile, programCode: code, shift: f.shift, hsscPct: pct, date: new Date().toISOString().slice(0, 10), docs: f.docs, admission: type, status: "Applied", fee }));
    setF(blank);
  };
  const sample = () => { setCode("BSCS"); setF({ name: "Muhammad Hamza Tariq", cnic: "35202-1847362-5", mobile: "0321-4567890", shift: "Morning", hssc: "82.09", slab: label(slabs.find((s) => s.id === "m3") ?? slabs[0]), docs: [true, true, false, true], type: "Regular" }); };
  const v = list.find((a) => a.id === vId);
  const statusCls = { Applied: "bg-ink/[0.03]0", "Voucher Issued": "bg-amber-600", Admitted: "bg-emerald-600" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Rolling admissions & walk-in desk</h1>
        <Button variant="outline" disabled={!desk} onClick={sample}>Load sample walk-in</Button>
      </div>
      {!desk && <p className="text-sm text-amber-700">Only Super Admin and Admission Counselor can register walk-ins. Viewing as {role}.</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4 lg:col-span-2">
          <h3 className="font-semibold">Walk-in application</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <Field l="Applicant full name"><Input disabled={!desk} value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field l="CNIC / B-Form"><Input disabled={!desk} placeholder="XXXXX-XXXXXXX-X" value={f.cnic} onChange={(e) => set({ cnic: fmtCnic(e.target.value) })} /></Field>
            <Field l="Mobile"><Input disabled={!desk} placeholder="03XX-XXXXXXX" value={f.mobile} onChange={(e) => set({ mobile: fmtMob(e.target.value) })} /></Field>
            <Field l="HSSC / Intermediate %"><Input disabled={!desk} type="number" value={f.hssc} onChange={(e) => set({ hssc: e.target.value })} /></Field>
            <Field l="Program"><Pick off={!desk} v={code} set={(c) => { setCode(c); set({ shift: programs.find((p) => p.code === c)!.shifts[0] }); }} opts={programs.map((p) => p.code)} /></Field>
            <Field l="Shift"><Pick off={!desk} v={pr.shifts.includes(f.shift) ? f.shift : pr.shifts[0]} set={(s) => set({ shift: s })} opts={pr.shifts} /></Field>
            <Field l="Scholarship slab"><Pick off={!desk} v={f.slab} set={(s) => set({ slab: s })} opts={["No scholarship", ...slabs.map(label)]} /></Field>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">Document verification checklist</p>
            <div className="grid gap-1 md:grid-cols-2">{DOCS.map((d, i) => (
              <label key={d} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!desk} checked={f.docs[i]} onChange={(e) => set({ docs: f.docs.map((x, j) => (j === i ? e.target.checked : x)) })} />{d}</label>))}</div>
          </div>
          <div className="flex items-center gap-2">
            {(["Regular", "Provisional"] as const).map((t) => (
              <Button key={t} size="sm" variant={type === t ? "default" : "outline"} disabled={!desk || (t === "Regular" && !allDocs)} onClick={() => set({ type: t })}>{t} admission</Button>))}
            {!allDocs && <span className="text-xs text-amber-700">Documents pending, so this will be a provisional admission.</span>}
          </div>
          <Button disabled={!desk || !valid} onClick={register}>Register applicant</Button>
          {!allDocs && !f.docs[0] && <p className="text-xs text-amber-700">Provisional admission still needs the original CNIC / B-Form seen.</p>}
        </section>

        <aside className="space-y-4">
          <section className={`rounded-lg border p-4 ${!f.hssc ? "border-ink/5 bg-white" : eligible ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
            <h3 className="font-semibold">Eligibility check</h3>
            <p className="text-sm">{pr.title} needs {pr.eligibility}.</p>
            <p className="mt-1 text-sm font-medium">{!f.hssc ? "Enter HSSC percentage to check." : eligible ? `Eligible: ${pct}% meets the ${min}% minimum.` : `Not eligible: ${pct}% is below the ${min}% minimum.`}</p>
          </section>
          <section className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4 text-sm">
            <h3 className="mb-2 font-semibold">Fee package</h3>
            <dl className="grid grid-cols-2 gap-y-1">
              <dt>Admission fee</dt><dd className="text-right">{pkr(fee.admissionFee)}</dd>
              <dt>Security deposit</dt><dd className="text-right">{pkr(fee.securityDeposit)}</dd>
              <dt>Tuition ({fee.cr} Cr. Hrs)</dt><dd className="text-right">{pkr(fee.gross)}</dd>
              <dt>Scholarship</dt><dd className="text-right text-emerald-700">− {pkr(fee.waiver)}</dd>
              <dt>Installment 1 ({fee.firstPct}%)</dt><dd className="text-right">{pkr(fee.first)}</dd>
              <dt className="font-semibold">Payable now</dt><dd className="text-right font-semibold">{pkr(fee.total)}</dd>
            </dl>
          </section>
        </aside>
      </div>

      <section className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <h3 className="border-b border-ink/5 px-4 py-3 font-semibold">Today's applicants ({list.length})</h3>
        <Table>
          <TableHeader><TableRow>{["Applicant", "Program", "Admission", "Status", "Roll number", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>
            {list.length === 0 && <TableRow><TableCell colSpan={6} className="text-ink/60">No walk-ins yet. Register an applicant above to start.</TableCell></TableRow>}
            {list.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">{a.name}<span className="block text-xs text-ink/60">{a.cnic}</span></TableCell>
                <TableCell>{a.programCode} · {a.shift}</TableCell>
                <TableCell><Badge variant={a.admission === "Provisional" ? "outline" : "secondary"}>{a.admission}</Badge>
                  {a.admission === "Provisional" && <span className="block text-xs text-amber-700">{a.docs.filter((d) => !d).length} document(s) pending</span>}</TableCell>
                <TableCell><Badge className={statusCls[a.status]}>{a.status}</Badge></TableCell>
                <TableCell className="font-mono">{a.rollNo ?? "Issued after payment"}</TableCell>
                <TableCell className="text-right">
                  {a.status === "Applied" && <Button size="sm" disabled={!desk} onClick={() => { const voucherNo = "NB-ADM-" + String(Date.now()).slice(-8); dispatch(issueVoucher({ id: a.id, voucherNo })); dispatch(addFinanceVoucher({ id: "vch-" + Date.now(), voucherNumber: voucherNo, studentId: a.id, studentName: a.name, program: programs.find((p) => p.code === a.programCode)?.title ?? a.programCode, session: "Fall 2026", semester: "Admission", issueDate: new Date().toISOString().slice(0, 10), dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), amount: a.fee.total, paidAmount: 0, status: "Issued", category: "Admission Fee" })); setVId(a.id); }}>Create Finance voucher</Button>}
                  {a.status !== "Applied" && <Button size="sm" variant="outline" onClick={() => setVId(a.id)}>{a.status === "Admitted" ? "View voucher" : "Open voucher"}</Button>}
                </TableCell>
              </TableRow>))}
          </TableBody>
        </Table>
      </section>

      <Dialog open={!!v} onOpenChange={(o) => !o && setVId(null)}>
        <DialogContent>
          {v && (<>
            <DialogHeader><DialogTitle>Bank of Punjab fee voucher · {v.voucherNo}</DialogTitle></DialogHeader>
            <div className="space-y-2 text-sm">
              <p><b>{v.name}</b> · {v.cnic}<br />{programs.find((p) => p.code === v.programCode)?.title} · {v.shift} · {v.admission} admission</p>
              <dl className="grid grid-cols-2 gap-y-1">
                <dt>Admission fee</dt><dd className="text-right">{pkr(v.fee.admissionFee)}</dd>
                <dt>Security deposit (refundable)</dt><dd className="text-right">{pkr(v.fee.securityDeposit)}</dd>
                <dt>Installment 1 of net tuition</dt><dd className="text-right">{pkr(v.fee.first)}</dd>
                <dt>Scholarship applied</dt><dd className="text-right">{v.fee.slabName}</dd>
                <dt className="font-semibold">Total payable</dt><dd className="text-right font-semibold">{pkr(v.fee.total)}</dd>
              </dl>
              {v.status === "Admitted" ? (
                <div className="rounded-md bg-emerald-50 p-3 text-center"><p className="text-xs text-emerald-800">Payment received. Roll number issued</p><p className="font-mono text-2xl font-semibold text-emerald-700">{v.rollNo}</p></div>
              ) : (
                <Link to="/admin/finance/payments" className="inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">Verify payment in Finance</Link>)}
              {v.status !== "Admitted" && <p className="text-xs text-slate-500">The roll number is issued after Finance verifies the admission payment.</p>}
              <Button variant="outline" className="w-full" onClick={() => window.print()}>Print voucher</Button>
            </div>
          </>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
