import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Network,
  Pencil,
  Plus,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

type EmployeeNode = {
  id: string;
  name: string;
  title: string;
  department: string;
  email: string;
  managerId: string | null;
  status: "Active" | "On Leave";
};

const initialEmployees: EmployeeNode[] = [
  { id: temporaryHrmsIdentityFor("DEAN").employeeId, name: temporaryHrmsIdentityFor("DEAN").fullName, title: temporaryHrmsIdentityFor("DEAN").responsibility, department: temporaryHrmsIdentityFor("DEAN").departmentName, email: temporaryHrmsIdentityFor("DEAN").email, managerId: null, status: "Active" },
  { id: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").employeeId, name: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").fullName, title: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").responsibility, department: "Computer Science", email: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").email, managerId: temporaryHrmsIdentityFor("DEAN").employeeId, status: "Active" },
  { id: "EMP-1002", name: "Dr. Sana Malik", title: "Associate Professor", department: "Computer Science", email: "sana.malik@university.edu", managerId: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").employeeId, status: "Active" },
  { id: "EMP-1003", name: "Usman Tariq", title: "Assistant Professor", department: "Computer Science", email: "usman.tariq@university.edu", managerId: "EMP-1002", status: "Active" },
  { id: "EMP-1004", name: "Ayesha Noor", title: "Lecturer", department: "Computer Science", email: "ayesha.noor@university.edu", managerId: "EMP-1002", status: "Active" },
  { id: "EMP-1005", name: "Bilal Hassan", title: "Lab Coordinator", department: "Computer Science", email: "bilal.hassan@university.edu", managerId: temporaryHrmsIdentityFor("DEPARTMENT_HEAD").employeeId, status: "On Leave" },
  { id: "EMP-1006", name: "Dr. Farah Iqbal", title: "Dean, Business School", department: "Business Administration", email: "farah.iqbal@university.edu", managerId: null, status: "Active" },
  { id: "EMP-1007", name: "Hammad Ali", title: "Assistant Professor", department: "Business Administration", email: "hammad.ali@university.edu", managerId: "EMP-1006", status: "Active" },
  { id: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, name: temporaryHrmsIdentityFor("HR_MANAGER").fullName, title: temporaryHrmsIdentityFor("HR_MANAGER").responsibility, department: temporaryHrmsIdentityFor("HR_MANAGER").departmentName, email: temporaryHrmsIdentityFor("HR_MANAGER").email, managerId: null, status: "Active" },
  { id: "EMP-1009", name: "Zain Abbas", title: "HR Officer", department: "Central HR", email: "zain.abbas@university.edu", managerId: temporaryHrmsIdentityFor("HR_MANAGER").employeeId, status: "Active" },
  { id: "EMP-1010", name: "Nida Javed", title: "IT Support Officer", department: "Information Technology", email: "nida.javed@university.edu", managerId: null, status: "Active" },
];

const departments = ["All Departments", ...Array.from(new Set(initialEmployees.map((employee) => employee.department)))];

function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <div className={`flex shrink-0 items-center justify-center rounded-full bg-sky-100 font-bold text-sky-800 ${large ? "h-12 w-12 text-sm" : "h-9 w-9 text-xs"}`}>{initials}</div>;
}

export default function ReportingHierarchyPage() {
  const [employees, setEmployees] = useState<EmployeeNode[]>(initialEmployees);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All Departments");
  const [selectedId, setSelectedId] = useState(temporaryHrmsIdentityFor("DEAN").employeeId);
  const [editing, setEditing] = useState<EmployeeNode | null>(null);
  const [managerId, setManagerId] = useState("");
  const [notice, setNotice] = useState("");

  const roots = useMemo(() => employees.filter((employee) => employee.managerId === null), [employees]);
  const selected = employees.find((employee) => employee.id === selectedId) ?? employees[0];

  const getChildren = (id: string) => employees.filter((employee) => employee.managerId === id);

  const visibleEmployees = useMemo(() => employees.filter((employee) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [employee.name, employee.title, employee.id, employee.department].some((value) => value.toLowerCase().includes(term));
    return matchesSearch && (department === "All Departments" || employee.department === department);
  }), [employees, search, department]);

  const openEdit = (employee: EmployeeNode) => {
    setEditing(employee);
    setManagerId(employee.managerId ?? "");
  };

  const saveManager = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (managerId === editing.id) {
      setNotice("An employee cannot report to themselves.");
      return;
    }
    const manager = employees.find((employee) => employee.id === managerId);
    if (manager && manager.department !== editing.department && !manager.title.toLowerCase().includes("dean")) {
      setNotice("Choose a manager from the same department in this demo.");
      return;
    }
    const descendants = new Set<string>();
    const collect = (id: string) => {
      employees.filter((employee) => employee.managerId === id).forEach((child) => {
        descendants.add(child.id);
        collect(child.id);
      });
    };
    collect(editing.id);
    if (managerId && descendants.has(managerId)) {
      setNotice("This change would create a reporting cycle. Choose another manager.");
      return;
    }
    setEmployees((current) => current.map((employee) => employee.id === editing.id ? { ...employee, managerId: managerId || null } : employee));
    setSelectedId(editing.id);
    setEditing(null);
    setNotice("Reporting relationship updated.");
    window.setTimeout(() => setNotice(""), 3000);
  };

  const renderNode = (employee: EmployeeNode, depth = 0, visited = new Set<string>()): JSX.Element | null => {
    if (visited.has(employee.id)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(employee.id);
    const children = getChildren(employee.id);
    return (
      <div key={employee.id} className="min-w-0">
        <div className={`group flex min-w-[260px] items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm transition hover:border-sky-300 hover:shadow-md ${selectedId === employee.id ? "border-sky-400 ring-2 ring-sky-100" : "border-slate-200"}`} style={{ marginLeft: depth ? 0 : 0 }}>
          <button onClick={() => setSelectedId(employee.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <Avatar name={employee.name} />
            <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{employee.name}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{employee.title}</span><span className="mt-1 block text-[11px] text-slate-400">{employee.id}</span></span>
          </button>
          <button onClick={() => openEdit(employee)} aria-label={`Edit manager for ${employee.name}`} className="rounded-lg p-2 text-slate-400 opacity-100 transition hover:bg-slate-100 hover:text-sky-700 sm:opacity-0 sm:group-hover:opacity-100"><Pencil size={15} /></button>
        </div>
        {children.length > 0 && <div className="ml-5 mt-3 space-y-3 border-l-2 border-slate-200 pl-4 sm:ml-7 sm:pl-6">{children.map((child) => renderNode(child, depth + 1, nextVisited))}</div>}
      </div>
    );
  };

  const selectedManager = selected?.managerId ? employees.find((employee) => employee.id === selected.managerId) : null;
  const selectedReports = selected ? getChildren(selected.id) : [];

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500"><GitBranch size={16} /> Employee Management <span className="text-slate-300">/</span> Organization Setup</div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Reporting Hierarchy</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">Explore the university reporting structure and manage who reports to whom.</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm"><Users size={17} className="text-sky-700" /><span>{employees.length} employees in demo</span></div>
        </div>

        {notice && <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-sm text-slate-500"><span>Total employees</span><Users size={18} className="text-sky-700" /></div><p className="mt-3 text-3xl font-bold text-slate-900">{employees.length}</p><p className="mt-1 text-xs text-slate-500">Included in this hierarchy</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-sm text-slate-500"><span>Top-level managers</span><Network size={18} className="text-violet-700" /></div><p className="mt-3 text-3xl font-bold text-slate-900">{roots.length}</p><p className="mt-1 text-xs text-slate-500">Employees without a manager</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-sm text-slate-500"><span>Direct reports</span><UserRound size={18} className="text-emerald-700" /></div><p className="mt-3 text-3xl font-bold text-slate-900">{employees.filter((employee) => employee.managerId).length}</p><p className="mt-1 text-xs text-slate-500">Employees assigned to a manager</p></div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div><h2 className="font-semibold text-slate-900">Organization chart</h2><p className="mt-1 text-sm text-slate-500">Select an employee to inspect their reporting line.</p></div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an employee..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-500 sm:w-56" /></div>
                <div className="relative"><select value={department} onChange={(event) => setDepartment(event.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-9 text-sm outline-none focus:border-sky-500 sm:w-52">{departments.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" /></div>
              </div>
            </div>
            <div className="overflow-x-auto p-5 sm:p-6">
              {search || department !== "All Departments" ? (
                <div className="space-y-2">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Matching employees ({visibleEmployees.length})</p>
                  {visibleEmployees.map((employee) => <div key={employee.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><button onClick={() => setSelectedId(employee.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><Avatar name={employee.name} /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{employee.name}</span><span className="block truncate text-xs text-slate-500">{employee.title} · {employee.department}</span></span></button><button onClick={() => openEdit(employee)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Edit manager</button></div>)}
                  {visibleEmployees.length === 0 && <p className="py-10 text-center text-sm text-slate-500">No matching employees found.</p>}
                </div>
              ) : (
                <div className="min-w-[300px] space-y-5">
                  {roots.map((root) => <div key={root.id} className="space-y-3"><div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><Network size={14} /> Reporting unit</div>{renderNode(root)}</div>)}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 px-5 py-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-200" /> Employee</span><span className="inline-flex items-center gap-1.5"><ArrowDown size={13} /> Reports to relationship</span><span>Use the pencil icon to change a manager</span></div>
          </section>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-slate-900">Employee reporting details</h2>
            {selected ? <><div className="mt-5 flex items-center gap-3"><Avatar name={selected.name} large /><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{selected.name}</p><p className="truncate text-xs text-slate-500">{selected.id}</p></div></div><div className="mt-5 space-y-3 border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-400">Designation</p><p className="mt-1 text-sm font-medium text-slate-800">{selected.title}</p></div><div><p className="text-xs text-slate-400">Department</p><p className="mt-1 text-sm font-medium text-slate-800">{selected.department}</p></div><div><p className="text-xs text-slate-400">Email</p><p className="mt-1 break-all text-sm font-medium text-slate-800">{selected.email}</p></div><div><p className="text-xs text-slate-400">Status</p><span className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${selected.status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{selected.status}</span></div></div><div className="mt-5 rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Reports to</p>{selectedManager ? <button onClick={() => setSelectedId(selectedManager.id)} className="mt-2 flex w-full items-center gap-2 text-left"><Avatar name={selectedManager.name} /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-800">{selectedManager.name}</span><span className="block truncate text-xs text-slate-500">{selectedManager.title}</span></span><ChevronRight size={16} className="ml-auto text-slate-400" /></button> : <p className="mt-2 text-sm font-medium text-slate-700">Top-level / no manager assigned</p>}</div><div className="mt-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Direct reports ({selectedReports.length})</p>{selectedReports.length ? <div className="mt-2 space-y-2">{selectedReports.map((report) => <button key={report.id} onClick={() => setSelectedId(report.id)} className="flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-slate-50"><Avatar name={report.name} /><span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{report.name}</span><span className="block truncate text-xs text-slate-500">{report.title}</span></span><ChevronRight size={15} className="ml-auto text-slate-400" /></button>)}</div> : <p className="mt-2 text-sm text-slate-500">No direct reports assigned.</p>}</div><button onClick={() => openEdit(selected)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"><Pencil size={15} /> Change reporting manager</button></> : <p className="mt-4 text-sm text-slate-500">Select an employee to see their reporting details.</p>}
          </aside>
        </div>
        <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4"><p className="text-sm font-semibold text-amber-900">Demo rule</p><p className="mt-1 text-sm leading-6 text-amber-800">This sample keeps reporting relationships within the same department and prevents circular reporting chains. Real university structures may require cross-department reporting and multiple approval roles.</p></div>
      </div>

      {editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><h2 className="text-lg font-bold text-slate-900">Change reporting manager</h2><p className="mt-1 text-sm text-slate-500">{editing.name}</p></div><button onClick={() => setEditing(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={saveManager} className="mt-5 space-y-4"><label className="block space-y-1.5 text-sm font-medium text-slate-700">Reports to<select value={managerId} onChange={(event) => setManagerId(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-sky-500"><option value="">No manager (top-level)</option>{employees.filter((employee) => employee.id !== editing.id && employee.department === editing.department).map((employee) => <option key={employee.id} value={employee.id}>{employee.name} · {employee.title}</option>)}</select></label><p className="text-xs leading-5 text-slate-500">For this demo, select a manager from the same department. Circular reporting relationships are blocked.</p><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button><button type="submit" className="rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"><Plus size={15} className="mr-1 inline" /> Save relationship</button></div></form></div></div>}
    </div>
  );
}
