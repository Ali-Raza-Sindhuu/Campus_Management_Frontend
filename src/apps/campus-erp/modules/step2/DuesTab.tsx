import { Button } from "@/apps/campus-erp/components/ui/button";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { payDue } from "@/apps/campus-erp/store/duesSlice";
import { useAppDispatch, useAppSelector, useFinanceReadOnly } from "@/apps/campus-erp/store";
import { pkr } from "./FeeTab";

export default function DuesTab() {
  const { list } = useAppSelector((s) => s.dues), students = useAppSelector((s) => s.admissions.list);
  const dispatch = useAppDispatch(), ro = useFinanceReadOnly();
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink/60">Charges posted by other modules, such as library fines. {list.filter((d) => !d.paid).length} unpaid.</p>
      <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
        <TableHeader><TableRow>{["Date", "Roll no.", "Student", "Source", "Details", "Amount", "Status"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {list.length === 0 && <TableRow><TableCell colSpan={7} className="text-ink/60">No dues posted yet. Late library returns create entries here.</TableCell></TableRow>}
          {list.map((d) => (<TableRow key={d.id}>
            <TableCell>{d.date}</TableCell><TableCell className="font-mono">{d.roll}</TableCell><TableCell>{students.find((s) => s.rollNo === d.roll)?.name}</TableCell>
            <TableCell>{d.source}</TableCell><TableCell>{d.desc}</TableCell><TableCell>{pkr(d.amount)}</TableCell>
            <TableCell>{d.paid ? <Badge className="bg-emerald-600">Paid</Badge> : <Button size="sm" disabled={ro} onClick={() => dispatch(payDue(d.id))}>Mark as paid</Button>}</TableCell>
          </TableRow>))}
        </TableBody>
      </Table></div>
    </div>
  );
}
