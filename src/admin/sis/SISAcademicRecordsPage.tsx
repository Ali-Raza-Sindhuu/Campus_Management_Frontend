import { useMemo, useState } from "react";
import { Award, Search, X, CheckCircle2, AlertCircle, FileText, Save } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { saveAcademicRecord, setAcademicRecordPublished, type SISAcademicRecord } from "@/apps/campus-erp/store/sisAcademicRecordsSlice";
import { changeRegistrationStatus, type SISRegistration } from "@/apps/campus-erp/store/sisEnrollmentSlice";
import { canPerformAdminAction, getActiveAdminRole } from "@/admin/access/adminAccess";

const field = "mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const makeId = () => `GRADE-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2,8)}`}`;

export function SISAcademicRecordsPage() {
  const dispatch = useAppDispatch();
  const students = useAppSelector((state) => state.sisRecords.records);
  const registrations = useAppSelector((state) => state.sisEnrollment.registrations);
  const records = useAppSelector((state) => state.sisAcademicRecords.records);
  const sessions = useAppSelector((state) => state.academicSessions.list);
  const bands = useAppSelector((state) => state.grading.bands);
  const policy = useAppSelector((state) => state.grading.policy);
  const role = getActiveAdminRole();
  const canCreate = canPerformAdminAction("/admin/sis/academic-records", "create", role);
  const canEdit = canPerformAdminAction("/admin/sis/academic-records", "edit", role);
  const [query, setQuery] = useState("");
  const [sessionFilter, setSessionFilter] = useState("All");
  const [selectedRegistration, setSelectedRegistration] = useState<SISRegistration | null>(null);
  const [score, setScore] = useState("0");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [transcriptStudentId, setTranscriptStudentId] = useState("");

  const gradeFor = (value: number) => bands.find((band) => value >= band.min && value <= band.max);
  const eligible = registrations.filter((row) => ["Registered", "Completed", "Failed"].includes(row.status));
  const visible = useMemo(() => eligible.filter((row) => {
    const student = students.find((item) => item.id === row.studentId);
    return (sessionFilter === "All" || row.sessionId === sessionFilter) && `${student?.fullName ?? ""} ${student?.studentNumber ?? ""} ${row.courseCode} ${row.sectionCode}`.toLowerCase().includes(query.toLowerCase());
  }), [eligible, students, sessionFilter, query]);
  const selectedStudentRecords = records.filter((record) => record.studentId === transcriptStudentId);
  const transcriptStudent = students.find((student) => student.id === transcriptStudentId);
  const bestAttempts = useMemo(() => {
    const grouped = new Map<string, SISAcademicRecord>();
    for (const record of selectedStudentRecords) {
      const current = grouped.get(record.courseCode);
      const better = policy.repeatPolicy === "Highest attempt"
        ? !current || record.gradePoints > current.gradePoints || (record.gradePoints === current.gradePoints && record.updatedAt > current.updatedAt)
        : !current || record.updatedAt > current.updatedAt;
      if (better) grouped.set(record.courseCode, record);
    }
    return [...grouped.values()];
  }, [selectedStudentRecords, policy.repeatPolicy]);
  const termGroups = useMemo(() => {
    const map = new Map<string, SISAcademicRecord[]>();
    for (const record of selectedStudentRecords) map.set(record.sessionId, [...(map.get(record.sessionId) ?? []), record]);
    return [...map.entries()];
  }, [selectedStudentRecords]);
  const weighted = (rows: SISAcademicRecord[]) => {
    const credits = rows.reduce((sum, row) => sum + row.credits, 0);
    return credits ? rows.reduce((sum, row) => sum + row.gradePoints * row.credits, 0) / credits : 0;
  };
  const cgpa = weighted(bestAttempts);
  const totalCredits = bestAttempts.reduce((sum, row) => sum + row.credits, 0);
  const rounded = (value: number) => value.toFixed(Math.max(0, Math.min(4, policy.rounding)));

  const openGrade = (registration: SISRegistration) => {
    const existing = records.find((row) => row.registrationId === registration.id);
    setSelectedRegistration(registration);
    setScore(existing ? String(existing.score) : "0");
    setNote("");
    setError("");
    setNotice("");
  };

  const saveGrade = () => {
    if (!(records.some((row) => row.registrationId === selectedRegistration?.id) ? canEdit : canCreate)) {
      setError("You do not have permission to create or correct academic records.");
      return;
    }
    if (!selectedRegistration) return;
    const numericScore = Number(score);
    if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
      setError("Score must be a number between 0 and 100.");
      return;
    }
    const band = gradeFor(numericScore);
    if (!band) {
      setError("The grading scale has no grade band for this score. Review Grading & Academic Policies in Academic Management.");
      return;
    }
    const existing = records.find((row) => row.registrationId === selectedRegistration.id);
    const now = new Date().toISOString();
    const record: SISAcademicRecord = {
      id: existing?.id ?? makeId(),
      registrationId: selectedRegistration.id,
      studentId: selectedRegistration.studentId,
      sessionId: selectedRegistration.sessionId,
      courseCode: selectedRegistration.courseCode,
      sectionCode: selectedRegistration.sectionCode,
      credits: selectedRegistration.credits,
      score: numericScore,
      letter: band.letter,
      gradePoints: band.points,
      result: band.result,
      published: existing?.published ?? false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      history: existing ? [{ score: existing.score, letter: existing.letter, gradePoints: existing.gradePoints, result: existing.result, changedAt: now, note: note.trim() || "Grade corrected by administrator" }, ...existing.history] : [],
    };
    dispatch(saveAcademicRecord(record));
    if (selectedRegistration.status === "Registered") {
      dispatch(changeRegistrationStatus({ id: selectedRegistration.id, status: band.result === "Pass" ? "Completed" : "Failed", note: `Grade recorded: ${band.letter}` }));
    }
    setSelectedRegistration(null);
    setError("");
    setNotice(`Grade ${band.letter} (${band.points.toFixed(2)} points) saved.`);
  };

  const togglePublished = (record: SISAcademicRecord) => {
    if (!canEdit) { setError("You do not have permission to publish academic records."); return; }
    dispatch(setAcademicRecordPublished({ id: record.id, published: !record.published }));
    setNotice(record.published ? "Grade publication withdrawn." : "Grade marked as published.");
  };

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Student Information System</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Academic Records</h1><p className="mt-1 max-w-3xl text-sm text-slate-500">Record course results, review grade history, calculate GPA and CGPA, and prepare student transcript summaries.</p></div><span className="inline-flex w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Phase 9 · Academic records</span></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Grade records" value={records.length}/><Metric label="Awaiting grades" value={eligible.filter((row) => !records.some((grade) => grade.registrationId === row.id)).length}/><Metric label="Published results" value={records.filter((row) => row.published).length}/><Metric label="Grading scale" value={bands.length}/></div>
    {(notice || error) && <div className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${error ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error ? <AlertCircle className="mt-0.5 size-4"/> : <CheckCircle2 className="mt-0.5 size-4"/>}<span>{error || notice}</span><button className="ml-auto" onClick={() => { setError(""); setNotice(""); }}><X className="size-4"/></button></div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="font-semibold text-slate-900">Course gradebook</h2><p className="mt-1 text-xs text-slate-500">Only students with a course registration can receive a course grade.</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative"><Search className="absolute left-3 top-3 size-4 text-slate-400"/><input className={`${field} pl-9 sm:w-64`} placeholder="Search student or course" value={query} onChange={(event) => setQuery(event.target.value)}/></div><select className={field} value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)}><option value="All">All sessions</option>{sessions.map((session) => <option key={session.id} value={session.id}>{session.season} {session.year}</option>)}</select></div></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><tr>{["Student","Student number","Course","Session","Credits","Registration","Grade","Action"].map((label)=><th key={label} className="px-3 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visible.map((row)=>{const student=students.find((item)=>item.id===row.studentId);const grade=records.find((item)=>item.registrationId===row.id);return <tr key={row.id} className="hover:bg-slate-50"><td className="px-3 py-3 font-medium text-slate-800">{student?.fullName ?? "Unknown student"}</td><td className="px-3 py-3 text-slate-500">{student?.studentNumber ?? "—"}</td><td className="px-3 py-3 font-semibold">{row.courseCode} · {row.sectionCode}</td><td className="px-3 py-3">{sessions.find((item)=>item.id===row.sessionId)?.season} {sessions.find((item)=>item.id===row.sessionId)?.year}</td><td className="px-3 py-3">{row.credits}</td><td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{row.status}</span></td><td className="px-3 py-3">{grade ? <span className="font-semibold">{grade.letter} · {grade.score}%</span> : <span className="text-slate-400">Not graded</span>}</td><td className="px-3 py-3"><button disabled={!(grade ? canEdit : canCreate)} onClick={()=>openGrade(row)} className="text-xs font-semibold text-emerald-700 disabled:opacity-40">{grade ? "Correct grade" : "Enter grade"}</button></td></tr>})}{visible.length===0&&<tr><td colSpan={8} className="px-3 py-12 text-center text-slate-400">No eligible course registrations found.</td></tr>}</tbody></table></div></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2"><FileText className="size-4 text-emerald-700"/><h2 className="font-semibold text-slate-900">Student transcript & GPA summary</h2></div><div className="mt-3 grid gap-3 md:grid-cols-[1fr_auto]"><label className="text-xs font-semibold text-slate-600">Select student<select className={field} value={transcriptStudentId} onChange={(event)=>setTranscriptStudentId(event.target.value)}><option value="">Choose a student</option>{students.map((student)=><option key={student.id} value={student.id}>{student.studentNumber} · {student.fullName}</option>)}</select></label>{transcriptStudent&&<div className="grid grid-cols-3 gap-2"><Metric label="CGPA" value={Number(rounded(cgpa))}/><Metric label="Credits" value={totalCredits}/><Metric label="Courses" value={bestAttempts.length}/></div>}</div>
      {transcriptStudent&&<><div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-slate-900">{transcriptStudent.fullName}</p><p className="text-xs text-slate-500">{transcriptStudent.studentNumber} · {transcriptStudent.programCode}</p></div><p className="text-xs text-slate-500">Repeat policy: {policy.repeatPolicy}</p></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="border-b border-slate-100 text-xs uppercase text-slate-400"><tr>{["Course","Session","Credits","Score","Grade","Points","Publication"].map((label)=><th key={label} className="px-3 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{selectedStudentRecords.map((row)=><tr key={row.id}><td className="px-3 py-3 font-semibold">{row.courseCode}</td><td className="px-3 py-3">{sessions.find((item)=>item.id===row.sessionId)?.season} {sessions.find((item)=>item.id===row.sessionId)?.year}</td><td className="px-3 py-3">{row.credits}</td><td className="px-3 py-3">{row.score}%</td><td className="px-3 py-3 font-semibold">{row.letter}</td><td className="px-3 py-3">{row.gradePoints.toFixed(2)}</td><td className="px-3 py-3"><button disabled={!canEdit} onClick={()=>togglePublished(row)} className="text-xs font-semibold text-emerald-700 disabled:opacity-40">{row.published ? "Published · withdraw" : "Mark published"}</button></td></tr>)}</tbody></table></div><div className="mt-4"><h3 className="text-sm font-semibold text-slate-800">Semester GPA</h3><div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{termGroups.map(([sessionId,rows])=><div key={sessionId} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{sessions.find((item)=>item.id===sessionId)?.season} {sessions.find((item)=>item.id===sessionId)?.year}</p><p className="mt-1 text-lg font-bold text-slate-900">{rounded(weighted(rows))}</p></div>)}</div></div><p className="mt-3 text-[11px] text-slate-400">GPA is credit-weighted. CGPA applies the configured repeat policy. Transcript output is an administrative preview, not an official signed transcript.</p></>}
    </section>
    {selectedRegistration&&<div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-4"><section role="dialog" aria-modal="true" aria-label="Enter course grade" className="w-full max-w-lg rounded-t-2xl bg-white p-5 sm:rounded-2xl"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Academic result</p><h2 className="mt-1 text-lg font-bold text-slate-900">{selectedRegistration.courseCode} · {selectedRegistration.sectionCode}</h2></div><button onClick={()=>setSelectedRegistration(null)}><X className="size-5"/></button></div><p className="mt-2 text-xs text-slate-500">{students.find((item)=>item.id===selectedRegistration.studentId)?.fullName} · {selectedRegistration.credits} credits</p><label className="mt-4 block text-xs font-semibold text-slate-600">Final score (0–100)<input type="number" min="0" max="100" step="0.01" className={field} value={score} onChange={(event)=>setScore(event.target.value)}/></label>{gradeFor(Number(score))&&<div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Grade: <strong>{gradeFor(Number(score))?.letter}</strong> · {gradeFor(Number(score))?.points.toFixed(2)} points · {gradeFor(Number(score))?.result}</div>}<label className="mt-3 block text-xs font-semibold text-slate-600">Correction note (optional)<textarea className="mt-1 min-h-20 w-full rounded-xl border border-slate-200 p-3 text-sm" value={note} onChange={(event)=>setNote(event.target.value)} placeholder="Reason for correction or grading note"/></label><div className="mt-5 flex justify-end gap-2"><button onClick={()=>setSelectedRegistration(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm">Cancel</button><button onClick={saveGrade} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"><Save className="size-4"/>Save grade</button></div></section></div>}
  </div>;
}

function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{value}</p></div>; }
