import { useMemo, useState } from "react";
import { BookOpen, Plus, Search, Users, X, CheckCircle2, AlertCircle, ArrowDownCircle } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { addOffering, changeRegistrationStatus, createRegistration, type SISOffering, type SISRegistration } from "@/apps/campus-erp/store/sisEnrollmentSlice";
import { canPerformAdminAction, getActiveAdminRole } from "@/admin/access/adminAccess";

const field = "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const makeId = () => `SIS-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,8)}`}`;

export function SISEnrollmentPage() {
  const dispatch = useAppDispatch();
  const students = useAppSelector((state) => state.sisRecords.records);
  const courses = useAppSelector((state) => state.erp.courses);
  const sessions = useAppSelector((state) => state.academicSessions.list);
  const offerings = useAppSelector((state) => state.sisEnrollment.offerings);
  const registrations = useAppSelector((state) => state.sisEnrollment.registrations);
  const role = getActiveAdminRole();
  const canCreate = canPerformAdminAction("/admin/sis/enrollment", "create", role);
  const canEdit = canPerformAdminAction("/admin/sis/enrollment", "edit", role);
  const [tab, setTab] = useState<"registrations" | "offerings">("registrations");
  const [query, setQuery] = useState("");
  const [sessionFilter, setSessionFilter] = useState("All");
  const [studentId, setStudentId] = useState("");
  const [offeringId, setOfferingId] = useState("");
  const [showOfferingForm, setShowOfferingForm] = useState(false);
  const [offeringForm, setOfferingForm] = useState({ sessionId: "", courseCode: "", sectionCode: "", capacity: "40" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const activeStudents = students.filter((student) => student.status === "Active");
  const filteredRegistrations = useMemo(() => registrations.filter((row) => {
    const student = students.find((item) => item.id === row.studentId);
    const haystack = `${student?.fullName ?? ""} ${student?.studentNumber ?? ""} ${row.courseCode} ${row.sectionCode}`.toLowerCase();
    return (sessionFilter === "All" || row.sessionId === sessionFilter) && haystack.includes(query.toLowerCase());
  }), [registrations, students, sessionFilter, query]);
  const openOfferings = offerings.filter((item) => item.status === "Open" && (sessionFilter === "All" || item.sessionId === sessionFilter));
  const selectedOffering = offerings.find((item) => item.id === offeringId);
  const selectedCourse = courses.find((item) => item.code === selectedOffering?.courseCode);
  const activeCount = selectedOffering ? registrations.filter((row) => row.offeringId === selectedOffering.id && row.status === "Registered").length : 0;
  const completedCodes = registrations.filter((row) => row.studentId === studentId && row.status === "Completed").map((row) => row.courseCode);

  const saveOffering = () => {
    const capacity = Number(offeringForm.capacity);
    if (!canCreate) { setError("You do not have permission to create course offerings."); return; }
    if (!offeringForm.sessionId || !offeringForm.courseCode || !offeringForm.sectionCode.trim()) { setError("Select an academic session and course, and enter a section code."); return; }
    if (!Number.isInteger(capacity) || capacity < 1) { setError("Section capacity must be a positive whole number."); return; }
    const duplicate = offerings.some((row) => row.sessionId === offeringForm.sessionId && row.courseCode === offeringForm.courseCode && row.sectionCode.toLowerCase() === offeringForm.sectionCode.trim().toLowerCase());
    if (duplicate) { setError("This course section already exists for the selected session."); return; }
    const item: SISOffering = { id: makeId(), sessionId: offeringForm.sessionId, courseCode: offeringForm.courseCode, sectionCode: offeringForm.sectionCode.trim().toUpperCase(), capacity, status: "Open", createdAt: new Date().toISOString() };
    dispatch(addOffering(item));
    setShowOfferingForm(false);
    setOfferingForm({ sessionId: "", courseCode: "", sectionCode: "", capacity: "40" });
    setError("");
    setNotice("Course section offering created.");
  };

  const registerStudent = () => {
    if (!canCreate) { setError("You do not have permission to register students."); return; }
    const student = activeStudents.find((row) => row.id === studentId);
    const offering = offerings.find((row) => row.id === offeringId);
    const course = courses.find((row) => row.code === offering?.courseCode);
    if (!student || !offering || !course || offering.status !== "Open") { setError("Select an active student and an open course section."); return; }
    const duplicate = registrations.some((row) => row.studentId === student.id && row.sessionId === offering.sessionId && row.courseCode === offering.courseCode && ["Registered", "Waitlisted"].includes(row.status));
    if (duplicate) { setError("This student already has an active registration for this course in the selected session."); return; }
    const missingPrerequisites = course.prereqs.filter((code) => !completedCodes.includes(code));
    if (missingPrerequisites.length) { setError(`Prerequisites not completed: ${missingPrerequisites.join(", ")}.`); return; }
    const enrolled = registrations.filter((row) => row.offeringId === offering.id && row.status === "Registered").length;
    const status: SISRegistration["status"] = enrolled >= offering.capacity ? "Waitlisted" : "Registered";
    const now = new Date().toISOString();
    dispatch(createRegistration({ id: makeId(), studentId: student.id, offeringId: offering.id, sessionId: offering.sessionId, courseCode: course.code, sectionCode: offering.sectionCode, credits: Number(course.theory || 0) + Number(course.lab || 0), status, createdAt: now, updatedAt: now, history: [{ status, at: now, note: status === "Waitlisted" ? "Section capacity reached; added to waitlist" : "Registered by administrator" }] }));
    setNotice(status === "Waitlisted" ? "Section is full. Student added to the waitlist." : "Student registered successfully.");
    setError("");
  };

  const updateStatus = (row: SISRegistration, status: SISRegistration["status"]) => {
    if (!canEdit) { setError("You do not have permission to update registrations."); return; }
    dispatch(changeRegistrationStatus({ id: row.id, status, note: status === "Dropped" ? "Dropped by administrator" : "Updated by administrator" }));
    if (status === "Dropped") {
      const waiting = registrations.filter((item) => item.offeringId === row.offeringId && item.status === "Waitlisted").sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
      if (waiting) dispatch(changeRegistrationStatus({ id: waiting.id, status: "Registered", note: "Promoted from waitlist after a seat became available" }));
    }
    setNotice(`Registration status changed to ${status}.`);
    setError("");
  };

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Student Information System</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Enrollment & Registration</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">Manage course offerings, student registrations, prerequisites, section capacity and add/drop actions.</p></div>
      <button onClick={() => { setShowOfferingForm(true); setError(""); }} disabled={!canCreate} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"><Plus className="size-4"/> Create course section</button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Active students" value={activeStudents.length}/>
      <Metric label="Course sections" value={offerings.length}/>
      <Metric label="Registered seats" value={registrations.filter((row) => row.status === "Registered").length}/>
      <Metric label="Waitlisted" value={registrations.filter((row) => row.status === "Waitlisted").length}/>
    </div>
    {(notice || error) && <div className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${error ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error ? <AlertCircle className="mt-0.5 size-4"/> : <CheckCircle2 className="mt-0.5 size-4"/>}<span>{error || notice}</span><button className="ml-auto" onClick={() => { setError(""); setNotice(""); }}><X className="size-4"/></button></div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-xl bg-slate-100 p-1"><button onClick={() => setTab("registrations")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${tab === "registrations" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>Student registrations</button><button onClick={() => setTab("offerings")} className={`rounded-lg px-3 py-2 text-xs font-semibold ${tab === "offerings" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}>Course sections</button></div>
        <div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400"/><input className={`${field} pl-9 sm:w-64`} placeholder="Search student, number or course" value={query} onChange={(event) => setQuery(event.target.value)}/></div><select className={field} value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)}><option value="All">All sessions</option>{sessions.map((session) => <option key={session.id} value={session.id}>{`${session.season} ${session.year}`}</option>)}</select></div>
      </div>
      {tab === "registrations" ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><tr>{["Student","Student number","Course","Section","Session","Credits","Status","Action"].map((label) => <th key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{filteredRegistrations.map((row) => { const student = students.find((item) => item.id === row.studentId); return <tr key={row.id} className="hover:bg-slate-50"><td className="px-3 py-3 font-medium text-slate-800">{student?.fullName ?? "Unknown student"}</td><td className="px-3 py-3 text-slate-500">{student?.studentNumber ?? "—"}</td><td className="px-3 py-3 font-semibold">{row.courseCode}</td><td className="px-3 py-3">{row.sectionCode}</td><td className="px-3 py-3 text-xs">{sessions.find((item) => item.id === row.sessionId) ? `${sessions.find((item) => item.id === row.sessionId)?.season} ${sessions.find((item) => item.id === row.sessionId)?.year}` : row.sessionId}</td><td className="px-3 py-3">{row.credits}</td><td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold">{row.status}</span></td><td className="px-3 py-3">{row.status === "Registered" && <button disabled={!canEdit} onClick={() => updateStatus(row, "Dropped")} className="text-xs font-semibold text-rose-600 disabled:opacity-40">Drop course</button>}{row.status === "Waitlisted" && <button disabled={!canEdit} onClick={() => updateStatus(row, "Dropped")} className="text-xs font-semibold text-rose-600 disabled:opacity-40">Remove</button>}</td></tr>; })}{filteredRegistrations.length === 0 && <tr><td colSpan={8} className="px-3 py-12 text-center text-sm text-slate-400"><BookOpen className="mx-auto mb-2 size-7"/>No registrations found.</td></tr>}</tbody></table></div> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b border-slate-100 text-xs uppercase text-slate-400"><tr>{["Course","Section","Session","Capacity","Enrolled","Available","Status"].map((label) => <th key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{offerings.filter((row) => (sessionFilter === "All" || row.sessionId === sessionFilter) && `${row.courseCode} ${row.sectionCode}`.toLowerCase().includes(query.toLowerCase())).map((row) => { const count = registrations.filter((item) => item.offeringId === row.id && item.status === "Registered").length; return <tr key={row.id}><td className="px-3 py-3 font-semibold">{row.courseCode} · {courses.find((item) => item.code === row.courseCode)?.title}</td><td className="px-3 py-3">{row.sectionCode}</td><td className="px-3 py-3">{sessions.find((item) => item.id === row.sessionId) ? `${sessions.find((item) => item.id === row.sessionId)?.season} ${sessions.find((item) => item.id === row.sessionId)?.year}` : row.sessionId}</td><td className="px-3 py-3">{row.capacity}</td><td className="px-3 py-3">{count}</td><td className="px-3 py-3">{Math.max(0, row.capacity - count)}</td><td className="px-3 py-3">{row.status}</td></tr>; })}{offerings.length === 0 && <tr><td colSpan={7} className="px-3 py-12 text-center text-slate-400">No course sections have been created.</td></tr>}</tbody></table></div>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center gap-2"><Users className="size-4 text-emerald-700"/><h2 className="font-semibold text-slate-900">Register a student</h2></div><div className="grid gap-3 md:grid-cols-3"><label className="text-xs font-semibold text-slate-600">Active student<select className={field} value={studentId} onChange={(event) => setStudentId(event.target.value)}><option value="">Select student</option>{activeStudents.map((student) => <option key={student.id} value={student.id}>{student.studentNumber} · {student.fullName}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Open course section<select className={field} value={offeringId} onChange={(event) => setOfferingId(event.target.value)}><option value="">Select section</option>{openOfferings.map((offering) => <option key={offering.id} value={offering.id}>{offering.courseCode} · {offering.sectionCode} · {sessions.find((item) => item.id === offering.sessionId) ? `${sessions.find((item) => item.id === offering.sessionId)?.season} ${sessions.find((item) => item.id === offering.sessionId)?.year}` : offering.sessionId}</option>)}</select></label><div className="flex items-end"><button onClick={registerStudent} disabled={!canCreate || !studentId || !offeringId} className="h-10 w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Register student</button></div></div>{selectedOffering && <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><p><strong>{selectedCourse?.title}</strong> · {selectedCourse?.theory ?? 0} theory + {selectedCourse?.lab ?? 0} lab credits</p><p className="mt-1">Prerequisites: {selectedCourse?.prereqs.length ? selectedCourse.prereqs.join(", ") : "None configured"} · Seats remaining: {Math.max(0, selectedOffering.capacity - activeCount)}</p></div>}</section>
    {showOfferingForm && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-4"><section role="dialog" aria-modal="true" aria-label="Create course section" className="w-full max-w-xl rounded-t-2xl bg-white p-5 sm:rounded-2xl"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-900">Create course section</h2><button onClick={() => setShowOfferingForm(false)}><X className="size-5"/></button></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Academic session<select className={field} value={offeringForm.sessionId} onChange={(event) => setOfferingForm({ ...offeringForm, sessionId: event.target.value })}><option value="">Select session</option>{sessions.map((session) => <option key={session.id} value={session.id}>{`${session.season} ${session.year}`}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Course<select className={field} value={offeringForm.courseCode} onChange={(event) => setOfferingForm({ ...offeringForm, courseCode: event.target.value })}><option value="">Select course</option>{courses.map((course) => <option key={course.code} value={course.code}>{course.code} · {course.title}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Section code<input className={field} value={offeringForm.sectionCode} onChange={(event) => setOfferingForm({ ...offeringForm, sectionCode: event.target.value })} placeholder="e.g. A1"/></label><label className="text-xs font-semibold text-slate-600">Seat capacity<input type="number" min="1" step="1" className={field} value={offeringForm.capacity} onChange={(event) => setOfferingForm({ ...offeringForm, capacity: event.target.value })}/></label></div><div className="mt-5 flex justify-end gap-2"><button onClick={() => setShowOfferingForm(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button><button onClick={saveOffering} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Create section</button></div></section></div>}
  </div>;
}

function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{value}</p></div>; }
