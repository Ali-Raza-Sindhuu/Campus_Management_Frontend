import { useMemo, useState } from "react";
import { facultyMembers, teachingAssignments } from "../mockData";
import { FacultyPageContainer, FacultyPageHeader, FacultyStat } from "../FacultyShared";

export default function FacultyWorkloadPage() {
  const [threshold, setThreshold] = useState(9);
  const workload = useMemo(() => facultyMembers.map(f => {
    const assignments = teachingAssignments.filter(x => x.facultyId === f.id);
    const hours = assignments.reduce((sum, x) => sum + x.weeklyHours, 0);
    return { ...f, assignments: assignments.length, hours };
  }).sort((a,b) => b.hours-a.hours), []);
  const totalHours = workload.reduce((sum,x) => sum+x.hours,0);
  const overloaded = workload.filter(x => x.hours > threshold).length;
  return <FacultyPageContainer><FacultyPageHeader title="Faculty Workload" description="Review weekly teaching loads, course allocations, and workload balance across faculty members." />
    <div className="grid gap-4 sm:grid-cols-3"><FacultyStat label="Total Weekly Hours" value={totalHours} helper="From current sample assignments" /><FacultyStat label="Faculty With Assignments" value={workload.filter(x => x.assignments > 0).length} helper="At least one assigned course" /><FacultyStat label="Above Workload Limit" value={overloaded} helper={`More than ${threshold} hours per week`} /></div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">Weekly teaching workload</h2><p className="mt-1 text-sm text-slate-500">Hours are calculated from teaching assignment records.</p></div><label className="text-sm text-slate-600">Workload threshold <input type="number" min="1" max="40" value={threshold} onChange={e => setThreshold(Number(e.target.value))} className="ml-2 w-20 rounded-lg border border-slate-200 px-2 py-1.5" /> hrs</label></div>
      <div className="mt-6 space-y-5">{workload.map(x => <div key={x.id}><div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold text-slate-800">{x.name}</p><p className="text-xs text-slate-500">{x.department} · {x.assignments} course(s)</p></div><p className={`text-sm font-bold ${x.hours > threshold ? "text-rose-600" : "text-slate-700"}`}>{x.hours} / {threshold} hrs</p></div><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${x.hours > threshold ? "bg-rose-500" : "bg-sky-600"}`} style={{ width: `${Math.min(100, x.hours / Math.max(threshold,1) * 100)}%` }} /></div></div>)}</div>
    </section>
    <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 text-sm leading-6 text-amber-800">This demo measures scheduled weekly teaching hours only. A production workload policy may also include research, supervision, administration, lab duties, and approved leave.</div>
  </FacultyPageContainer>;
}
