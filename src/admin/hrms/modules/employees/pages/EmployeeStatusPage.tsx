import { useMemo, useState, type FormEvent } from "react";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Filter,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

type EmployeeStatus = "Active" | "On Leave" | "Suspended" | "Resigned" | "Retired" | "Terminated";

type EmployeeStatusRecord = {
  id: string;
  employeeId: string;
  name: string;
  designation: string;
  department: string;
  status: EmployeeStatus;
  effectiveDate: string;
  lastWorkingDay: string;
  reason: string;
  reference: string;
};

const initialRecords: EmployeeStatusRecord[] = [
  { id: "EMP-1001", employeeId: "EMP-1001", name: "Dr. Ahmed Raza", designation: "Dean, Faculty of Computing", department: "Computer Science", status: "Active", effectiveDate: "2018-08-01", lastWorkingDay: "", reason: "Currently serving.", reference: "APPT/2018/041" },
  { id: "EMP-1002", employeeId: "EMP-1002", name: "Dr. Sana Malik", designation: "Associate Professor", department: "Computer Science", status: "Active", effectiveDate: "2019-02-11", lastWorkingDay: "", reason: "Currently serving.", reference: "APPT/2019/023" },
  { id: "EMP-1003", employeeId: "EMP-1003", name: "Usman Tariq", designation: "Assistant Professor", department: "Computer Science", status: "On Leave", effectiveDate: "2026-10-20", lastWorkingDay: "", reason: "Approved annual leave.", reference: "LEAVE/2026/118" },
  { id: "EMP-1004", employeeId: "EMP-1004", name: "Ayesha Noor", designation: "Lecturer", department: "Computer Science", status: "Active", effectiveDate: "2024-06-01", lastWorkingDay: "", reason: "Probation completed and confirmed.", reference: "CONF/2024/019" },
  { id: "EMP-1005", employeeId: "EMP-1005", name: "Bilal Hassan", designation: "Lab Coordinator", department: "Computer Science", status: "On Leave", effectiveDate: "2026-11-01", lastWorkingDay: "", reason: "Medical leave approved.", reference: "LEAVE/2026/126" },
  { id: "EMP-1006", employeeId: "EMP-1006", name: "Dr. Farah Iqbal", designation: "Dean, Business School", department: "Business Administration", status: "Active", effectiveDate: "2017-09-04", lastWorkingDay: "", reason: "Currently serving.", reference: "APPT/2017/057" },
  { id: "EMP-1007", employeeId: "EMP-1007", name: "Hammad Ali", designation: "Assistant Professor", department: "Business Administration", status: "Suspended", effectiveDate: "2026-10-15", lastWorkingDay: "", reason: "Temporary suspension pending an administrative review.", reference: "HR/2026/044" },
  { id: "EMP-1008", employeeId: "EMP-1008", name: "Mariam Shah", designation: "HR Manager", department: "Human Resources", status: "Resigned", effectiveDate: "2026-08-01", lastWorkingDay: "2026-08-31", reason: "Resignation accepted by the university.", reference: "RES/2026/022" },
  { id: "EMP-1009", employeeId: "EMP-1009", name: "Zain Abbas", designation: "HR Officer", department: "Human Resources", status: "Active", effectiveDate: "2022-03-14", lastWorkingDay: "", reason: "Currently serving.", reference: "APPT/2022/015" },
  { id: "EMP-1010", employeeId: "EMP-1010", name: "Nida Javed", designation: "IT Support Officer", department: "Information Technology", status: "Retired", effectiveDate: "2025-12-31", lastWorkingDay: "2025-12-31", reason: "Retired upon completion of service.", reference: "RET/2025/009" },
];

const statuses: EmployeeStatus[] = ["Active", "On Leave", "Suspended", "Resigned", "Retired", "Terminated"];
const departments = ["All Departments", ...Array.from(new Set(initialRecords.map((item) => item.department)))];

const statusStyles: Record<EmployeeStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "On Leave": "bg-sky-50 text-sky-700 ring-sky-600/20",
  Suspended: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Resigned: "bg-violet-50 text-violet-700 ring-violet-600/20",
  Retired: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Terminated: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const emptyForm = {
  status: "Active" as EmployeeStatus,
  effectiveDate: "",
  lastWorkingDay: "",
  reason: "",
  reference: "",
};

function formatDate(value: string) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export default function EmployeeStatusPage() {
  const [records, setRecords] = useState<EmployeeStatusRecord[]>(initialRecords);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [editing, setEditing] = useState<EmployeeStatusRecord | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => records.filter((record) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [record.name, record.employeeId, record.designation, record.department, record.reference].some((value) => value.toLowerCase().includes(term));
    return matchesSearch
      && (statusFilter === "All Statuses" || record.status === statusFilter)
      && (departmentFilter === "All Departments" || record.department === departmentFilter);
  }), [records, search, statusFilter, departmentFilter]);

  const countByStatus = (status: EmployeeStatus) => records.filter((record) => record.status === status).length;
  const activeCount = countByStatus("Active");
  const leaveCount = countByStatus("On Leave");
  const separatedCount = records.filter((record) => ["Resigned", "Retired", "Terminated"].includes(record.status)).length;
  const attentionCount = countByStatus("Suspended");

  const openStatusEditor = (record: EmployeeStatusRecord) => {
    setEditing(record);
    setForm({
      status: record.status,
      effectiveDate: record.effectiveDate,
      lastWorkingDay: record.lastWorkingDay,
      reason: record.reason === "Currently serving." ? "" : record.reason,
      reference: record.reference,
    });
  };

  const saveStatus = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (["Resigned", "Retired", "Terminated"].includes(form.status) && !form.lastWorkingDay) {
      setNotice("Enter the last working day for a separated employee.");
      return;
    }
    setRecords((current) => current.map((record) => record.id === editing.id ? {
      ...record,
      status: form.status,
      effectiveDate: form.effectiveDate,
      lastWorkingDay: ["Resigned", "Retired", "Terminated"].includes(form.status) ? form.lastWorkingDay : "",
      reason: form.reason.trim() || "No reason provided.",
      reference: form.reference.trim() || "Not provided",
    } : record));
    setEditing(null);
    setNotice("Employee status updated in this demo.");
    window.setTimeout(() => setNotice(""), 3000);
  };

  const exportCsv = () => {
    const rows = [
      ["Employee ID", "Employee Name", "Designation", "Department", "Status", "Effective Date", "Last Working Day", "Reason", "Reference"],
      ...filtered.map((record) => [record.employeeId, record.name, record.designation, record.department, record.status, record.effectiveDate, record.lastWorkingDay, record.reason, record.reference]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "employee-status-register.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500"><Activity size={16} /> Employee Management <span className="text-slate-300">/</span> Employee Records</div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Employee Status</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">Monitor employee service status and maintain a clear record of status changes and separation dates.</p>
          </div>
          <button onClick={exportCsv} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"><Download size={16} /> Export CSV</button>
        </div>

        {notice && <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Active Employees", value: activeCount, helper: "Currently in active service", icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
            { label: "On Leave", value: leaveCount, helper: "Temporarily away from duty", icon: CalendarDays, tone: "bg-sky-50 text-sky-700" },
            { label: "Separated Employees", value: separatedCount, helper: "Resigned, retired, or terminated", icon: UserRound, tone: "bg-violet-50 text-violet-700" },
            { label: "Needs Attention", value: attentionCount, helper: "Suspended status records", icon: AlertCircle, tone: "bg-amber-50 text-amber-700" },
          ].map((stat) => <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{stat.label}</span><span className={`rounded-xl p-2.5 ${stat.tone}`}><stat.icon size={19} /></span></div><p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{stat.value}</p><p className="mt-1 text-xs text-slate-500">{stat.helper}</p></div>)}
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 xl:flex-row xl:items-center xl:justify-between">
            <div><h2 className="font-semibold text-slate-900">Employee status register</h2><p className="mt-1 text-sm text-slate-500">Search and review the current employment status of each employee.</p></div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="relative sm:col-span-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search employee..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-500 sm:w-56" /></div>
              <div className="relative"><Filter size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-8 pr-8 text-sm text-slate-700 outline-none focus:border-sky-500"><option>All Statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /></div>
              <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500"><option>All Departments</option>{departments.filter((item) => item !== "All Departments").map((item) => <option key={item}>{item}</option>)}</select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5 font-semibold">Employee</th><th className="px-4 py-3.5 font-semibold">Department</th><th className="px-4 py-3.5 font-semibold">Current status</th><th className="px-4 py-3.5 font-semibold">Effective date</th><th className="px-4 py-3.5 font-semibold">Last working day</th><th className="px-4 py-3.5 font-semibold">Reference</th><th className="px-5 py-3.5 text-right font-semibold">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((record) => <tr key={record.id} className="transition hover:bg-slate-50/70"><td className="px-5 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700"><UserRound size={16} /></span><span className="min-w-0"><span className="block font-semibold text-slate-800">{record.name}</span><span className="mt-1 block text-xs text-slate-400">{record.employeeId} · {record.designation}</span></span></div></td><td className="px-4 py-4 text-sm text-slate-600">{record.department}</td><td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[record.status]}`}>{record.status}</span></td><td className="px-4 py-4 text-sm text-slate-600">{formatDate(record.effectiveDate)}</td><td className="px-4 py-4 text-sm text-slate-600">{formatDate(record.lastWorkingDay)}</td><td className="px-4 py-4 text-xs font-medium text-slate-500">{record.reference}</td><td className="px-5 py-4 text-right"><button onClick={() => openStatusEditor(record)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700">Update status</button></td></tr>)}
                {filtered.length === 0 && <tr><td colSpan={7} className="px-5 py-14 text-center"><p className="font-semibold text-slate-700">No employees found</p><p className="mt-1 text-sm text-slate-500">Try changing your search or filters.</p></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>Showing {filtered.length} of {records.length} employees</span><span>Employee status sample data</span></div>
        </section>

        <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 sm:p-5"><div className="flex gap-3"><div className="rounded-xl bg-white p-2 text-sky-700 shadow-sm"><ShieldCheck size={19} /></div><div><h3 className="text-sm font-semibold text-slate-800">Status governance</h3><p className="mt-1 text-sm leading-6 text-slate-600">A status change can affect payroll, attendance, access, benefits, and reporting. In a production HRMS, restrict these changes by role and retain an immutable audit trail with supporting documents and approval references.</p></div></div></div>
      </div>

      {editing && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><div className="my-6 w-full max-w-xl rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 className="text-lg font-bold text-slate-900">Update employee status</h2><p className="mt-1 text-sm text-slate-500">{editing.name} · {editing.employeeId}</p></div><button onClick={() => setEditing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={saveStatus} className="space-y-4 p-5 sm:p-6"><label className="block space-y-1.5 text-sm font-medium text-slate-700">New status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as EmployeeStatus })} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-sky-500">{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1.5 text-sm font-medium text-slate-700">Effective date<input required type="date" value={form.effectiveDate} onChange={(event) => setForm({ ...form, effectiveDate: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500" /></label>{["Resigned", "Retired", "Terminated"].includes(form.status) && <label className="space-y-1.5 text-sm font-medium text-slate-700">Last working day<input required type="date" value={form.lastWorkingDay} onChange={(event) => setForm({ ...form, lastWorkingDay: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500" /></label>}<label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">Reference number<input value={form.reference} onChange={(event) => setForm({ ...form, reference: event.target.value })} placeholder="e.g. HR/2026/015" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500" /></label></div><label className="block space-y-1.5 text-sm font-medium text-slate-700">Reason / remarks<textarea required rows={3} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="Explain the reason for this status..." className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500" /></label><div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800"><Clock3 size={16} className="mt-0.5 shrink-0" /> This demo updates the current status only. It does not process approvals, payroll changes, or historical audit records.</div><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800">Save status</button></div></form></div></div>}
    </div>
  );
}
