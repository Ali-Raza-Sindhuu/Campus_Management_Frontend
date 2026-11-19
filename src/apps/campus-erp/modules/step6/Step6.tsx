import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Book, LOAN_DAYS, MAX_BOOKS, addBook, isbnOk, issueBook, makeBarcodes, returnBook, setFinePerDay } from "@/apps/campus-erp/store/librarySlice";
import { addDue } from "@/apps/campus-erp/store/duesSlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { Field } from "../step1/common";
import { formatPKR as pkr } from "@/apps/finance/utils/currency";
import Clearance from "./Clearance";

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const day = 864e5;

export default function Step6() {
  const st = useAppSelector((s) => s);
  const { role } = st.erp, lib = st.library, dues = st.dues.list;
  const dispatch = useAppDispatch();
  const desk = ["Super Admin", "Admission Counselor"].includes(role);
  const students = st.admissions.list.filter((a) => a.status === "Admitted");
  const today = iso(Date.now()), active = lib.loans.filter((l) => !l.returned);
  const [nb, setNb] = useState<{ isbn: string; title: string; author: string; category: string; copies: number } | null>(null);
  const [ir, setIr] = useState(""), [ib, setIb] = useState(""), [idt, setIdt] = useState(today), [rb, setRb] = useState(""), [rd, setRd] = useState(today);

  const stu = students.find((s) => s.rollNo === ir.trim().toUpperCase()), code = ib.trim().toUpperCase();
  const book = lib.books.find((x) => x.barcodes.includes(code)), titleOf = (isbn: string) => lib.books.find((b) => b.isbn === isbn)?.title ?? isbn;
  const mine = active.filter((l) => l.roll === stu?.rollNo);
  const err = !ir || !ib ? "" : !stu ? "Roll number not found among enrolled students." : !book ? "Barcode not found in the catalog."
    : active.some((l) => l.barcode === code) ? "This copy is already issued."
    : mine.length >= MAX_BOOKS ? `Limit of ${MAX_BOOKS} books reached.` : mine.some((l) => l.due < today) ? "Student has an overdue book."
    : dues.some((d) => d.roll === stu.rollNo && !d.paid && d.source === "Library") ? "Student has an unpaid library fine." : "";
  const canIssue = desk && !!stu && !!book && !err;

  const loan = active.find((l) => l.barcode === rb.trim().toUpperCase());
  const late = loan ? Math.max(0, Math.round((new Date(rd).getTime() - new Date(loan.due).getTime()) / day)) : 0;
  const fine = late * lib.finePerDay;
  const doReturn = () => {
    if (!loan) return;
    dispatch(returnBook({ barcode: loan.barcode, date: rd, fine }));
    if (fine > 0) dispatch(addDue({ id: "D" + Date.now(), roll: loan.roll, source: "Library", desc: `Overdue fine · ${titleOf(loan.isbn)} · ${late} day(s) late`, amount: fine, paid: false, date: rd }));
    setRb("");
  };
  const nbOk = !!nb && isbnOk(nb.isbn) && !lib.books.some((b) => b.isbn === nb.isbn) && nb.title.trim() && nb.author.trim() && nb.copies >= 1;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Library & final degree clearance</h1>
      {!desk && <p className="text-sm text-amber-700">Only Super Admin and Admission Counselor can run the library desk. Viewing as {role}.</p>}
      <Tabs defaultValue="cat" className="space-y-4">
        <TabsList><TabsTrigger value="cat">Book catalog</TabsTrigger><TabsTrigger value="circ">Issue & return</TabsTrigger><TabsTrigger value="clr">Degree clearance</TabsTrigger></TabsList>

        <TabsContent value="cat" className="space-y-3">
          <div className="flex justify-between"><p className="text-sm text-ink/60">{lib.books.length} titles, {lib.books.reduce((n, b) => n + b.barcodes.length, 0)} copies. Each copy has its own barcode.</p>
            <Button disabled={!desk} onClick={() => setNb({ isbn: "", title: "", author: "", category: "Computer Science", copies: 1 })}><Plus className="mr-1 h-4 w-4" />Add book</Button></div>
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["ISBN", "Title", "Category", "Available", "Copy barcodes"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{lib.books.map((b) => (<TableRow key={b.isbn}>
              <TableCell className="font-mono">{b.isbn}</TableCell><TableCell className="font-medium">{b.title}<span className="block text-xs text-ink/60">{b.author}</span></TableCell>
              <TableCell>{b.category}</TableCell><TableCell>{b.barcodes.filter((c) => !active.some((l) => l.barcode === c)).length} of {b.barcodes.length}</TableCell>
              <TableCell className="font-mono text-xs">{b.barcodes.join(", ")}</TableCell>
            </TableRow>))}</TableBody>
          </Table></div>
        </TabsContent>

        <TabsContent value="circ" className="space-y-4">
          {students.length === 0 && <p className="text-sm text-ink/60">No enrolled students yet. Admit students in Step 3, or add demo students in Step 4.</p>}
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="space-y-3 rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4">
              <h3 className="font-semibold">Issue a book</h3>
              <Field l="Student roll number"><Input disabled={!desk} placeholder="F26-BSCS-001" value={ir} onChange={(e) => setIr(e.target.value)} /></Field>
              <Field l="Book barcode"><Input disabled={!desk} placeholder="LIB-046305-01" value={ib} onChange={(e) => setIb(e.target.value)} /></Field>
              <Field l="Issue date"><Input disabled={!desk} type="date" value={idt} onChange={(e) => setIdt(e.target.value)} /></Field>
              {stu && <p className="text-sm">Student: <b>{stu.name}</b> · {mine.length} of {MAX_BOOKS} books on loan</p>}
              {book && <p className="text-sm">Book: <b>{book.title}</b> · due {iso(new Date(idt).getTime() + LOAN_DAYS * day)}</p>}
              {err && <p className="text-sm text-amber-700">{err}</p>}
              <Button disabled={!canIssue} onClick={() => { dispatch(issueBook({ id: "L" + Date.now(), barcode: code, isbn: book!.isbn, roll: stu!.rollNo!, issued: idt, due: iso(new Date(idt).getTime() + LOAN_DAYS * day), fine: 0 })); setIb(""); }}>Issue book</Button>
            </section>
            <section className="space-y-3 rounded-3xl bg-white shadow-sm ring-1 ring-ink/5 p-4">
              <h3 className="font-semibold">Return a book</h3>
              <Field l="Book barcode"><Input disabled={!desk} value={rb} onChange={(e) => setRb(e.target.value)} /></Field>
              <Field l="Return date"><Input disabled={!desk} type="date" value={rd} onChange={(e) => setRd(e.target.value)} /></Field>
              <Field l="Fine per late day (PKR)"><Input disabled={!desk} type="number" min={0} value={lib.finePerDay} onChange={(e) => dispatch(setFinePerDay(Math.max(0, +e.target.value)))} /></Field>
              {rb && !loan && <p className="text-sm text-amber-700">No active loan for this barcode.</p>}
              {loan && <p className="text-sm">{titleOf(loan.isbn)} · {loan.roll} · due {loan.due}. {late > 0 ? <b className="text-amber-700">{late} day(s) late, fine {pkr(fine)}. It will be posted to Finance.</b> : "Returned on time, no fine."}</p>}
              <Button disabled={!desk || !loan} onClick={doReturn}>Return book</Button>
            </section>
          </div>
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><Table>
            <TableHeader><TableRow>{["Barcode", "Title", "Roll no.", "Issued", "Due", "Status"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {lib.loans.length === 0 && <TableRow><TableCell colSpan={6} className="text-ink/60">No loans yet. Issue the first book above.</TableCell></TableRow>}
              {lib.loans.map((l) => (<TableRow key={l.id}>
                <TableCell className="font-mono">{l.barcode}</TableCell><TableCell>{titleOf(l.isbn)}</TableCell><TableCell className="font-mono">{l.roll}</TableCell><TableCell>{l.issued}</TableCell><TableCell>{l.due}</TableCell>
                <TableCell>{l.returned ? <Badge variant="secondary">Returned {l.returned}{l.fine > 0 && ` · fine ${pkr(l.fine)}`}</Badge> : <Badge className={l.due < today ? "bg-ink" : "bg-emerald-600"}>{l.due < today ? "Overdue" : "On loan"}</Badge>}</TableCell>
              </TableRow>))}
            </TableBody>
          </Table></div>
        </TabsContent>

        <TabsContent value="clr"><Clearance /></TabsContent>
      </Tabs>

      <Dialog open={!!nb} onOpenChange={(o) => !o && setNb(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add book to catalog</DialogTitle></DialogHeader>
          {nb && (<div className="grid grid-cols-2 gap-3">
            <Field l="ISBN-13"><Input value={nb.isbn} onChange={(e) => setNb({ ...nb, isbn: e.target.value.replace(/\D/g, "").slice(0, 13) })} /></Field>
            <Field l="Copies"><Input type="number" min={1} max={20} value={nb.copies} onChange={(e) => setNb({ ...nb, copies: +e.target.value })} /></Field>
            <Field l="Title"><Input value={nb.title} onChange={(e) => setNb({ ...nb, title: e.target.value })} /></Field>
            <Field l="Author"><Input value={nb.author} onChange={(e) => setNb({ ...nb, author: e.target.value })} /></Field>
            <Field l="Category"><Input value={nb.category} onChange={(e) => setNb({ ...nb, category: e.target.value })} /></Field>
            {nb.isbn.length === 13 && !isbnOk(nb.isbn) && <p className="col-span-2 text-sm text-amber-700">This ISBN fails the check digit test. Re-check the number.</p>}
            {lib.books.some((b) => b.isbn === nb.isbn) && <p className="col-span-2 text-sm text-amber-700">This ISBN is already in the catalog.</p>}
            <Button className="col-span-2" disabled={!nbOk} onClick={() => { const x: Book = { isbn: nb.isbn, title: nb.title.trim(), author: nb.author.trim(), category: nb.category, barcodes: makeBarcodes(nb.isbn, nb.copies) }; dispatch(addBook(x)); setNb(null); }}>Save book and generate barcodes</Button>
          </div>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
