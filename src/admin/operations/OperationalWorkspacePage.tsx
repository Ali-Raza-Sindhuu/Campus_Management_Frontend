import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { canPerformAdminAction } from "@/admin/access/adminAccess";
import { ArrowLeft, BedDouble, Building2, Bus, CheckCircle2, Library, Plus, Search, Trash2, Users, Wrench, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type WorkspaceKey = "administration" | "library" | "hostel" | "transport";
type RecordItem = { id: string; name: string; reference: string; location: string; detail: string; status: string };
type ModuleDefinition = { slug: string; title: string; description: string; records: RecordItem[] };
type WorkspaceDefinition = { title: string; subtitle: string; description: string; modules: ModuleDefinition[] };

const record = (id: string, name: string, reference: string, location: string, detail: string, status = "Active"): RecordItem => ({ id, name, reference, location, detail, status });

const workspaces: Record<WorkspaceKey, WorkspaceDefinition> = {
  administration: {
    title: "Campus Administration",
    subtitle: "University Operations & Facilities",
    description: "Manage the physical university campus, buildings, rooms, shared spaces, assets, maintenance, security and essential services.",
    modules: [
      { slug: "buildings", title: "Buildings & Blocks", description: "Maintain campus buildings, blocks, floors and operational status.", records: [record("b1","Main Academic Block","BLD-001","North Campus","4 floors · Academic departments"),record("b2","Science & Technology Building","BLD-002","East Campus","3 floors · Laboratories"),record("b3","Central Administration Block","BLD-003","Central Campus","2 floors · Registrar and administration")] },
      { slug: "rooms", title: "Rooms & Spaces", description: "Track classrooms, laboratories, offices, halls and room availability.", records: [record("r1","Lecture Hall 101","ROOM-101","Main Academic Block · Ground Floor","Capacity 120 · Classroom","Available"),record("r2","Computer Lab 02","LAB-002","Science & Technology Building · Level 1","Capacity 36 · Laboratory","Occupied"),record("r3","Conference Room A","ROOM-203","Central Administration Block · Level 2","Capacity 24 · Meeting room","Available")] },
      { slug: "assets", title: "Campus Assets", description: "Maintain university equipment, furniture, fixtures and asset assignments.", records: [record("a1","Projector Epson EB-X06","AST-2401","Lecture Hall 101","Assigned · Warranty valid"),record("a2","Computer Workstations","AST-2402","Computer Lab 02","36 units · IT inventory"),record("a3","Generator 250 KVA","AST-2403","Utility Yard","Preventive maintenance due")] },
      { slug: "maintenance", title: "Maintenance Requests", description: "Receive, assign and monitor campus repair and maintenance work.", records: [record("m1","Air conditioning repair","MNT-1001","Main Academic Block · Room 204","Assigned to Facilities Team","In Progress"),record("m2","Replace corridor lighting","MNT-1002","Science & Technology Building","Priority: Medium","Open"),record("m3","Water leakage inspection","MNT-1003","Central Administration Block","Assigned to Plumbing Team","Resolved")] },
      { slug: "security", title: "Security & Incidents", description: "Record campus incidents, visitor controls, patrols and security follow-ups.", records: [record("s1","Main Gate visitor log","SEC-001","Main Entrance","Daily visitor register"),record("s2","Parking area patrol","SEC-002","North Parking","Evening patrol record"),record("s3","Lost property report","SEC-003","Student Centre","Awaiting owner verification","Open")] },
      { slug: "utilities", title: "Utilities & Services", description: "Monitor electricity, water, internet, cleaning and other campus services.", records: [record("u1","Electricity supply","UTL-001","Entire Campus","Monthly meter review"),record("u2","Water supply","UTL-002","Hostel and Academic Blocks","Daily supply monitoring"),record("u3","Campus internet","UTL-003","All buildings","Network service contract")] },
    ],
  },
  library: {
    title: "Library Management",
    subtitle: "Library Services & Collections",
    description: "Manage library collections, book circulation, members, reservations, fines, acquisitions and library services.",
    modules: [
      { slug: "catalogue", title: "Book Catalogue", description: "Maintain book titles, authors, ISBNs, subjects and shelf locations.", records: [record("l1","Introduction to Algorithms","ISBN-9780262046305","Computer Science · Shelf A-12","Thomas H. Cormen · 4th Edition"),record("l2","Database System Concepts","ISBN-9780078022159","Computing · Shelf B-04","Silberschatz · 7th Edition"),record("l3","Principles of Economics","ISBN-9780357133484","Business · Shelf C-08","N. Gregory Mankiw · 9th Edition")] },
      { slug: "circulation", title: "Issue & Returns", description: "Manage book check-outs, returns, renewals and reservations.", records: [record("c1","Algorithms · Copy 03","LOAN-2401","Ali Raza · BSCS","Due 25 Nov 2026","Issued"),record("c2","Database Systems · Copy 01","LOAN-2402","Ayesha Khan · BSSE","Returned 14 Nov 2026","Returned"),record("c3","Economics · Copy 02","LOAN-2403","Hamza Ahmed · BBA","Due 28 Nov 2026","Issued")] },
      { slug: "members", title: "Library Members", description: "Manage student, faculty and staff library memberships.", records: [record("lm1","Ali Raza","LIB-M-0186","BS Computer Science","Active student membership"),record("lm2","Ayesha Khan","LIB-M-0124","BS Software Engineering","Active student membership"),record("lm3","Dr. Sara Ahmed","LIB-F-0031","Faculty of Computing","Faculty membership")] },
      { slug: "fines", title: "Fines & Overdues", description: "Review overdue books, fines, waivers and payment status.", records: [record("f1","Ali Raza","FINE-001","Algorithms · Copy 03","PKR 500 · 5 days overdue","Pending"),record("f2","Hamza Ahmed","FINE-002","Economics · Copy 02","PKR 200 · 2 days overdue","Paid")] },
      { slug: "inventory", title: "Inventory & Acquisitions", description: "Track book copies, purchase requests, vendors and collection additions.", records: [record("i1","New computing titles","ACQ-001","Central Library","12 titles · Purchase requested","Pending"),record("i2","Journal subscriptions","ACQ-002","Digital Library","Annual renewal · 8 journals"),record("i3","Reference collection audit","INV-003","Reference Section","Stock verification completed","Completed")] },
    ],
  },
  hostel: {
    title: "Hostel Management",
    subtitle: "Residential Life & Accommodation",
    description: "Manage hostel buildings, room capacity, resident applications, room allocations, complaints, hostel charges and residential services.",
    modules: [
      { slug: "buildings", title: "Hostel Buildings", description: "Maintain hostel blocks, facilities, wardens and building capacity.", records: [record("hb1","Boys Hostel A","HST-B01","North Campus","120 beds · Warden: Imran Shah"),record("hb2","Girls Hostel A","HST-G01","East Campus","96 beds · Warden: Nadia Rauf"),record("hb3","International Residence","HST-I01","South Campus","40 beds · Residential supervisor")] },
      { slug: "rooms", title: "Room Allocation", description: "Track rooms, occupancy, bed availability and resident assignments.", records: [record("hr1","Room A-102","BED-001","Boys Hostel A","2 beds · 1 occupied","Partially Occupied"),record("hr2","Room G-204","BED-002","Girls Hostel A","2 beds · 2 occupied","Full"),record("hr3","Room I-011","BED-003","International Residence","1 bed · vacant","Available")] },
      { slug: "residents", title: "Resident Records", description: "Manage hostel applications, resident profiles, check-in and check-out.", records: [record("res1","Ali Raza","RES-0186","Boys Hostel A · A-102","BS Computer Science · Check-in 01 Sep 2026"),record("res2","Ayesha Khan","RES-0124","Girls Hostel A · G-204","BS Software Engineering · Check-in 02 Sep 2026"),record("res3","Hamza Ahmed","RES-0108","Boys Hostel A · A-104","BBA · Application awaiting allocation","Pending")] },
      { slug: "requests", title: "Complaints & Requests", description: "Receive and resolve maintenance, welfare and residential service requests.", records: [record("hrq1","Water heater repair","HREQ-001","Boys Hostel A · A-102","Assigned to maintenance","Open"),record("hrq2","Room change request","HREQ-002","Girls Hostel A · G-204","Awaiting warden review","Pending"),record("hrq3","Internet connectivity","HREQ-003","International Residence","Resolved by IT services","Resolved")] },
      { slug: "fees", title: "Hostel Charges", description: "Review hostel dues, deposits, monthly charges and payment status.", records: [record("hf1","Ali Raza","HST-FEE-001","Boys Hostel A","November 2026 · PKR 18,000","Pending"),record("hf2","Ayesha Khan","HST-FEE-002","Girls Hostel A","November 2026 · PKR 18,000","Paid")] },
    ],
  },
  transport: {
    title: "Transport Management",
    subtitle: "Fleet, Routes & Student Mobility",
    description: "Manage university vehicles, drivers, routes, stops, student transport assignments, maintenance, fuel and transport charges.",
    modules: [
      { slug: "fleet", title: "Fleet & Vehicles", description: "Maintain vehicle registration, capacity, drivers and operational availability.", records: [record("v1","Coaster 01","NB-TR-001","North Campus Depot","29 seats · Driver: Khalid Mehmood"),record("v2","Bus 04","NB-TR-004","Central Depot","52 seats · Driver: Asif Raza"),record("v3","Hiace 02","NB-TR-012","East Campus Depot","14 seats · Driver: Bilal Ahmed","Maintenance")] },
      { slug: "routes", title: "Routes & Stops", description: "Configure route paths, pickup stops, schedules and service areas.", records: [record("rt1","Route North","RT-N01","Shahdara → University","12 stops · Morning 07:00"),record("rt2","Route Central","RT-C02","Mall Road → University","9 stops · Morning 07:20"),record("rt3","Route East","RT-E03","Johar Town → University","10 stops · Morning 07:10")] },
      { slug: "assignments", title: "Student Assignments", description: "Assign students to approved routes, stops and transport passes.", records: [record("ta1","Ali Raza","TR-ST-0186","Route North · Stop 04","BS Computer Science · Active"),record("ta2","Ayesha Khan","TR-ST-0124","Route East · Stop 02","BS Software Engineering · Active"),record("ta3","Hamza Ahmed","TR-ST-0108","Route Central · Stop 06","BBA · Application pending","Pending")] },
      { slug: "maintenance", title: "Vehicle Maintenance", description: "Schedule inspections, repairs, renewals and vehicle servicing.", records: [record("vm1","Hiace 02","JOB-001","East Campus Depot","Brake inspection · Due 20 Nov","Open"),record("vm2","Bus 04","JOB-002","Central Depot","Oil change · Completed 10 Nov","Completed")] },
      { slug: "fuel", title: "Fuel & Expenses", description: "Track fuel consumption, vehicle expenses and operating costs.", records: [record("vf1","Coaster 01","FUEL-001","North Campus Depot","Diesel · 120 litres · 15 Nov"),record("vf2","Bus 04","FUEL-002","Central Depot","Diesel · 180 litres · 16 Nov")] },
    ],
  },
};

const workspaceIcons = { administration: Building2, library: Library, hostel: BedDouble, transport: Bus };
const STORAGE_PREFIX = "northbridge-operational-workspaces-v1";

export function OperationalWorkspacePage({ workspace }: { workspace: WorkspaceKey }) {
  const { module } = useParams<{ module?: string }>();
  const definition = workspaces[workspace];
  const Icon = workspaceIcons[workspace];
  const activeModule = definition.modules.find((item) => item.slug === module);
  const activePath = `/admin/${workspace}${module ? `/${module}` : ""}`;
  const canCreate = canPerformAdminAction(activePath, "create");
  const canEdit = canPerformAdminAction(activePath, "edit");
  const canDelete = canPerformAdminAction(activePath, "delete");
  const storageKey = `${STORAGE_PREFIX}-${workspace}`;
  const [records, setRecords] = useState<Record<string, RecordItem[]>>(() => {
    if (typeof window === "undefined") return Object.fromEntries(definition.modules.map((item) => [item.slug, item.records]));
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) as Record<string, RecordItem[]> : Object.fromEntries(definition.modules.map((item) => [item.slug, item.records]));
    } catch {
      return Object.fromEntries(definition.modules.map((item) => [item.slug, item.records]));
    }
  });
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => { window.localStorage.setItem(storageKey, JSON.stringify(records)); }, [records, storageKey]);

  const currentRecords = activeModule ? records[activeModule.slug] ?? [] : definition.modules.flatMap((item) => records[item.slug] ?? []);
  const filtered = useMemo(() => currentRecords.filter((item) => `${item.name} ${item.reference} ${item.location} ${item.detail} ${item.status}`.toLowerCase().includes(search.toLowerCase())), [currentRecords, search]);
  const total = definition.modules.reduce((sum, item) => sum + (records[item.slug]?.length ?? 0), 0);
  const openItems = currentRecords.filter((item) => ["Open", "Pending", "In Progress", "Maintenance"].includes(item.status)).length;
  const moduleData = definition.modules.map((item) => {
    const moduleRecords = records[item.slug] ?? [];
    return {
      area: item.title,
      records: moduleRecords.length,
      open: moduleRecords.filter((record) => ["Open", "Pending", "In Progress", "Maintenance"].includes(record.status)).length,
    };
  });
  const statusData = Object.entries(currentRecords.reduce<Record<string, number>>((counts, item) => {
    counts[item.status] = (counts[item.status] ?? 0) + 1;
    return counts;
  }, {})).map(([status, count]) => ({ status, count }));
  const saveRecord = () => {
    if (!activeModule || !name.trim()) return;
    const next: RecordItem = { id: `${workspace}-${Date.now()}`, name: name.trim(), reference: `${workspace.slice(0,3).toUpperCase()}-${Date.now().toString().slice(-5)}`, location: location.trim() || "Not assigned", detail: detail.trim() || "New record", status: "Active" };
    setRecords((previous) => ({ ...previous, [activeModule.slug]: [next, ...(previous[activeModule.slug] ?? [])] }));
    setName(""); setDetail(""); setLocation(""); setShowForm(false);
  };
  const updateStatus = (item: RecordItem) => {
    const nextStatus = ["Active", "Available", "Returned", "Resolved", "Completed", "Paid"].includes(item.status) ? "Inactive" : "Active";
    setRecords((previous) => ({ ...previous, [activeModule?.slug ?? ""]: (previous[activeModule?.slug ?? ""] ?? []).map((entry) => entry.id === item.id ? { ...entry, status: nextStatus } : entry) }));
  };
  const deleteRecord = (id: string) => activeModule && setRecords((previous) => ({ ...previous, [activeModule.slug]: (previous[activeModule.slug] ?? []).filter((item) => item.id !== id) }));

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary"><Icon className="size-4" />{definition.subtitle}</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{activeModule?.title ?? definition.title}</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">{activeModule?.description ?? definition.description}</p></div>
      <Link to="/admin" className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><ArrowLeft className="size-3.5"/> Application workspace</Link>
    </div>
    {!activeModule ? <>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Managed records</p><p className="mt-2 text-2xl font-bold text-slate-900">{total}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Areas with records</p><p className="mt-2 text-2xl font-bold text-slate-900">{moduleData.filter((item) => item.records > 0).length}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Open items</p><p className="mt-2 text-2xl font-bold text-slate-900">{openItems}</p></div>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Records by functional area</h2>
          <p className="mt-1 text-xs text-slate-500">Counts from the current browser workspace</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moduleData} margin={{ top: 6, right: 12, bottom: 0, left: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="area" tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 }} />
                <Legend />
                <Bar dataKey="records" name="Records" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="open" name="Open items" fill="var(--color-ink-subtle)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-sm font-bold text-slate-900">Record status distribution</h2>
          <p className="mt-1 text-xs text-slate-500">Status totals across this workspace</p>
          {statusData.length ? <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 6, right: 12, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" />
                <XAxis dataKey="status" tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 }} />
                <Bar dataKey="count" name="Records" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div> : <p className="py-16 text-center text-sm text-slate-500">No records are available in this workspace.</p>}
        </section>
      </div>
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">These operational records are browser-backed demo data; backend synchronization is not connected yet.</p>
    </> : <>
      <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Records</p><p className="mt-2 text-2xl font-bold text-slate-900">{currentRecords.length}</p></div><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Open / pending</p><p className="mt-2 text-2xl font-bold text-slate-900">{openItems}</p></div><div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Distinct statuses</p><p className="mt-2 text-2xl font-bold text-slate-900">{statusData.length}</p></div></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-bold text-slate-900">{activeModule.title} register</h2><p className="mt-1 text-xs text-slate-400">Browser-backed demo data</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-primary sm:w-60"/></div>{canCreate && <button onClick={() => setShowForm(true)} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover"><Plus className="size-3.5"/> Add record</button>}</div></div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><th className="py-3 pr-3">Name</th><th className="py-3 pr-3">Reference</th><th className="py-3 pr-3">Location / Assignment</th><th className="py-3 pr-3">Details</th><th className="py-3 pr-3">Status</th><th className="py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((item) => <tr key={item.id}><td className="py-3 pr-3 text-xs font-semibold text-slate-800">{item.name}</td><td className="py-3 pr-3 font-mono text-[10px] text-slate-500">{item.reference}</td><td className="py-3 pr-3 text-xs text-slate-500">{item.location}</td><td className="py-3 pr-3 text-xs text-slate-500">{item.detail}</td><td className="py-3 pr-3"><span className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${["Active","Available","Returned","Resolved","Completed","Paid"].includes(item.status) ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{item.status}</span></td><td className="py-3 text-right"><div className="inline-flex gap-1">{canEdit && <button onClick={() => updateStatus(item)} title="Toggle active status" className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"><CheckCircle2 className="size-4"/></button>}{canDelete && <button onClick={() => deleteRecord(item.id)} title="Delete demo record" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="size-4"/></button>}</div></td></tr>)}{filtered.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-xs text-slate-400">No matching records found.</td></tr>}</tbody></table></div>
      </div>
    </>}
    {showForm && activeModule && <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><div><h2 className="text-base font-semibold text-slate-900">Add {activeModule.title} record</h2><p className="mt-1 text-xs text-slate-500">This demo record is saved in the current browser.</p></div><button onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="size-4"/></button></div><div className="mt-5 space-y-3"><label className="block text-xs font-medium text-slate-700">Name<input value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" placeholder="Enter a name"/></label><label className="block text-xs font-medium text-slate-700">Location / assignment<input value={location} onChange={(event) => setLocation(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" placeholder="Enter location"/></label><label className="block text-xs font-medium text-slate-700">Details<input value={detail} onChange={(event) => setDetail(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" placeholder="Enter details"/></label><div className="flex justify-end gap-2 pt-2"><button onClick={() => setShowForm(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">Cancel</button><button onClick={saveRecord} disabled={!name.trim()} className="rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-40">Save record</button></div></div></div></div>}
  </div>;
}
