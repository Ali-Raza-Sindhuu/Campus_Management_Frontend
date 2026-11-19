import { useMemo, useState } from "react";
import { Download, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { facultyMembers } from "../mockData";
import { FacultyEmptyState, FacultyPageContainer, FacultyPageHeader, FacultyStat, FacultyStatusBadge } from "../FacultyShared";

export default function FacultyDirectoryPage() {
  const [search, setSearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("All Faculties");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const faculties = ["All Faculties", ...new Set(facultyMembers.map((item) => item.faculty))];
  const filtered = useMemo(() => facultyMembers.filter((item) => {
    const term = search.toLowerCase();
    return (!term || [item.name, item.employeeId, item.department, item.specialization].some((v) => v.toLowerCase().includes(term)))
      && (facultyFilter === "All Faculties" || item.faculty === facultyFilter)
      && (statusFilter === "All Statuses" || item.status === statusFilter);
  }), [search, facultyFilter, statusFilter]);
  const exportCsv = () => {
    const rows = [["Faculty ID", "Employee ID", "Name", "Rank", "Faculty", "Department", "Email", "Status"], ...filtered.map((x) => [x.id, x.employeeId, x.name, x.academicRank, x.faculty, x.department, x.email, x.status])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "faculty-directory.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return <FacultyPageContainer>
    <FacultyPageHeader title="Faculty Directory" description="Browse academic staff and review faculty distribution across departments." actions={<><button onClick={exportCsv} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"><Download size={15} className="mr-2 inline" />Export CSV</button><Link to="/admin/hrms/faculty/faculty-form" className="rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={15} className="mr-2 inline" />Add Faculty</Link></>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><FacultyStat label="Faculty Members" value={facultyMembers.length} helper="Academic staff records" /><FacultyStat label="Active Faculty" value={facultyMembers.filter(x => x.status === "Active").length} helper="Currently active" /><FacultyStat label="Senior Academic Ranks" value={facultyMembers.filter(x => ["Professor", "Associate Professor"].includes(x.academicRank)).length} helper="Professor and associate professor" /><FacultyStat label="Departments" value={new Set(facultyMembers.map(x => x.department)).size} helper="Represented in this directory" /></div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row"><div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, employee ID, department..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-500" /></div><select value={facultyFilter} onChange={e => setFacultyFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">{faculties.map(x => <option key={x}>{x}</option>)}</select><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"><option>All Statuses</option><option>Active</option><option>On Leave</option><option>Visiting</option><option>Inactive</option></select></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Faculty member", "Academic rank", "Department", "Specialization", "Status", ""].map(x => <th key={x} className="px-5 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(x => <tr key={x.id} className="hover:bg-slate-50"><td className="px-5 py-4"><p className="font-semibold text-slate-800">{x.name}</p><p className="mt-1 text-xs text-slate-400">{x.employeeId} · {x.id}</p></td><td className="px-5 py-4 text-sm text-slate-600">{x.academicRank}</td><td className="px-5 py-4 text-sm text-slate-600">{x.department}<p className="text-xs text-slate-400">{x.faculty}</p></td><td className="px-5 py-4 text-sm text-slate-600">{x.specialization}</td><td className="px-5 py-4"><FacultyStatusBadge status={x.status} /></td><td className="px-5 py-4 text-right"><Link to={`/admin/hrms/faculty/faculty-profile/${x.id}`} className="text-sm font-semibold text-sky-700">View profile</Link></td></tr>)}</tbody></table>{filtered.length === 0 && <FacultyEmptyState message="No faculty members match these filters." />}</div>
      <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">Showing {filtered.length} of {facultyMembers.length} faculty members · Demonstration data</div>
    </section>
  </FacultyPageContainer>;
}
