import { useRef, useState } from "react";
import { DoorOpen, Check, Eye, MapPin, Pencil, Search, Trash2, X } from "lucide-react";
import { cn } from "@/apps/campus-erp/lib/utils";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Badge } from "@/apps/campus-erp/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/apps/campus-erp/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/apps/campus-erp/components/ui/select";
import { EQUIPMENT, ROOM_STATUSES, ROOM_TYPE_OPTIONS, Room, RoomStatus, deleteRoom, upsertRoom } from "@/apps/campus-erp/store/orgSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";
import { ConfirmDelete, Detail, Notice, NoticeState, PAGE_SIZE, Pager } from "../org/OrgShared";

// Campus Facilities > Rooms. Standalone module: it only touches state.org.rooms and shares no UI with Faculty or Department pages.

type Form = { code: string; name: string; type: string; block: string; floor: string; no: string; capacity: string; area: string; equipment: string; description: string; status: RoomStatus };
const blank = (block = ""): Form =>
  ({ code: "", name: "", type: ROOM_TYPE_OPTIONS[0], block, floor: "", no: "", capacity: "", area: "", equipment: "", description: "", status: "Available" });

// Rooms saved before this module existed have no code/name/status; show sensible defaults instead of blanks.
const codeOf = (r: Room) => r.code ?? r.no;
const nameOf = (r: Room) => r.name ?? `${r.type} ${r.no}`;
const statusOf = (r: Room): RoomStatus => r.status ?? "Available";
const toForm = (r: Room): Form => ({
  code: codeOf(r), name: nameOf(r), type: r.type, block: r.block, floor: r.floor ?? "", no: r.no, capacity: String(r.capacity),
  area: r.area === undefined ? "" : String(r.area), equipment: r.equipment, description: r.description ?? "", status: statusOf(r),
});

const StatusPill = ({ status }: { status: RoomStatus }) => (
  <Badge className={cn("rounded-full font-medium", status === "Available" ? "bg-emerald-50 text-emerald-700" : status === "Under Maintenance" ? "bg-amber-50 text-amber-700" : "bg-ink/10 text-ink/60")}>{status}</Badge>
);

export default function RoomsPage() {
  const rooms = useAppSelector((s) => s.org.rooms);
  const campusBlocks = useAppSelector((s) => s.org.blocks ?? []);
  const dispatch = useAppDispatch(), ro = useReadOnly();

  const [form, setForm] = useState<Form>(blank());
  const [editingNo, setEditingNo] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [q, setQ] = useState(""), [typeF, setTypeF] = useState("All types"), [blockF, setBlockF] = useState("All blocks");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<Room | null>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const blocks = [...new Set([...campusBlocks.filter((b) => b.status === "Active").map((b) => b.name), ...rooms.map((r) => r.block)])];
  const formBlockOpts = blocks.includes(form.block) ? blocks : [...blocks, form.block].filter(Boolean);
  const capacityOptions = [...new Set([10, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200, 300, 500, ...(form.capacity ? [Number(form.capacity)] : [])])].sort((a, b) => a - b).map(String);
  const typeOpts = [...new Set([...ROOM_TYPE_OPTIONS, ...rooms.map((r) => r.type)])];
  // A legacy type (e.g. Computer Lab) stays selectable only while editing a room that already has it.
  const formTypeOpts = ROOM_TYPE_OPTIONS.includes(form.type) ? ROOM_TYPE_OPTIONS : [...ROOM_TYPE_OPTIONS, form.type];

  const term = q.trim().toLowerCase();
  const filtered = [...rooms]
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
    .filter((r) =>
      (typeF === "All types" || r.type === typeF) &&
      (blockF === "All blocks" || r.block === blockF) &&
      (!term || [codeOf(r), nameOf(r), r.no, r.type, r.block, r.floor ?? "", r.equipment, statusOf(r)].join(" ").toLowerCase().includes(term)));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const code = form.code.trim(), name = form.name.trim(), no = form.no.trim(), block = form.block.trim();
  const capacity = Number(form.capacity), area = form.area.trim() === "" ? undefined : Number(form.area);
  const err = !code || !name || !no || !block ? "Room code, room name, building / block and room number are required."
    : !(capacity >= 10 && capacity <= 500) ? "Seating capacity must be between 10 and 500."
    : area !== undefined && !(area > 0) ? "Room area must be a positive number."
    : !Number.isFinite(capacity) ? "Enter a valid seating capacity."
    : area !== undefined && !Number.isFinite(area) ? "Enter a valid room area."
    : rooms.some((r) => r.no !== editingNo && r.no.trim().toLowerCase() === no.toLowerCase()) ? "This room number already exists."
    : rooms.some((r) => r.no !== editingNo && codeOf(r).trim().toLowerCase() === code.toLowerCase()) ? "This room code is already used." : "";
  const dirty = !!(code || name || no || form.capacity);

  const resetForm = () => { setForm(blank(blocks[0] ?? "")); setEditingNo(null); };
  const editRow = (r: Room) => {
    setForm(toForm(r)); setEditingNo(r.no); setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const save = () => {
    if (ro || err) return;
    const isNew = !editingNo, old = rooms.find((r) => r.no === editingNo);
    dispatch(upsertRoom({
      no, block, code, name, type: form.type, capacity, equipment: form.equipment.trim(), floor: form.floor.trim(),
      area, description: form.description.trim(), status: form.status, createdAt: isNew ? Date.now() : old?.createdAt,
    }));
    resetForm();
    if (isNew) { setQ(""); setTypeF("All types"); setBlockF("All blocks"); setPage(1); } // make sure the new record is visible at the top
    setNotice({ kind: "ok", text: isNew ? `Room ${no} created.` : `Room ${no} updated.` });
  };
  const confirmDelete = () => {
    if (ro || !deleting) return;
    dispatch(deleteRoom(deleting.no));
    if (editingNo === deleting.no) resetForm();
    setNotice({ kind: "ok", text: `Room ${deleting.no} deleted.` });
    setDeleting(null);
  };

  return (
    <div className="space-y-6">
      {/* Create / edit room */}
      <div ref={formRef} className="scroll-mt-4 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
        <div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-white"><DoorOpen className="size-5" /></div>
          <div>
            <h3 className="font-semibold leading-tight">{editingNo ? `Edit Room · ${editingNo}` : "Add New Room"}</h3>
            <p className="text-xs text-ink/60">Room Information</p>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field l="Room Code *"><Input placeholder="RM-J101" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
            <Field l="Room Name *"><Input placeholder="e.g. Main Lecture Hall" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field l="Room Type *"><Pick v={form.type} set={(type) => setForm({ ...form, type })} opts={formTypeOpts} /></Field>
            <Field l="Campus block *"><Pick v={form.block} set={(block) => setForm({ ...form, block })} opts={formBlockOpts.length ? formBlockOpts : ["Select a block"]} /></Field>
            <Field l="Floor"><Input placeholder="e.g. Ground, 1st" value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} /></Field>
            <div className="space-y-1">
              <Field l="Room Number *"><Input disabled={!!editingNo} placeholder="J-101" value={form.no} onChange={(e) => setForm({ ...form, no: e.target.value.toUpperCase() })} /></Field>
              {editingNo && <p className="text-xs text-ink/60">Locked — the room number identifies this record.</p>}
            </div>
            <Field l="Seating Capacity *"><Select value={form.capacity} onValueChange={(capacity) => setForm({ ...form, capacity })}><SelectTrigger><SelectValue placeholder="Choose room capacity" /></SelectTrigger><SelectContent>{capacityOptions.map((value) => <SelectItem key={value} value={value}>{value} seats</SelectItem>)}</SelectContent></Select></Field>
            <Field l="Room Area (sq. ft)"><Input type="number" min={0} placeholder="e.g. 750" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
            <Field l="Status *"><Pick v={form.status} set={(s) => setForm({ ...form, status: s as RoomStatus })} opts={[...ROOM_STATUSES]} /></Field>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field l="Facilities / Equipment">
                <Input list="room-equipment" placeholder="e.g. Projector, Smart Board" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} />
                <datalist id="room-equipment">{EQUIPMENT.map((x) => <option key={x} value={x} />)}</datalist>
              </Field>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Field l="Description"><Textarea placeholder="A short description of this room" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            </div>
          </div>

          <p className="flex items-center gap-1.5 rounded-xl bg-ink/[0.03] px-3 py-2 text-xs text-ink/50">
            <MapPin className="size-3.5 shrink-0" />Campus: Main Campus (fixed). Seating capacity must be between 10 and 500.
          </p>
          {dirty && err && <p className="text-sm text-amber-700">{err}</p>}

          <div className="flex items-center gap-2">
            <Button disabled={ro || !!err} onClick={save}><Check className="mr-1 size-4" />{editingNo ? "Update Room" : "Save Room"}</Button>
            {editingNo && <Button variant="outline" onClick={() => { resetForm(); setNotice(null); }}><X className="mr-1 size-4" />Cancel</Button>}
            <p className="ml-auto text-xs text-ink/40">* Mandatory fields</p>
          </div>
        </div>
      </div>

      <Notice notice={notice} />

      {/* Room records */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
            <Input className="pl-9" placeholder="Search room code, name, block or equipment" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <div className="w-48"><Pick v={blockF} set={(v) => { setBlockF(v); setPage(1); }} opts={["All blocks", ...blocks]} /></div>
          <div className="w-44"><Pick v={typeF} set={(v) => { setTypeF(v); setPage(1); }} opts={["All types", ...typeOpts]} /></div>
          <p className="whitespace-nowrap text-sm text-ink/60">{filtered.length} of {rooms.length} rooms · {filtered.reduce((n, r) => n + r.capacity, 0)} seats</p>
        </div>

        <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5">
          <Table>
            <TableHeader>
              <TableRow className="bg-ink/[0.02] hover:bg-ink/[0.02]">
                <TableHead className="whitespace-nowrap">Serial Number</TableHead>
                <TableHead>Room Code</TableHead>
                <TableHead>Room Name</TableHead>
                <TableHead>Room Type</TableHead>
                <TableHead>Building / Block</TableHead>
                <TableHead>Floor</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-10 text-center text-ink/50">
                    {rooms.length === 0 ? "No rooms yet. Add the first room using the form above." : "No rooms match your search."}
                  </TableCell>
                </TableRow>
              )}
              {rows.map((r, i) => (
                <TableRow key={r.no} className={editingNo === r.no ? "bg-brand-soft/40 hover:bg-brand-soft/40" : undefined}>
                  <TableCell className="text-ink/40">{(cur - 1) * PAGE_SIZE + i + 1}</TableCell>
                  <TableCell className="font-medium">{codeOf(r)}</TableCell>
                  <TableCell>{nameOf(r)}</TableCell>
                  <TableCell><Badge className="rounded-full bg-ink/5 font-normal text-ink">{r.type}</Badge></TableCell>
                  <TableCell>{r.block}</TableCell>
                  <TableCell className="text-ink/70">{r.floor || "—"}</TableCell>
                  <TableCell>{r.capacity}</TableCell>
                  <TableCell><StatusPill status={statusOf(r)} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" aria-label="View room" onClick={() => setViewing(r)}><Eye className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Edit room" onClick={() => editRow(r)}><Pencil className="size-4" /></Button>
                    <Button size="icon" variant="ghost" disabled={ro} aria-label="Delete room" onClick={() => setDeleting(r)}><Trash2 className="size-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={cur} pageCount={pageCount} total={filtered.length} onPage={setPage} />
        </div>
      </div>

      {/* View room */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{viewing ? nameOf(viewing) : ""}</DialogTitle></DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-4">
              <Detail l="Room Code">{codeOf(viewing)}</Detail>
              <Detail l="Room Number">{viewing.no}</Detail>
              <Detail l="Room Type">{viewing.type}</Detail>
              <Detail l="Status"><StatusPill status={statusOf(viewing)} /></Detail>
              <Detail l="Building / Block">{viewing.block}</Detail>
              <Detail l="Floor">{viewing.floor || "—"}</Detail>
              <Detail l="Seating Capacity">{viewing.capacity}</Detail>
              <Detail l="Room Area">{viewing.area ? `${viewing.area} sq. ft` : "—"}</Detail>
              <div className="col-span-2"><Detail l="Facilities / Equipment">{viewing.equipment || "—"}</Detail></div>
              <div className="col-span-2"><Detail l="Description">{viewing.description || "—"}</Detail></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDelete
        open={!!deleting}
        title={`Delete ${deleting?.no ?? "room"}?`}
        message={deleting ? `${nameOf(deleting)} (${deleting.no}) will be permanently removed.` : ""}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
