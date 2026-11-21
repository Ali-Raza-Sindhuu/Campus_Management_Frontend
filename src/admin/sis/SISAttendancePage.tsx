import { useMemo, useState } from "react";
import { AlertCircle, CalendarCheck, CheckCircle2, ClipboardList, Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { saveAttendance, setMinimumAttendancePercent, type SISAttendanceStatus } from "@/apps/campus-erp/store/sisAttendanceSlice";
import { canPerformAdminAction, getActiveAdminRole } from "@/admin/access/adminAccess";

const field = "h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const makeId = () => `ATT-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
const today = () => new Date().toLocaleDateString("en-CA");

export function SISAttendancePage() {
  const dispatch = useAppDispatch();
  const students = useAppSelector((state) => state.sisRecords.records);
  const registrations = useAppSelector((state) => state.sisEnrollment.registrations);
  const attendance = useAppSelector((state) => state.sisAttendance.records);
  const threshold = useAppSelector((state) => state.sisAttendance.minimumAttendancePercent);
  const role = getActiveAdminRole();
  const canEdit = canPerformAdminAction("/admin/sis/attendance", "edit", role);
  const [registrationId, setRegistrationId] = useState("");
  const [date, setDate] = useState(today());
  const [status, setStatus] = useState<SISAttendanceStatus>("Present");
  const [note, setNote] = useState("");
  const [thresholdInput, setThresholdInput] = useState(threshold === null ? "" : String(threshold));
  const [query, setQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const activeRegistrations = registrations.filter((item) => ["Registered", "Completed", "Failed"].includes(item.status));
  const summaries = useMemo(() => activeRegistrations.map((registration) => {
    const student = students.find((item) => item.id === registration.studentId);
    const rows = attendance.filter((item) => item.registrationId === registration.id);
    const counted = rows.filter((item) => item.status !== "Excused");
    const attended = counted.filter((item) => item.status === "Present" || item.status === "Late").length;
    const percentage = counted.length ? attended / counted.length * 100 : null;
    return { registration, student, rows, counted: counted.length, attended, percentage, belowThreshold: threshold !== null && percentage !== null && percentage < threshold };
  }), [activeRegistrations, students, attendance, threshold]);

  const courses = [...new Set(activeRegistrations.map((item) => item.courseCode))].sort();
  const visible = summaries.filter((item) => {
    const matchesCourse = courseFilter === "All" || item.registration.courseCode === courseFilter;
    const matchesQuery = `${item.student?.fullName ?? ""} ${item.student?.studentNumber ?? ""} ${item.registration.courseCode} ${item.registration.sectionCode}`.toLowerCase().includes(query.toLowerCase());
    return matchesCourse && matchesQuery;
  });
  const totalSessions = attendance.length;
  const presentCount = attendance.filter((item) => item.status === "Present" || item.status === "Late").length;
  const absentCount = attendance.filter((item) => item.status === "Absent").length;
  const lowCount = summaries.filter((item) => item.belowThreshold).length;

  const record = () => {
    const registration = activeRegistrations.find((item) => item.id === registrationId);
    if (!canEdit) { setError("You do not have permission to record attendance."); return; }
    if (!registration || !date) { setError("Select a course registration and attendance date."); return; }
    const duplicate = attendance.find((item) => item.registrationId === registration.id && item.date === date);
    dispatch(saveAttendance({
      id: duplicate?.id ?? makeId(),
      registrationId: registration.id,
      studentId: registration.studentId,
      offeringId: registration.offeringId,
      sessionId: registration.sessionId,
      courseCode: registration.courseCode,
      sectionCode: registration.sectionCode,
      date,
      status,
      note: note.trim(),
      recordedAt: duplicate?.recordedAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
    setMessage(duplicate ? "Attendance record corrected." : "Attendance recorded.");
    setError("");
    setNote("");
  };

  const saveThreshold = () => {
    if (!canEdit) { setError("You do not have permission to change attendance policy."); return; }
    if (thresholdInput.trim() === "") { dispatch(setMinimumAttendancePercent(null)); setMessage("Attendance threshold cleared. No low-attendance alerts will be calculated."); setError(""); return; }
    const value = Number(thresholdInput);
    if (!Number.isFinite(value) || value < 0 || value > 100) { setError("Enter a threshold between 0 and 100."); return; }
    dispatch(setMinimumAttendancePercent(value));
    setMessage(`Low-attendance threshold set to ${value}%.`);
    setError("");
  };

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Student Information System</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Student Attendance</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">Record course-level attendance, correct daily entries, and identify students below the configured attendance threshold.</p></div><span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Phase 11 · Attendance</span></div>
    {(message || error) && <div className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${error ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error ? <AlertCircle className="size-4"/> : <CheckCircle2 className="size-4"/>}<span>{error || message}</span><button className="ml-auto" onClick={() => { setError(""); setMessage(""); }}>Dismiss</button></div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Attendance entries" value={totalSessions}/><Metric label="Present / late" value={presentCount}/><Metric label="Absent" value={absentCount}/><Metric label="Below threshold" value={threshold === null ? "Not configured" : lowCount}/></div>
    <div className="grid gap-4 xl:grid-cols-[1.1fr_.9fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><CalendarCheck className="size-5 text-emerald-700"/><div><h2 className="font-semibold text-slate-900">Record attendance</h2><p className="text-xs text-slate-500">One attendance entry per student, course registration and date.</p></div></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600 sm:col-span-2">Student course registration<select className={`${field} mt-1 w-full`} value={registrationId} onChange={(event) => setRegistrationId(event.target.value)}><option value="">Select student and course</option>{activeRegistrations.map((item) => { const student = students.find((row) => row.id === item.studentId); return <option key={item.id} value={item.id}>{student?.fullName ?? "Unknown student"} · {student?.studentNumber ?? "No ID"} · {item.courseCode} / {item.sectionCode}</option>; })}</select></label>
          <label className="text-xs font-semibold text-slate-600">Attendance date<input type="date" className={`${field} mt-1 w-full`} value={date} onChange={(event) => setDate(event.target.value)}/></label>
          <label className="text-xs font-semibold text-slate-600">Status<select className={`${field} mt-1 w-full`} value={status} onChange={(event) => setStatus(event.target.value as SISAttendanceStatus)}>{["Present","Absent","Late","Excused"].map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Note (optional)<input className={`${field} mt-1 w-full`} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Reason, correction reference, or context"/></label>
        </div><button disabled={!canEdit || !activeRegistrations.length} onClick={record} className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40">Save attendance</button>
        {!activeRegistrations.length && <p className="mt-2 text-xs text-amber-700">No registered course enrollments are available. Create course registrations before recording attendance.</p>}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><ClipboardList className="size-5 text-emerald-700"/><div><h2 className="font-semibold text-slate-900">Attendance policy</h2><p className="text-xs text-slate-500">Set the institution-approved minimum attendance percentage.</p></div></div>
        <label className="mt-5 block text-xs font-semibold text-slate-600">Minimum attendance (%)<input type="number" min="0" max="100" step="0.1" className={`${field} mt-1 w-full`} placeholder="Not configured" value={thresholdInput} onChange={(event) => setThresholdInput(event.target.value)}/></label>
        <button disabled={!canEdit} onClick={saveThreshold} className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 disabled:opacity-40">Save threshold</button>
        <p className="mt-3 text-xs leading-5 text-slate-500">{threshold === null ? "No threshold is configured. Low-attendance alerts are disabled until an authorized administrator enters the university policy." : `Current configured threshold: ${threshold}%. Excused entries are excluded from the attendance denominator; Present and Late count as attended.`}</p>
      </section>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="font-semibold text-slate-900">Course attendance overview</h2><p className="mt-1 text-xs text-slate-500">Attendance percentage = (Present + Late) / (Present + Absent + Late). Excused entries are excluded.</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400"/><input className={`${field} pl-9 sm:w-56`} placeholder="Search student or course" value={query} onChange={(event) => setQuery(event.target.value)}/></div><select className={field} value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)}><option>All</option>{courses.map((course) => <option key={course}>{course}</option>)}</select></div></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><tr>{["Student","Student number","Course / Section","Sessions","Present / Late","Attendance","Alert"].map((label) => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visible.map((item) => <tr key={item.registration.id}><td className="px-3 py-3 font-semibold text-slate-800">{item.student?.fullName ?? "Unknown student"}</td><td className="px-3 py-3">{item.student?.studentNumber ?? "—"}</td><td className="px-3 py-3">{item.registration.courseCode} / {item.registration.sectionCode}</td><td className="px-3 py-3">{item.counted}</td><td className="px-3 py-3">{item.attended}</td><td className="px-3 py-3 font-semibold">{item.percentage === null ? "—" : `${item.percentage.toFixed(1)}%`}</td><td className="px-3 py-3">{item.belowThreshold ? <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">Below threshold</span> : <span className="text-xs text-slate-400">{item.percentage === null ? "No data" : "Within threshold"}</span>}</td></tr>)}{visible.length === 0 && <tr><td colSpan={7} className="px-3 py-12 text-center text-slate-400">No course registrations match these filters.</td></tr>}</tbody></table></div>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="font-semibold text-slate-900">Recent attendance entries</h2><div className="mt-3 space-y-2">{attendance.slice(0,12).map((item) => { const student = students.find((row) => row.id === item.studentId); return <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2.5"><div><p className="text-sm font-semibold text-slate-800">{student?.fullName ?? "Unknown student"} · {item.courseCode}</p><p className="text-xs text-slate-500">{item.date} · Section {item.sectionCode}{item.note ? ` · ${item.note}` : ""}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.status === "Absent" ? "bg-rose-50 text-rose-700" : item.status === "Excused" ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>{item.status}</span></div>; })}{attendance.length === 0 && <p className="py-8 text-center text-sm text-slate-400">No attendance entries have been recorded.</p>}</div></section>
    <p className="text-xs leading-5 text-slate-400">Attendance records and policy changes are synchronized with the authenticated backend workspace. This phase does not include timetable-driven session generation, bulk class marking, teacher portal synchronization, biometric imports, or formal attendance eligibility blocking. Configure the threshold from the university's approved policy before using alerts for decisions.</p>
  </div>;
}

function Metric({ label, value }: { label: string; value: number | string }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{value}</p></div>; }
