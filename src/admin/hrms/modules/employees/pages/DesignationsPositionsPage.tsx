import { useMemo, useState } from "react";
import {
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  ChevronDown,
  CirclePlus,
  Download,
  Edit3,
  Filter,
  MoreHorizontal,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { TEMPORARY_CSE_STAFFING_POSITION } from "@/shared/temporaryCseStaffing";

type PositionStatus = "Active" | "Inactive" | "Draft";

type Position = {
  id: string;
  title: string;
  code: string;
  department: string;
  faculty?: string;
  grade: string;
  employmentType: string;
  headcount: number;
  filled: number;
  status: PositionStatus;
  description: string;
};

const initialPositions: Position[] = [
  { id: TEMPORARY_CSE_STAFFING_POSITION.id, title: TEMPORARY_CSE_STAFFING_POSITION.title, code: TEMPORARY_CSE_STAFFING_POSITION.code, department: TEMPORARY_CSE_STAFFING_POSITION.department, faculty: TEMPORARY_CSE_STAFFING_POSITION.faculty, grade: TEMPORARY_CSE_STAFFING_POSITION.grade, employmentType: TEMPORARY_CSE_STAFFING_POSITION.employmentType, headcount: TEMPORARY_CSE_STAFFING_POSITION.authorizedHeadcount, filled: TEMPORARY_CSE_STAFFING_POSITION.filledHeadcount, status: TEMPORARY_CSE_STAFFING_POSITION.status, description: `${TEMPORARY_CSE_STAFFING_POSITION.description} Designation code: ${TEMPORARY_CSE_STAFFING_POSITION.designationCode}.` },
  { id: "POS-002", title: "Associate Professor", code: "AC-FAC-02", department: "Computer Science", grade: "BPS-20", employmentType: "Permanent", headcount: 8, filled: 7, status: "Active", description: "Lead academic delivery and research initiatives." },
  { id: "POS-003", title: "Lecturer", code: "AC-FAC-03", department: "Business Administration", grade: "BPS-18", employmentType: "Permanent", headcount: 15, filled: 13, status: "Active", description: "Deliver lectures, assess students, and support department activities." },
  { id: "POS-004", title: "Lab Assistant", code: "AD-LAB-01", department: "Electrical Engineering", grade: "BPS-11", employmentType: "Contract", headcount: 6, filled: 5, status: "Active", description: "Maintain laboratory equipment and assist practical sessions." },
  { id: "POS-005", title: "HR Officer", code: "AD-HR-01", department: "Human Resources", grade: "BPS-17", employmentType: "Permanent", headcount: 4, filled: 4, status: "Active", description: "Support employee records, recruitment, and HR operations." },
  { id: "POS-006", title: "Network Administrator", code: "IT-NET-01", department: "Information Technology", grade: "BPS-17", employmentType: "Permanent", headcount: 3, filled: 2, status: "Active", description: "Manage campus network infrastructure and access." },
  { id: "POS-007", title: "Office Assistant", code: "AD-OPS-04", department: "Administration", grade: "BPS-09", employmentType: "Contract", headcount: 5, filled: 3, status: "Inactive", description: "Provide administrative and clerical support." },
  { id: "POS-008", title: "Research Associate", code: "RS-RES-01", department: "Research & Innovation", grade: "BPS-18", employmentType: "Project Based", headcount: 7, filled: 4, status: "Draft", description: "Contribute to funded research projects and publications." },
];

const departments = ["All Departments", "Administration", "Business Administration", "Computer Science", "Electrical Engineering", "Human Resources", "Information Technology", "Research & Innovation"];
const grades = ["BPS-09", "BPS-11", "BPS-14", "BPS-16", "BPS-17", "BPS-18", "BPS-19", "BPS-20", "BPS-21", "BPS-22"];

const emptyForm = {
  title: "",
  code: "",
  department: "Computer Science",
  grade: "BPS-17",
  employmentType: "Permanent",
  headcount: "1",
  description: "",
};

function StatusBadge({ status }: { status: PositionStatus }) {
  const styles: Record<PositionStatus, string> = {
    Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
    Draft: "bg-amber-50 text-amber-700 ring-amber-600/20",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>{status}</span>;
}

export default function DesignationsPositionsPage() {
  const [positions, setPositions] = useState<Position[]>(initialPositions);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All Departments");
  const [status, setStatus] = useState("All Statuses");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Position | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => positions.filter((item) => {
    const term = search.toLowerCase();
    const matchesSearch = [item.title, item.code, item.department, item.faculty ?? "", item.grade].some((value) => value.toLowerCase().includes(term));
    return matchesSearch && (department === "All Departments" || item.department === department) && (status === "All Statuses" || item.status === status);
  }), [positions, search, department, status]);

  const totalSlots = positions.reduce((sum, item) => sum + item.headcount, 0);
  const filledSlots = positions.reduce((sum, item) => sum + item.filled, 0);
  const activePositions = positions.filter((item) => item.status === "Active").length;
  const vacantSlots = totalSlots - filledSlots;

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: Position) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      code: item.code,
      department: item.department,
      grade: item.grade,
      employmentType: item.employmentType,
      headcount: String(item.headcount),
      description: item.description,
    });
    setModalOpen(true);
    setMenuId(null);
  };

  const savePosition = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const count = Math.max(1, Number(form.headcount) || 1);
    if (editingId) {
      setPositions((current) => current.map((item) => item.id === editingId ? {
        ...item,
        title: form.title.trim(),
        code: form.code.trim().toUpperCase(),
        department: form.department,
        grade: form.grade,
        employmentType: form.employmentType,
        headcount: count,
        filled: Math.min(item.filled, count),
        description: form.description.trim(),
      } : item));
      setNotice("Position updated successfully.");
    } else {
      const nextNumber = Math.max(0, ...positions.map((item) => Number(item.id.split("-")[1]) || 0)) + 1;
      setPositions((current) => [{
        id: `POS-${String(nextNumber).padStart(3, "0")}`,
        title: form.title.trim(),
        code: form.code.trim().toUpperCase(),
        department: form.department,
        grade: form.grade,
        employmentType: form.employmentType,
        headcount: count,
        filled: 0,
        status: "Draft",
        description: form.description.trim(),
      }, ...current]);
      setNotice("New position created as draft.");
    }
    setModalOpen(false);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const toggleStatus = (item: Position) => {
    setPositions((current) => current.map((position) => position.id === item.id ? { ...position, status: position.status === "Active" ? "Inactive" : "Active" } : position));
    setMenuId(null);
  };

  const deletePosition = (item: Position) => {
    if (item.filled > 0) {
      setNotice("This position has assigned employees and cannot be deleted.");
      window.setTimeout(() => setNotice(""), 3500);
      setMenuId(null);
      return;
    }
    setPositions((current) => current.filter((position) => position.id !== item.id));
    setMenuId(null);
    setNotice("Position removed.");
    window.setTimeout(() => setNotice(""), 3000);
  };

  const exportCsv = () => {
    const rows = [
      ["Position ID", "Title", "Code", "Department", "Grade", "Employment Type", "Approved Slots", "Filled", "Vacant", "Status"],
      ...filtered.map((item) => [item.id, item.title, item.code, item.department, item.faculty ?? "", item.grade, item.employmentType, item.headcount, item.filled, item.headcount - item.filled, item.status]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "designations-and-positions.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500"><BriefcaseBusiness size={16} /> Employee Management <span className="text-slate-300">/</span> Organization Setup</div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Designations & Positions</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">Manage job titles, position codes, grades, and approved staffing capacity across departments.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={exportCsv} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"><Download size={16} /> Export</button>
            <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-800"><CirclePlus size={17} /> Add Position</button>
          </div>
        </div>

        {notice && <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Position Types", value: positions.length, helper: "Across all departments", icon: BriefcaseBusiness, tone: "bg-sky-50 text-sky-700" },
            { label: "Active Positions", value: activePositions, helper: "Currently available for use", icon: BadgeCheck, tone: "bg-emerald-50 text-emerald-700" },
            { label: "Approved Headcount", value: totalSlots, helper: `${filledSlots} positions currently filled`, icon: Building2, tone: "bg-violet-50 text-violet-700" },
            { label: "Vacant Slots", value: vacantSlots, helper: "Approved but not yet filled", icon: ShieldCheck, tone: "bg-amber-50 text-amber-700" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{stat.label}</span><span className={`rounded-xl p-2.5 ${stat.tone}`}><stat.icon size={19} /></span></div>
              <div className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{stat.value}</div>
              <p className="mt-1 text-xs text-slate-500">{stat.helper}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div><h2 className="font-semibold text-slate-900">Position Register</h2><p className="mt-1 text-sm text-slate-500">A central list of approved designations and staffing capacity.</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 sm:w-64"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, code, grade..." className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100" /></div>
              <div className="relative"><Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /><select value={department} onChange={(event) => setDepartment(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-sky-500 sm:w-52">{departments.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} /></div>
              <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500"><option>All Statuses</option><option>Active</option><option>Inactive</option><option>Draft</option></select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5 font-semibold">Designation</th><th className="px-4 py-3.5 font-semibold">Department</th><th className="px-4 py-3.5 font-semibold">Grade</th><th className="px-4 py-3.5 font-semibold">Employment</th><th className="px-4 py-3.5 font-semibold">Staffing</th><th className="px-4 py-3.5 font-semibold">Status</th><th className="px-5 py-3.5 text-right font-semibold">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const percentage = item.headcount ? Math.round((item.filled / item.headcount) * 100) : 0;
                  return <tr key={item.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4"><button onClick={() => setSelected(item)} className="text-left"><p className="font-semibold text-slate-800 hover:text-sky-700">{item.title}</p><p className="mt-1 text-xs text-slate-400">{item.code} · {item.id}</p></button></td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.department}{item.faculty && <p className="mt-1 text-xs text-slate-400">{item.faculty}</p>}</td>
                    <td className="px-4 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{item.grade}</span></td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.employmentType}</td>
                    <td className="px-4 py-4"><div className="w-32"><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-slate-700">{item.filled}/{item.headcount}</span><span className="text-slate-400">{percentage}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sky-600" style={{ width: `${percentage}%` }} /></div><p className="mt-1 text-[11px] text-slate-400">{item.headcount - item.filled} vacant</p></div></td>
                    <td className="px-4 py-4"><StatusBadge status={item.status} /></td>
                    <td className="px-5 py-4 text-right"><div className="relative inline-block"><button onClick={() => setMenuId(menuId === item.id ? null : item.id)} aria-label={`Actions for ${item.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><MoreHorizontal size={19} /></button>{menuId === item.id && <div className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 text-left shadow-lg"><button onClick={() => { setSelected(item); setMenuId(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">View details</button><button onClick={() => openEdit(item)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><Edit3 size={14} /> Edit position</button><button onClick={() => toggleStatus(item)} className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">{item.status === "Active" ? "Deactivate" : "Activate"}</button><button onClick={() => deletePosition(item)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"><Trash2 size={14} /> Delete</button></div>}</div></td>
                  </tr>;
                })}
                {filtered.length === 0 && <tr><td colSpan={7} className="px-5 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><Search size={20} /></div><p className="mt-3 font-semibold text-slate-700">No positions found</p><p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>Showing {filtered.length} of {positions.length} positions</span><span>Staffing figures are demonstration data</span></div>
        </div>

        <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 sm:p-5"><div className="flex gap-3"><div className="rounded-xl bg-white p-2 text-sky-700 shadow-sm"><ShieldCheck size={19} /></div><div><h3 className="text-sm font-semibold text-slate-800">Position control reminder</h3><p className="mt-1 text-sm leading-6 text-slate-600">Approved headcount defines how many employees can occupy a designation. Keep position capacity aligned with departmental approvals before assigning employees.</p></div></div></div>
      </div>

      {modalOpen && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}><div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="text-lg font-bold text-slate-900">{editingId ? "Edit Position" : "Create Position"}</h2><p className="mt-0.5 text-sm text-slate-500">Enter the designation and approved staffing details.</p></div><button onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={savePosition} className="space-y-5 p-5 sm:p-6"><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1.5 text-sm font-medium text-slate-700">Designation title<input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Assistant Professor" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" /></label><label className="space-y-1.5 text-sm font-medium text-slate-700">Position code<input required value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} placeholder="e.g. AC-FAC-01" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal uppercase outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" /></label><label className="space-y-1.5 text-sm font-medium text-slate-700">Department<select value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-sky-500">{departments.filter((item) => item !== "All Departments").map((item) => <option key={item}>{item}</option>)}</select></label><label className="space-y-1.5 text-sm font-medium text-slate-700">Pay grade<select value={form.grade} onChange={(event) => setForm({ ...form, grade: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-sky-500">{grades.map((item) => <option key={item}>{item}</option>)}</select></label><label className="space-y-1.5 text-sm font-medium text-slate-700">Employment type<select value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-sky-500"><option>Permanent</option><option>Contract</option><option>Project Based</option><option>Visiting</option></select></label><label className="space-y-1.5 text-sm font-medium text-slate-700">Approved headcount<input required min="1" type="number" value={form.headcount} onChange={(event) => setForm({ ...form, headcount: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500" /></label></div><label className="block space-y-1.5 text-sm font-medium text-slate-700">Role description<textarea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Briefly describe the responsibilities..." className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" /></label><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800">{editingId ? "Save Changes" : "Create Position"}</button></div></form></div></div>}

      {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-sky-700">{selected.id} · {selected.code}</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.title}</h2><p className="mt-1 text-sm text-slate-500">{selected.department}</p></div><button onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>      <div className="mt-5 grid grid-cols-2 gap-3">{[["Faculty", selected.faculty ?? "—"], ["Pay grade", selected.grade], ["Employment type", selected.employmentType], ["Approved slots", String(selected.headcount)], ["Filled slots", String(selected.filled)], ["Vacant slots", String(selected.headcount - selected.filled)], ["Status", selected.status]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>)}</div><div className="mt-4 rounded-xl border border-slate-100 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Role description</p><p className="mt-2 text-sm leading-6 text-slate-600">{selected.description || "No description provided."}</p></div><div className="mt-5 flex justify-end"><button onClick={() => { const item = selected; setSelected(null); openEdit(item); }} className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"><Edit3 size={15} /> Edit position</button></div></div></div>}
    </div>
  );
}
