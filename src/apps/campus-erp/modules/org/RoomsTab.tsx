import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/apps/campus-erp/components/ui/tabs";
import { EQUIPMENT, ROOM_CATEGORIES, ROOM_TYPES, Room, categoryOf, deleteRoom, upsertRoom } from "@/apps/campus-erp/store/orgSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";

export default function RoomsTab() {
  const rooms = useAppSelector((s) => s.org.rooms);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [f, setF] = useState<Room | null>(null), [isNew, setIsNew] = useState(false);
  const [cat, setCat] = useState<string>(ROOM_CATEGORIES[0]);
  const [block, setBlock] = useState("All blocks"), [type, setType] = useState("All types"), [q, setQ] = useState("");

  const blocks = [...new Set(rooms.map((r) => r.block))];
  const typesInCat = ROOM_TYPES.filter((t) => categoryOf(t) === cat);
  const shown = rooms.filter((r) =>
    categoryOf(r.type) === cat &&
    (block === "All blocks" || r.block === block) &&
    (type === "All types" || r.type === type) &&
    (r.no + r.equipment).toLowerCase().includes(q.toLowerCase()));

  const err = !f ? "" : !f.no.trim() || !f.block.trim() ? "Room number and block are required." : !(f.capacity >= 10 && f.capacity <= 500) ? "Seating capacity must be between 10 and 500."
    : isNew && rooms.some((r) => r.no === f.no.trim()) ? "This room number already exists." : "";
  const tone = (t: string) =>
    t === "Computer Lab" ? "bg-brand-soft text-brand"
    : t === "Science Lab" ? "bg-amber-100 text-amber-800"
    : t === "Seminar Hall" ? "bg-emerald-100 text-emerald-800"
    : "bg-ink/5 text-ink";

  return (
    <Tabs value={cat} onValueChange={(v) => { setCat(v); setType("All types"); }} className="space-y-4">
      <TabsList>{ROOM_CATEGORIES.map((c) => <TabsTrigger key={c} value={c}>{c}</TabsTrigger>)}</TabsList>

      {ROOM_CATEGORIES.map((c) => (
        <TabsContent key={c} value={c} className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-56"><Pick v={block} set={setBlock} opts={["All blocks", ...blocks]} /></div>
            <div className="w-48"><Pick v={type} set={setType} opts={["All types", ...typesInCat]} /></div>
            <Input className="w-48" placeholder="Search room or equipment" value={q} onChange={(e) => setQ(e.target.value)} />
            <p className="text-sm text-ink/60">{shown.length} rooms · {shown.reduce((n, r) => n + r.capacity, 0)} seats</p>
            <Button
              className="ml-auto"
              disabled={ro}
              onClick={() => { setIsNew(true); setF({ no: "", block: blocks[0] ?? "", type: typesInCat[0] ?? ROOM_TYPES[0], capacity: 40, equipment: EQUIPMENT[0] }); }}
            >
              <Plus className="mr-1 size-4" />Add {c.toLowerCase()}
            </Button>
          </div>
          <div className="rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
            <Table>
              <TableHeader><TableRow>{["Room / Lab", "Block", "Type", "Capacity", "Equipment", ""].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {shown.length === 0 && <TableRow><TableCell colSpan={6} className="text-ink/60">No {c.toLowerCase()} match these filters.</TableCell></TableRow>}
                {shown.map((r) => (
                  <TableRow key={r.no}>
                    <TableCell className="font-medium">{r.no}</TableCell>
                    <TableCell>{r.block}</TableCell>
                    <TableCell><Badge className={tone(r.type)}>{r.type}</Badge></TableCell>
                    <TableCell>{r.capacity}</TableCell>
                    <TableCell>{r.equipment}</TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="ghost" disabled={ro} aria-label="Edit room" onClick={() => { setIsNew(false); setF(r); }}><Pencil className="size-4" /></Button>
                      <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete room" onClick={() => confirm(`Delete room ${r.no}?`) && dispatch(deleteRoom(r.no))}><Trash2 className="size-4" /></Button>
                    </TableCell>
                  </TableRow>))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      ))}

      <Dialog open={!!f} onOpenChange={(o) => !o && setF(null)}>
        <DialogContent><DialogHeader><DialogTitle>{isNew ? "Register room or lab" : "Edit room or lab"}</DialogTitle></DialogHeader>
          {f && (<div className="grid grid-cols-2 gap-3">
            <Field l="Room / Lab number"><Input disabled={!isNew} placeholder="J-101" value={f.no} onChange={(e) => setF({ ...f, no: e.target.value.toUpperCase() })} /></Field>
            <Field l="Block / Building"><Input list="blocks" value={f.block} onChange={(e) => setF({ ...f, block: e.target.value })} /><datalist id="blocks">{blocks.map((b) => <option key={b} value={b} />)}</datalist></Field>
            <Field l="Room type"><Pick v={f.type} set={(v) => setF({ ...f, type: v })} opts={ROOM_TYPES} /></Field>
            <Field l="Seating capacity"><Input type="number" value={f.capacity} onChange={(e) => setF({ ...f, capacity: +e.target.value })} /></Field>
            <div className="col-span-2"><Field l="Multimedia / equipment"><Pick v={f.equipment} set={(v) => setF({ ...f, equipment: v })} opts={EQUIPMENT} /></Field></div>
            {err && <p className="col-span-2 text-sm text-amber-700">{err}</p>}
            <Button className="col-span-2" disabled={!!err} onClick={() => { dispatch(upsertRoom({ ...f, no: f.no.trim(), block: f.block.trim() })); setF(null); }}>Save room</Button></div>)}
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}