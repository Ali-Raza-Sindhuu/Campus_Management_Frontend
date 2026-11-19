import { useState } from "react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { crHrs } from "@/apps/campus-erp/store/erpSlice";
import { issueClearance } from "@/apps/campus-erp/store/librarySlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { formatPKR as pkr } from "@/apps/finance/utils/currency";
import { result } from "../step5/calc";

export default function Clearance() {
  const st = useAppSelector((s) => s);
  const { courses, policy, programs, role } = st.erp, { section, enrol, sessions } = st.sis, { assignments, marks } = st.lms, { loans, clearance } = st.library, dues = st.dues.list, financeVouchers = st.financeWorkspace.vouchers;
  const dispatch = useAppDispatch();
  const [full, setFull] = useState(false), [cert, setCert] = useState<string | null>(null);
  const students = st.admissions.list.filter((a) => a.status === "Admitted");

  const rows = students.map((a) => {
    const codes = enrol[a.id] ?? [], why: string[] = [];
    let cr = 0, pts = 0, earned = 0;
    codes.forEach((c) => {
      const r = result(marks[`${a.id}|${c}`], assignments.filter((x) => x.offering === `${c}|${section[a.id]}`));
      if (!r.complete) { why.push(`${c} not graded`); return; }
      const ch = crHrs(courses.find((x) => x.code === c)!); cr += ch; pts += r.gp * ch;
      if (r.gp === 0) why.push(`${c} failed`); else earned += ch;
      const held = sessions.filter((x) => x.course === c && a.id in x.marks);
      if (held.length && (held.filter((x) => x.marks[a.id] === "P").length / held.length) * 100 < policy.minAttendance) why.push(`${c} attendance below ${policy.minAttendance}%`);
    });
    if (!codes.length) why.push("No enrolled courses");
    if (cr && pts / cr < policy.probationCGPA) why.push(`CGPA ${(pts / cr).toFixed(2)} below ${policy.probationCGPA.toFixed(2)}`);
    const need = programs.find((p) => p.code === a.programCode)?.credits ?? 0;
    if (full && earned < need) why.push(`${earned} of ${need} credit hours earned`);
    const owed = dues.filter((d) => d.roll === a.rollNo && !d.paid);
    const finDue = financeVouchers.filter((voucher) => (voucher.studentId === a.id || voucher.studentId === a.rollNo) && voucher.amount > voucher.paidAmount).reduce((sum, voucher) => sum + voucher.amount - voucher.paidAmount, 0);
    const libDue = owed.filter((d) => d.source === "Library").reduce((n, d) => n + d.amount, 0);
    const onLoan = loans.filter((l) => l.roll === a.rollNo && !l.returned).length;
    const lib: string[] = [];
    if (onLoan) lib.push(`${onLoan} book(s) not returned`);
    if (libDue) lib.push(`${pkr(libDue)} library fine unpaid`);
    return { a, acad: why, fin: finDue ? [`${pkr(finDue)} unpaid`] : [], lib };
  });
  const cell = (w: string[]) => (<><Badge className={w.length ? "bg-ink" : "bg-emerald-600"}>{w.length ? "Blocked" : "Clear"}</Badge>{w.length > 0 && <span className="mt-1 block text-xs text-ink/60">{w.join("; ")}</span>}</>);
  const cs = students.find((s) => s.rollNo === cert);

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} />Require the program's full credit hours (off while only Semester 1 exists)</label>
      <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
        <TableHeader><TableRow>{["Roll no.", "Student", "Academics", "Finance", "Library", "Clearance"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {rows.length === 0 && <TableRow><TableCell colSpan={6} className="text-ink/60">No enrolled students yet. Clearance starts once students are admitted in Step 3.</TableCell></TableRow>}
          {rows.map(({ a, acad, fin, lib }) => { const ok = !acad.length && !fin.length && !lib.length; return (<TableRow key={a.id}>
            <TableCell className="font-mono">{a.rollNo}</TableCell><TableCell className="font-medium">{a.name}</TableCell>
            <TableCell>{cell(acad)}</TableCell><TableCell>{cell(fin)}</TableCell><TableCell>{cell(lib)}</TableCell>
            <TableCell>{clearance[a.rollNo!] ? <Button size="sm" variant="outline" onClick={() => setCert(a.rollNo!)}>View {clearance[a.rollNo!]}</Button>
              : <Button size="sm" disabled={!ok || role !== "Super Admin"} onClick={() => { dispatch(issueClearance({ roll: a.rollNo!, no: "CLR-" + a.rollNo })); setCert(a.rollNo!); }}>{ok ? "Issue clearance" : "Not cleared"}</Button>}</TableCell>
          </TableRow>); })}
        </TableBody>
      </Table></div>
      <p className="text-xs text-ink/60">Academics checks that every enrolled course is graded and passed, CGPA meets the Step 1 threshold, and attendance meets the minimum. Finance clearance reads outstanding balances from the central Finance student account ledger. Only Super Admin can issue clearance.</p>
      <Dialog open={!!cs} onOpenChange={(o) => !o && setCert(null)}>
        <DialogContent>
          {cs && (<>
            <DialogHeader><DialogTitle>Clearance certificate · {clearance[cs.rollNo!]}</DialogTitle></DialogHeader>
            <div className="space-y-2 text-sm">
              <p><b>{cs.name}</b> · {cs.cnic}<br />Roll no. {cs.rollNo} · {programs.find((p) => p.code === cs.programCode)?.title}</p>
              <p>Academics, Finance and Library dues are all clear as of the date of issue.</p>
              <Button variant="outline" className="w-full" onClick={() => window.print()}>Print certificate</Button>
            </div>
          </>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
