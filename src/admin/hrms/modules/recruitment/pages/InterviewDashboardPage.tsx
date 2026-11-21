import { CalendarDays, Users, Clock3, Video, MapPin, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const interviews = [
  { name: "Dr. Ayesha Malik", role: "Assistant Professor · Computer Science", stage: "Technical panel", date: "18 Nov 2026", time: "10:00 AM", mode: "On campus", status: "Confirmed" },
  { name: "Hassan Raza", role: "Lecturer · Software Engineering", stage: "HR interview", date: "18 Nov 2026", time: "12:30 PM", mode: "Video call", status: "Awaiting confirmation" },
  { name: "Sara Ahmed", role: "Assistant Professor · Mathematics", stage: "Research seminar", date: "19 Nov 2026", time: "11:00 AM", mode: "On campus", status: "Confirmed" },
  { name: "Maham Tariq", role: "Assistant Professor · Computer Science", stage: "Teaching demonstration", date: "20 Nov 2026", time: "09:30 AM", mode: "On campus", status: "Confirmed" },
];

export default function InterviewDashboardPage() {
  const awaitingConfirmation = interviews.filter((interview) => interview.status === "Awaiting confirmation").length;
  const onCampus = interviews.filter((interview) => interview.mode === "On campus").length;
  const videoCalls = interviews.filter((interview) => interview.mode === "Video call").length;
  const stageData = Object.entries(interviews.reduce<Record<string, number>>((counts, interview) => {
    counts[interview.stage] = (counts[interview.stage] ?? 0) + 1;
    return counts;
  }, {})).map(([stage, count]) => ({ stage, count }));
  const stats = [
    { label: "Scheduled interviews", value: interviews.length, icon: CalendarDays },
    { label: "Awaiting confirmation", value: awaitingConfirmation, icon: Clock3 },
    { label: "On-campus sessions", value: onCampus, icon: Users },
    { label: "Video interviews", value: videoCalls, icon: Video },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm font-medium text-primary">Recruitment / Interviews</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Interview dashboard</h1><p className="mt-1 text-sm text-slate-500">Track scheduled candidate sessions and panel activity.</p></div>
          <Link to="/admin/hrms/recruitment/schedule-interview" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover">Schedule interview</Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-xl border bg-white p-5"><div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={18} className="text-primary" /></div><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-400">Current sample interview records</p></div>)}
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.4fr_.8fr]">
          <section className="rounded-xl border bg-white">
            <div className="flex items-center justify-between border-b p-5"><div><h2 className="font-semibold text-slate-900">Upcoming interviews</h2><p className="mt-1 text-sm text-slate-500">Candidate sessions in the current sample schedule</p></div><Link to="/admin/hrms/recruitment/schedule-interview" className="text-sm font-semibold text-primary">View schedule</Link></div>
            <div className="divide-y">{interviews.map((interview) => <div key={interview.name} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="min-w-0"><p className="font-semibold text-slate-800">{interview.name}</p><p className="mt-1 text-sm text-slate-500">{interview.role}</p><p className="mt-2 text-xs text-primary">{interview.stage}</p></div>
              <div className="sm:text-right"><p className="text-sm font-semibold text-slate-800">{interview.date} · {interview.time}</p><p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">{interview.mode === "Video call" ? <Video size={13} /> : <MapPin size={13} />} {interview.mode}</p><p className={`mt-2 text-xs font-semibold ${interview.status === "Confirmed" ? "text-emerald-700" : "text-amber-700"}`}>{interview.status}</p></div>
            </div>)}</div>
          </section>

          <section className="rounded-xl border bg-white p-5">
            <h2 className="font-semibold text-slate-900">Sessions by interview stage</h2>
            <p className="mt-1 text-xs text-slate-500">Counts from the current sample schedule</p>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageData} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 18 }}>
                  <CartesianGrid horizontal={false} stroke="var(--color-line)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--color-ink-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="stage" width={132} tick={{ fill: "var(--color-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 10, color: "var(--color-ink)", fontSize: 12 }} />
                  <Bar dataKey="count" name="Sessions" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">Confirmation follow-up</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">{awaitingConfirmation} interview{awaitingConfirmation === 1 ? "" : "s"} awaiting confirmation in the sample schedule.</p>
              <Link to="/admin/hrms/recruitment/interview-evaluation" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Open interview evaluations <ArrowUpRight size={15} /></Link>
            </div>
          </section>
        </div>
        <p className="text-xs text-slate-500">Interview figures are sample HRMS data and are not connected to the backend.</p>
      </div>
    </div>
  );
}
