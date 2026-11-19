import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { facultyMembers } from "../mockData";
import { FacultyPageContainer, FacultyPageHeader } from "../FacultyShared";
import type { FacultyStatus } from "../types";

export default function FacultyFormPage({ mode = "create" }: { mode?: "create" | "edit" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const existing = facultyMembers.find(x => x.id === id) ?? facultyMembers[0];
  const [form, setForm] = useState({ employeeId: mode === "edit" ? existing.employeeId : "", name: mode === "edit" ? existing.name : "", designation: mode === "edit" ? existing.designation : "", academicRank: mode === "edit" ? existing.academicRank : "Lecturer", faculty: mode === "edit" ? existing.faculty : "Faculty of Computing", department: mode === "edit" ? existing.department : "Computer Science", email: mode === "edit" ? existing.email : "", phone: mode === "edit" ? existing.phone : "", specialization: mode === "edit" ? existing.specialization : "", highestQualification: mode === "edit" ? existing.highestQualification : "", status: (mode === "edit" ? existing.status : "Active") as FacultyStatus, joiningDate: mode === "edit" ? existing.joiningDate : "", office: mode === "edit" ? existing.office : "" });
  const [saved, setSaved] = useState(false);
  const update = (key: keyof typeof form, value: string) => setForm(current => ({ ...current, [key]: value }));
  const submit = (event: FormEvent) => { event.preventDefault(); setSaved(true); };
  return <FacultyPageContainer><FacultyPageHeader title={mode === "edit" ? "Edit Faculty Profile" : "Add Faculty Member"} description="Enter the faculty member's employment-linked and academic information." />
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 rounded-xl border border-sky-100 bg-sky-50 p-4 text-sm text-sky-800">Link this academic profile to an existing employee record using the employee ID. This demo does not validate the ID against Employee Management.</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{([
        ["employeeId", "Employee ID"], ["name", "Full name"], ["designation", "Designation"], ["academicRank", "Academic rank"], ["faculty", "Faculty"], ["department", "Department"], ["email", "Email"], ["phone", "Phone"], ["specialization", "Primary specialization"], ["highestQualification", "Highest qualification"], ["joiningDate", "Joining date"], ["office", "Office / room"],
      ] as [keyof typeof form, string][]).map(([key, label]) => <label key={key} className="space-y-1.5 text-sm font-medium text-slate-700">{label}<input required value={form[key]} onChange={e => update(key, e.target.value)} type={key === "joiningDate" ? "date" : key === "email" ? "email" : "text"} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-sky-500" /></label>)}
        <label className="space-y-1.5 text-sm font-medium text-slate-700">Status<select value={form.status} onChange={e => update("status", e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal">{["Active", "On Leave", "Visiting", "Inactive"].map(x => <option key={x}>{x}</option>)}</select></label>
      </div>
      {saved && <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">Demo form validated. Connect this form to the shared store or API to persist changes.</p>}
      <div className="mt-7 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><Link to="/admin/hrms/faculty/faculty-directory" className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-slate-600">Cancel</Link><button type="submit" className="rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white">{mode === "edit" ? "Save Changes" : "Create Faculty Profile"}</button></div>
    </form>
  </FacultyPageContainer>;
}
