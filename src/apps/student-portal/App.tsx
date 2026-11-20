import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { addFinancePayment } from "@/apps/finance/store/financeWorkspaceSlice";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen, CalendarDays,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3,
  CreditCard, Download, FileText, GraduationCap, LayoutDashboard, Library, LogOut,
  Menu, MoreHorizontal, Search, Settings, ShieldCheck, Sparkles, UploadCloud,
  UserRound, Users, X, BookMarked, ClipboardCheck, BarChart3,
  PanelLeftClose, PanelLeftOpen, CalendarCheck, ExternalLink, FileCheck2
} from "lucide-react";

type Page = "Overview" | "My Courses" | "Assignments" | "Attendance" | "Results" | "Timetable" | "Fees & Payments" | "My Profile";
type Submission = { assignmentId: string; fileName: string; submittedAt: string; status: "Submitted" | "Late" };
type Course = { code: string; title: string; teacher: string; room: string; schedule: string; progress: number; color: string; credits: number; attendance: number };
type Assignment = { id: string; course: string; title: string; due: string; dueLabel: string; points: number; status: "Pending" | "Submitted" | "Graded"; description: string };

const initialCourses: Course[] = [
  { code: "CS-301", title: "Data Structures & Algorithms", teacher: "Dr. Ayesha Khan", room: "Lab 04", schedule: "Mon · 09:00 AM", progress: 72, color: "blue", credits: 4, attendance: 92 },
  { code: "CS-302", title: "Database Systems", teacher: "Mr. Hamza Ali", room: "Room 208", schedule: "Tue · 11:00 AM", progress: 58, color: "violet", credits: 4, attendance: 84 },
  { code: "CS-303", title: "Operating Systems", teacher: "Dr. Bilal Ahmed", room: "Room 105", schedule: "Wed · 10:00 AM", progress: 64, color: "amber", credits: 3, attendance: 78 },
  { code: "CS-304", title: "Web Engineering", teacher: "Ms. Sana Tariq", room: "Lab 02", schedule: "Thu · 01:00 PM", progress: 86, color: "emerald", credits: 3, attendance: 96 },
];
const initialAssignments: Assignment[] = [
  { id: "ASG-201", course: "CS-301", title: "Binary Search Tree Implementation", due: "2026-11-18T23:59:00", dueLabel: "Nov 18, 11:59 PM", points: 20, status: "Pending", description: "Implement insertion, deletion and traversal operations. Submit your source code and a short explanation." },
  { id: "ASG-202", course: "CS-302", title: "Database Normalization", due: "2026-11-20T23:59:00", dueLabel: "Nov 20, 11:59 PM", points: 15, status: "Pending", description: "Normalize the provided database schema up to 3NF and explain each transformation." },
  { id: "ASG-203", course: "CS-304", title: "Responsive Landing Page", due: "2026-11-14T23:59:00", dueLabel: "Nov 14, 11:59 PM", points: 25, status: "Submitted", description: "Create a responsive landing page using semantic HTML and modern CSS." },
  { id: "ASG-204", course: "CS-303", title: "Process Scheduling Worksheet", due: "2026-11-10T23:59:00", dueLabel: "Nov 10, 11:59 PM", points: 10, status: "Graded", description: "Solve the CPU scheduling problems and calculate average waiting time." },
];
const navGroups: { label: string; items: { name: Page; icon: LucideIcon }[] }[] = [
  { label: "LEARNING SPACE", items: [{ name: "Overview", icon: LayoutDashboard }, { name: "My Courses", icon: BookOpen }, { name: "Assignments", icon: ClipboardCheck }] },
  { label: "MY ACADEMICS", items: [{ name: "Attendance", icon: CalendarCheck }, { name: "Results", icon: BarChart3 }, { name: "Timetable", icon: CalendarDays }] },
  { label: "STUDENT SERVICES", items: [{ name: "Fees & Payments", icon: CreditCard }, { name: "My Profile", icon: UserRound }] },
];
const money = (value: number) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(value);

const studentPagePaths: Record<Page, string> = {
  "Overview": "/student/dashboard",
  "My Courses": "/student/courses/registered",
  "Assignments": "/student/assignments",
  "Attendance": "/student/attendance",
  "Results": "/student/examinations/results",
  "Timetable": "/student/timetable",
  "Fees & Payments": "/student/fees/details",
  "My Profile": "/student/profile",
};

function studentPageFromPath(path: string): Page {
  if (path.startsWith("/student/courses")) return "My Courses";
  if (path.startsWith("/student/assignments") || path.startsWith("/student/learning-materials") || path.startsWith("/student/lms")) return "Assignments";
  if (path.startsWith("/student/attendance")) return "Attendance";
  if (path.startsWith("/student/examinations") || path.startsWith("/student/results")) return "Results";
  if (path.startsWith("/student/timetable")) return "Timetable";
  if (path.startsWith("/student/fees")) return "Fees & Payments";
  if (path.startsWith("/student/profile")) return "My Profile";
  return "Overview";
}

const readSubmissions = (): Submission[] => {
  try { return JSON.parse(localStorage.getItem("student-portal-submissions-v1") || "[]") as Submission[]; } catch { return []; }
};

export default function App() {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const [page, setPage] = useState<Page>(() => studentPageFromPath(window.location.pathname));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [submissions, setSubmissions] = useState<Submission[]>(readSubmissions);
  const [selectedCourse, setSelectedCourse] = useState("CS-301");
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [profileEditing, setProfileEditing] = useState(false);
  const [studentName, setStudentName] = useState("Ali Raza Sindhu");
  const [toast, setToast] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => { setPage(studentPageFromPath(location.pathname)); }, [location.pathname]);
  useEffect(() => { localStorage.setItem("student-portal-submissions-v1", JSON.stringify(submissions)); }, [submissions]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const courses = initialCourses;
  const assignments = useMemo(() => initialAssignments.map((a) => submissions.some((s) => s.assignmentId === a.id) ? { ...a, status: "Submitted" as const } : a), [submissions]);
  const pendingCount = assignments.filter((a) => a.status === "Pending").length;
  const navigate = (next: Page) => { setPage(next); routerNavigate(studentPagePaths[next]); setMobileOpen(false); setSearch(""); };
  const submitAssignment = (assignment: Assignment, fileName: string) => {
    setSubmissions((old) => [...old.filter((item) => item.assignmentId !== assignment.id), { assignmentId: assignment.id, fileName, submittedAt: new Date().toISOString(), status: new Date(assignment.due).getTime() < Date.now() ? "Late" : "Submitted" }]);
    setSelectedAssignment(null);
    setToast("Submission saved in this demo portal. File storage is not connected yet.");
  };

  return (
    <div className="student-portal-app min-h-screen bg-canvas text-ink">
      {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/80 bg-white transition-all duration-200 ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"} ${collapsed ? "w-[88px]" : "w-[264px]"}`}>
        <div className={`flex h-[60px] items-center border-b border-slate-100 ${collapsed ? "justify-center px-3" : "gap-3 px-6"}`}>
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-rose-900/25"><GraduationCap size={22} /></div>
          {!collapsed && <div className="min-w-0"><p className="font-display text-[16px] font-extrabold tracking-tight text-slate-900">NorthBridge<span className="text-primary">.</span></p><p className="text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Student Portal</p></div>}
          <button className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <div className={`border-b border-slate-100 py-4 ${collapsed ? "px-3" : "px-4"}`}>
          <div className={`flex items-center rounded-xl bg-rose-50/60 border border-rose-100/60 p-3 ${collapsed ? "justify-center" : "gap-3"}`}>
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white shadow-xs">AR</div>
            {!collapsed && <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{studentName}</p><p className="text-[11px] text-slate-500">BS Computer Science</p></div>}
          </div>
        </div>
        <nav className="scrollbar-hide flex-1 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => <div key={group.label} className="mb-6">
            {!collapsed && <p className="mb-2 px-3 text-[10px] font-extrabold tracking-[.16em] text-slate-400">{group.label}</p>}
            <div className="space-y-1">{group.items.map(({ name, icon: Icon }) => <button key={name} onClick={() => navigate(name)} title={collapsed ? name : undefined} className={`group flex w-full items-center rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${page === name ? "bg-brand text-white shadow-md shadow-emerald-200" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"} ${collapsed ? "justify-center" : "gap-3"}`}><Icon size={18} strokeWidth={2.1} />{!collapsed && <span>{name}</span>}{!collapsed && name === "Assignments" && pendingCount > 0 && <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] ${page === name ? "bg-white/20 text-white" : "bg-rose-100 text-rose-600"}`}>{pendingCount}</span>}</button>)}</div>
          </div>)}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <button onClick={() => setShowHelp(true)} className={`flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 ${collapsed ? "justify-center" : "gap-3"}`}><CircleHelp size={18} />{!collapsed && "Help & Support"}</button>
          <button onClick={() => setToast("Sign out will be enabled after authentication is connected.")} className={`mt-1 flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 ${collapsed ? "justify-center" : "gap-3"}`}><LogOut size={18} />{!collapsed && "Sign out"}</button>
        </div>
      </aside>

      <div className={`min-h-screen transition-[margin] duration-200 ${collapsed ? "lg:ml-[88px]" : "lg:ml-[264px]"}`}>
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-slate-200/70 bg-white/90 px-4 backdrop-blur-xl sm:px-7 xl:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setMobileOpen(true)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button>
            <button onClick={() => setCollapsed(!collapsed)} className="hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:block">{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button>
            <div className="min-w-0"><p className="text-[11px] font-semibold text-slate-400">Student workspace <span className="px-1">/</span> <span className="text-slate-600">{page}</span></p><h1 className="truncate font-display text-lg font-extrabold tracking-tight sm:text-xl">{page === "Overview" ? "Good morning, " + studentName.split(" ")[0] : page}</h1></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative hidden w-52 xl:block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your portal..." className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-brand focus:bg-white" /></div>
            <button onClick={() => setToast("You are all caught up. No new student updates.")} className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"><Bell size={18} /><span className="absolute right-2 top-2 size-1.5 rounded-full bg-rose-500 ring-2 ring-white" /></button>
            <button onClick={() => navigate("My Profile")} className="flex items-center gap-2 rounded-xl p-1.5 pr-2 hover:bg-slate-50"><div className="flex size-9 items-center justify-center rounded-full bg-rose-100 text-xs font-extrabold text-primary">AR</div><div className="hidden text-left sm:block"><p className="text-xs font-bold">{studentName}</p><p className="text-[10px] text-slate-400">STU-2024-0186</p></div><ChevronDown size={14} className="hidden text-slate-400 sm:block" /></button>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-7 sm:py-8 xl:px-10">
          {page === "Overview" && <Dashboard courses={courses} assignments={assignments} navigate={navigate} />}
          {page === "My Courses" && <CoursesPage courses={courses} selectedCourse={selectedCourse} setSelectedCourse={setSelectedCourse} assignments={assignments} />}
          {page === "Assignments" && <AssignmentsPage assignments={assignments} submissions={submissions} onOpen={setSelectedAssignment} />}
          {page === "Attendance" && <AttendancePage courses={courses} />}
          {page === "Results" && <ResultsPage />}
          {page === "Timetable" && <TimetablePage />}
          {page === "Fees & Payments" && <FeesPage toast={setToast} />}
          {page === "My Profile" && <ProfilePage name={studentName} setName={setStudentName} editing={profileEditing} setEditing={setProfileEditing} toast={setToast} />}
        </main>
        <footer className="mx-auto flex max-w-[1600px] flex-col justify-between gap-2 px-4 pb-7 text-[11px] text-slate-400 sm:flex-row sm:px-7 xl:px-10"><span>© 2026 NorthBridge University · Student Portal</span><span>Fall 2026 · Main Campus, Lahore <span className="px-1">·</span> Demo environment</span></footer>
      </div>

      {selectedAssignment && <SubmissionModal assignment={selectedAssignment} existing={submissions.find((s) => s.assignmentId === selectedAssignment.id)} onClose={() => setSelectedAssignment(null)} onSubmit={submitAssignment} />}
      {showHelp && <Modal title="Student support" onClose={() => setShowHelp(false)}><div className="space-y-3 text-sm text-slate-600"><p>For portal access, academic record corrections or LMS assistance, contact the Student Facilitation Office.</p><div className="rounded-xl bg-slate-50 p-4"><p className="font-bold text-slate-800">Student Facilitation Office</p><p className="mt-1">support@northbridge.edu</p><p>+92 42 111 222 333</p><p className="mt-2 text-xs text-slate-400">Demo contact details. Replace with verified university contacts.</p></div></div></Modal>}
      {toast && <div role="status" className="fixed bottom-5 right-5 z-[80] flex max-w-[calc(100vw-40px)] items-start gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-2xl"><CheckCircle2 className="mt-0.5 shrink-0 text-emerald-400" size={18} /><span>{toast}</span><button onClick={() => setToast("")}><X size={16} /></button></div>}
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div>{eyebrow && <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[.16em] text-brand">{eyebrow}</p>}<h2 className="font-display text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>{description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}</div>{action}</div>;
}
function StatCard({ title, value, note, icon: Icon, tone, trend }: { title: string; value: string; note: string; icon: LucideIcon; tone: string; trend?: string }) {
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_14px_rgba(15,23,42,.025)] sm:p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold text-slate-500">{title}</p><p className="mt-2 font-display text-[27px] font-extrabold tracking-tight">{value}</p></div><div className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><Icon size={19} /></div></div><div className="mt-3 flex items-center gap-1 text-[11px] text-slate-400">{trend && <span className="font-bold text-emerald-600">{trend}</span>}{note}</div></div>;
}
function Dashboard({ courses, assignments, navigate }: { courses: Course[]; assignments: Assignment[]; navigate: (page: Page) => void }) {
  const nextAssignments = assignments.filter((a) => a.status === "Pending").slice(0, 3);
  return (
    <div className="space-y-7 pb-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-[#4c0519] p-6 text-white shadow-xl sm:p-8">
        <div className="relative z-10 max-w-xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-amber-300 backdrop-blur-md">
            <Sparkles size={13} className="text-amber-400" />
            <span>Academic Session Fall 2026</span>
          </div>
          <h2 className="font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl text-white">
            Your Academic Workspace, <br className="hidden sm:block" />
            <span className="text-amber-400">All in One Place.</span>
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
            Monitor coursework, upcoming assignment deadlines, and real-time attendance. Access all student resources with ease.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate("My Courses")}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-rose-950/30 transition hover:bg-primary-hover active:translate-y-px"
            >
              <span>Explore My Courses</span>
              <ArrowRight size={15} />
            </button>
            <button
              onClick={() => navigate("Timetable")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <span>Weekly Timetable</span>
            </button>
          </div>
        </div>

        {/* Brand Glows */}
        <div className="pointer-events-none absolute -right-10 -top-24 size-80 rounded-full border-[42px] border-white/5 bg-primary/20 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-32 right-28 size-72 rounded-full border-[38px] border-white/5 bg-amber-500/10 blur-2xl" />

        {/* CGPA Card */}
        <div className="absolute bottom-6 right-8 hidden rounded-2xl border border-white/15 bg-slate-900/60 p-4 text-right backdrop-blur-md sm:block">
          <p className="font-mono text-4xl font-black tracking-tight text-white">3.62</p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[.18em] text-amber-400">Cumulative CGPA</p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Enrolled Courses" value="04" note="Across your current semester" icon={BookOpen} tone="bg-rose-50 text-primary border border-rose-100" trend="+1 " />
        <StatCard title="Attendance Rate" value="87.5%" note="Above the 75% requirement" icon={CalendarCheck} tone="bg-amber-50 text-amber-800 border border-amber-100" trend="+2.4% " />
        <StatCard title="Semester GPA" value="3.71" note="Fall 2026 · In progress" icon={BarChart3} tone="bg-blue-50 text-blue-700 border border-blue-100" trend="+0.18 " />
        <StatCard title="Pending Assignments" value={String(assignments.filter((a) => a.status === "Pending").length).padStart(2, "0")} note="Action required before due date" icon={ClipboardCheck} tone="bg-slate-100 text-slate-800 border border-slate-200" />
      </div>

      {/* Courses & Deadlines */}
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">Enrolled Courses</h3>
              <p className="mt-0.5 text-xs text-slate-400">Your active semester learning spaces</p>
            </div>
            <button onClick={() => navigate("My Courses")} className="text-xs font-bold text-primary hover:underline">
              View All Courses →
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {courses.slice(0, 4).map((course) => (
              <CourseCard key={course.code} course={course} onClick={() => navigate("My Courses")} compact />
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">Upcoming Deadlines</h3>
              <p className="mt-0.5 text-xs text-slate-400">Pending coursework submissions</p>
            </div>
            <button onClick={() => navigate("Assignments")} className="text-xs font-bold text-primary hover:underline">
              All Tasks →
            </button>
          </div>
          <div className="space-y-3.5">
            {nextAssignments.map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 hover:bg-slate-50 transition">
                <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-amber-50 text-amber-800 border border-amber-100">
                  <span className="text-[9px] font-bold uppercase">{a.dueLabel.split(" ")[0]}</span>
                  <span className="text-sm font-extrabold leading-none">{a.dueLabel.split(" ")[1].replace(",", "")}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-900">{a.title}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{a.course} · {a.points} points</p>
                </div>
                <span className="self-center rounded-full bg-rose-50 border border-rose-200/60 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-primary">
                  Pending
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Schedule & Progress */}
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">Today's Class Schedule</h3>
              <p className="mt-0.5 text-xs text-slate-400">Monday, November 16, 2026</p>
            </div>
            <button onClick={() => navigate("Timetable")} className="text-xs font-bold text-primary hover:underline">
              Full Timetable →
            </button>
          </div>
          <div className="space-y-3">
            <ScheduleRow time="09:00 - 10:30" title="Data Structures & Algorithms" meta="Dr. Ayesha Khan · Lab 04" active />
            <ScheduleRow time="11:00 - 12:30" title="Database Systems" meta="Mr. Hamza Ali · Room 208" />
            <ScheduleRow time="02:00 - 03:00" title="Independent Study" meta="Learning Resource Center" />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900">Academic Standing</h3>
              <p className="mt-0.5 text-xs text-slate-400">Semester milestones at a glance</p>
            </div>
            <span className="rounded-full bg-rose-50 border border-rose-200/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
              Good Standing
            </span>
          </div>
          <div className="space-y-4">
            <ProgressRow label="Course syllabus progress" value={70} color="bg-primary" />
            <ProgressRow label="Class attendance rate" value={87.5} color="bg-amber-500" />
            <ProgressRow label="Assignment completion" value={75} color="bg-slate-700" />
          </div>
          <div className="mt-5 rounded-xl border border-amber-200/60 bg-amber-50/60 p-3.5">
            <p className="text-xs font-bold text-amber-900">Academic Honors Track</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800/80">
              Your attendance (87.5%) and current GPA (3.71) qualify you for the Dean's Honor Roll this term.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
function CourseCard({ course, onClick, compact = false }: { course: Course; onClick: () => void; compact?: boolean }) {
  const colors: Record<string, string> = { blue: "bg-emerald-50 text-emerald-700", violet: "bg-violet-50 text-violet-700", amber: "bg-amber-50 text-amber-700", emerald: "bg-emerald-50 text-emerald-700" };
  return <button onClick={onClick} className="group rounded-2xl border border-slate-200/80 p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-100/50"><div className="flex items-start justify-between gap-2"><span className={`rounded-lg px-2 py-1 text-[9px] font-extrabold tracking-wide ${colors[course.color]}`}>{course.code}</span><MoreHorizontal size={17} className="text-slate-300" /></div><h4 className="mt-3 line-clamp-2 text-sm font-extrabold leading-5">{course.title}</h4><p className="mt-1 text-[10px] text-slate-400">{course.teacher}</p><div className="mt-4 flex items-center justify-between text-[10px]"><span className="text-slate-400">Course progress</span><span className="font-extrabold text-slate-700">{course.progress}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${course.progress}%` }} /></div>{!compact && <div className="mt-3 flex items-center justify-between text-[10px] text-slate-400"><span>{course.credits} credit hours</span><span>{course.attendance}% attendance</span></div>}</button>;
}
function ScheduleRow({ time, title, meta, active = false }: { time: string; title: string; meta: string; active?: boolean }) { return <div className={`flex gap-3 rounded-xl p-3 ${active ? "bg-emerald-50/80" : "bg-slate-50"}`}><div className="w-24 shrink-0 text-[10px] font-bold text-slate-500">{time}</div><div className={`w-1 shrink-0 rounded-full ${active ? "bg-brand" : "bg-slate-300"}`} /><div className="min-w-0"><p className="text-xs font-extrabold">{title}</p><p className="mt-1 text-[10px] text-slate-400">{meta}</p></div>{active && <span className="ml-auto self-center rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-700">Now</span>}</div>; }
function ProgressRow({ label, value, color }: { label: string; value: number; color: string }) { return <div><div className="mb-2 flex justify-between text-xs"><span className="font-semibold text-slate-600">{label}</span><span className="font-extrabold">{value}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} /></div></div>; }
function CoursesPage({ courses, selectedCourse, setSelectedCourse, assignments }: { courses: Course[]; selectedCourse: string; setSelectedCourse: (code: string) => void; assignments: Assignment[] }) {
  const course = courses.find((c) => c.code === selectedCourse) ?? courses[0];
  const [tab, setTab] = useState("materials");
  const materials = [{ title: "Week 01 · Course Introduction", type: "PDF", size: "1.8 MB", date: "Nov 02, 2026" }, { title: "Week 02 · Core Concepts & Notes", type: "PDF", size: "2.4 MB", date: "Nov 05, 2026" }, { title: "Lecture 03 · Practical Examples", type: "VIDEO", size: "32 min", date: "Nov 09, 2026" }, { title: "Reference Book · Chapter 4", type: "LINK", size: "External resource", date: "Nov 11, 2026" }];
  return <div className="space-y-5"><SectionHeading eyebrow="Learning space" title="My Courses" description="Access your enrolled courses, learning materials and course activities." /><div className="grid gap-5 xl:grid-cols-[320px_1fr]"><div className="space-y-3">{courses.map((c) => <button key={c.code} onClick={() => setSelectedCourse(c.code)} className={`w-full rounded-2xl border p-4 text-left transition ${selectedCourse === c.code ? "border-brand bg-emerald-50/70 shadow-sm" : "border-slate-200 bg-white hover:border-emerald-200"}`}><div className="flex items-center justify-between"><span className="text-[10px] font-extrabold text-brand">{c.code}</span><span className="text-[10px] text-slate-400">{c.credits} Cr.</span></div><p className="mt-2 text-sm font-extrabold">{c.title}</p><p className="mt-1 text-[10px] text-slate-400">{c.teacher}</p><div className="mt-3 flex justify-between text-[10px] text-slate-500"><span>Progress</span><b>{c.progress}%</b></div><div className="mt-1.5 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${c.progress}%` }} /></div></button>)}</div><div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><span className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-brand">{course.code}</span><h3 className="mt-3 font-display text-xl font-extrabold">{course.title}</h3><p className="mt-1 text-xs text-slate-400">{course.teacher} · {course.credits} credit hours · Fall 2026</p></div><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">Enrolled</span></div><div className="mt-5 grid gap-3 sm:grid-cols-3"><MiniInfo icon={CalendarDays} label="Next class" value={course.schedule} /><MiniInfo icon={Library} label="Class location" value={course.room} /><MiniInfo icon={Activity} label="Attendance" value={`${course.attendance}%`} /></div><div className="mt-6 flex gap-2 overflow-x-auto border-b border-slate-100">{[{ id: "materials", label: "Learning materials" }, { id: "assignments", label: "Assignments" }, { id: "about", label: "Course information" }].map((t) => <button key={t.id} onClick={() => setTab(t.id)} className={`whitespace-nowrap border-b-2 px-3 pb-3 text-xs font-bold ${tab === t.id ? "border-brand text-brand" : "border-transparent text-slate-400 hover:text-slate-700"}`}>{t.label}</button>)}</div>{tab === "materials" && <div className="divide-y divide-slate-100">{materials.map((m, i) => <div key={m.title} className="flex items-center gap-3 py-4"><div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${m.type === "VIDEO" ? "bg-violet-50 text-violet-600" : "bg-emerald-50 text-emerald-700"}`}>{m.type === "VIDEO" ? <BookMarked size={18} /> : <FileText size={18} />}</div><div className="min-w-0 flex-1"><p className="text-xs font-bold">{m.title}</p><p className="mt-1 text-[10px] text-slate-400">{m.type} · {m.size} · Published {m.date}</p></div><button onClick={() => alert("Demo resource: connect file storage to open actual learning materials.")} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-brand"><Download size={17} /></button></div>)}</div>}{tab === "assignments" && <div className="divide-y divide-slate-100">{assignments.filter((a) => a.course === course.code).map((a) => <div key={a.id} className="flex items-center gap-3 py-4"><div className="flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><ClipboardCheck size={18} /></div><div className="min-w-0 flex-1"><p className="text-xs font-bold">{a.title}</p><p className="mt-1 text-[10px] text-slate-400">Due {a.dueLabel} · {a.points} points</p></div><StatusPill status={a.status} /></div>)}{assignments.filter((a) => a.course === course.code).length === 0 && <EmptyState title="No assignments yet" text="Your instructor has not published assignments for this course." />}</div>}{tab === "about" && <div className="grid gap-3 py-5 sm:grid-cols-2"><Detail label="Course instructor" value={course.teacher} /><Detail label="Course code" value={course.code} /><Detail label="Credit hours" value={`${course.credits} (Theory / Lab)`} /><Detail label="Class schedule" value={course.schedule} /><Detail label="Classroom" value={course.room} /><Detail label="Academic session" value="Fall 2026" /></div>}</div></div></div>;
}
function MiniInfo({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) { return <div className="rounded-xl bg-slate-50 p-3"><div className="flex items-center gap-2 text-slate-400"><Icon size={14} /><span className="text-[10px] font-semibold">{label}</span></div><p className="mt-2 text-xs font-extrabold">{value}</p></div>; }
function AssignmentsPage({ assignments, submissions, onOpen }: { assignments: Assignment[]; submissions: Submission[]; onOpen: (assignment: Assignment) => void }) {
  const [filter, setFilter] = useState("All");
  const visible = assignments.filter((a) => filter === "All" || a.status === filter);
  return <div className="space-y-5"><SectionHeading eyebrow="Student LMS" title="Assignments" description="Track your coursework, submit your work and review submission status." /><div className="grid gap-3 sm:grid-cols-3"><StatCard title="Total assignments" value={String(assignments.length).padStart(2, "0")} note="Published this semester" icon={FileText} tone="bg-emerald-50 text-emerald-700" /><StatCard title="Awaiting submission" value={String(assignments.filter((a) => a.status === "Pending").length).padStart(2, "0")} note="Action required" icon={Clock3} tone="bg-amber-50 text-amber-600" /><StatCard title="Submitted / graded" value={String(assignments.filter((a) => a.status !== "Pending").length).padStart(2, "0")} note="Your completed work" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" /></div><div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h3 className="font-display text-base font-extrabold">All coursework</h3><div className="flex gap-1 rounded-xl bg-slate-100 p-1">{["All", "Pending", "Submitted", "Graded"].map((v) => <button key={v} onClick={() => setFilter(v)} className={`rounded-lg px-3 py-1.5 text-[10px] font-bold ${filter === v ? "bg-white text-brand shadow-sm" : "text-slate-500"}`}>{v}</button>)}</div></div><div className="space-y-3">{visible.map((a) => { const sub = submissions.find((s) => s.assignmentId === a.id); return <div key={a.id} className="flex flex-col gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-brand"><FileCheck2 size={19} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-extrabold">{a.title}</p><StatusPill status={a.status} /></div><p className="mt-1 text-[11px] text-slate-400">{a.course} · {a.points} points · Due {a.dueLabel}</p>{sub && <p className="mt-1 text-[10px] text-emerald-700">Submitted: {sub.fileName}</p>}</div>{a.status === "Graded" ? <span className="text-xs font-bold text-emerald-700">8.5 / 10</span> : <button onClick={() => onOpen(a)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-[11px] font-extrabold text-white hover:bg-brand-dark">{sub ? "View submission" : "Submit work"} <ArrowRight size={14} /></button>}</div>})}{visible.length === 0 && <EmptyState title="Nothing in this filter" text="There are no assignments matching this status." />}</div></div></div>;
}
function StatusPill({ status }: { status: string }) { const styles: Record<string, string> = { Pending: "bg-amber-50 text-amber-700", Submitted: "bg-emerald-50 text-emerald-700", Graded: "bg-emerald-50 text-emerald-700", Late: "bg-rose-50 text-rose-700" }; return <span className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${styles[status] ?? "bg-slate-100 text-slate-600"}`}>{status}</span>; }
function SubmissionModal({ assignment, existing, onClose, onSubmit }: { assignment: Assignment; existing?: Submission; onClose: () => void; onSubmit: (assignment: Assignment, fileName: string) => void }) {
  const [fileName, setFileName] = useState(existing?.fileName ?? "");
  return <Modal title={existing ? "Submission details" : "Submit assignment"} onClose={onClose}><div className="space-y-4"><div><p className="text-sm font-extrabold">{assignment.title}</p><p className="mt-1 text-xs text-slate-400">{assignment.course} · {assignment.points} points · Due {assignment.dueLabel}</p></div><p className="text-sm leading-6 text-slate-600">{assignment.description}</p><div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-xs leading-5 text-emerald-800">Demo mode: selecting a file saves its name and submission metadata in this browser only. Actual file upload requires backend storage.</div>{existing ? <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Submitted file</p><p className="mt-2 text-sm font-bold">{existing.fileName}</p><p className="mt-1 text-[10px] text-slate-400">{new Date(existing.submittedAt).toLocaleString()}</p><StatusPill status={existing.status} /></div> : <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 p-7 text-center transition hover:border-brand hover:bg-emerald-50/40"><UploadCloud className="text-brand" size={28} /><span className="mt-2 text-xs font-extrabold">Choose your assignment file</span><span className="mt-1 text-[10px] text-slate-400">PDF, DOCX, ZIP or source files</span><input type="file" className="hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")} /><span className="mt-3 rounded-lg bg-white px-3 py-2 text-[10px] font-bold text-brand shadow-sm">{fileName || "Browse files"}</span></label>}<div className="flex justify-end gap-2"><button onClick={onClose} className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-100">Close</button>{!existing && <button disabled={!fileName} onClick={() => onSubmit(assignment, fileName)} className="rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40">Save submission</button>}</div></div></Modal>;
}
function AttendancePage({ courses }: { courses: Course[] }) {
  const [selected, setSelected] = useState("All courses");
  const [month, setMonth] = useState("November 2026");
  const filtered = courses.filter((c) => selected === "All courses" || c.code === selected);
  const rows = [{ date: "Nov 16, 2026", course: "CS-301", title: "Data Structures & Algorithms", status: "Present" }, { date: "Nov 13, 2026", course: "CS-304", title: "Web Engineering", status: "Present" }, { date: "Nov 12, 2026", course: "CS-302", title: "Database Systems", status: "Present" }, { date: "Nov 11, 2026", course: "CS-303", title: "Operating Systems", status: "Absent" }, { date: "Nov 10, 2026", course: "CS-301", title: "Data Structures & Algorithms", status: "Present" }];
  return <div className="space-y-5"><SectionHeading eyebrow="My academics" title="Attendance" description="Review your attendance record and monitor course-wise attendance eligibility." /><div className="grid gap-3 sm:grid-cols-3"><StatCard title="Overall attendance" value="87.5%" note="Across all enrolled courses" icon={Activity} tone="bg-emerald-50 text-emerald-600" trend="+2.4% " /><StatCard title="Classes attended" value="42 / 48" note="Six absences recorded" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-700" /><StatCard title="Minimum required" value="75%" note="University attendance policy" icon={ShieldCheck} tone="bg-violet-50 text-violet-600" /></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display font-extrabold">Course-wise attendance</h3><p className="mt-1 text-xs text-slate-400">Current semester summary</p></div><select value={selected} onChange={(e) => setSelected(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none"><option>All courses</option>{courses.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</select></div><div className="space-y-5">{filtered.map((c) => <div key={c.code}><div className="mb-2 flex items-center justify-between gap-2"><div><p className="text-xs font-extrabold">{c.title}</p><p className="mt-1 text-[10px] text-slate-400">{c.code} · 12 of 14 classes attended</p></div><span className={`text-sm font-extrabold ${c.attendance < 75 ? "text-rose-600" : "text-emerald-700"}`}>{c.attendance}%</span></div><div className="h-2 rounded-full bg-slate-100"><div className={`h-full rounded-full ${c.attendance < 75 ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${c.attendance}%` }} /></div><p className="mt-1.5 text-[10px] text-slate-400">{c.attendance >= 75 ? "Eligible based on current attendance" : "Below minimum attendance requirement"}</p></div>)}</div></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display font-extrabold">Attendance history</h3><p className="mt-1 text-xs text-slate-400">Recent recorded sessions</p></div><select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs"><option>November 2026</option><option>October 2026</option><option>September 2026</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400"><th className="pb-3 font-bold">Date</th><th className="pb-3 font-bold">Course</th><th className="pb-3 font-bold">Class</th><th className="pb-3 text-right font-bold">Status</th></tr></thead><tbody>{rows.filter((r) => selected === "All courses" || r.course === selected).map((r) => <tr key={r.date + r.course} className="border-b border-slate-50 text-xs"><td className="py-3 font-semibold">{r.date}</td><td className="py-3 text-slate-500">{r.course}</td><td className="py-3">{r.title}</td><td className="py-3 text-right"><StatusPill status={r.status} /></td></tr>)}</tbody></table></div></div></div>;
}
function ResultsPage() {
  const results = [{ code: "CS-301", title: "Data Structures & Algorithms", credits: 4, marks: 88, grade: "A", gp: 4.0 }, { code: "CS-302", title: "Database Systems", credits: 4, marks: 82, grade: "A-", gp: 3.7 }, { code: "CS-303", title: "Operating Systems", credits: 3, marks: 78, grade: "B+", gp: 3.3 }, { code: "CS-304", title: "Web Engineering", credits: 3, marks: 91, grade: "A", gp: 4.0 }];
  return <div className="space-y-5"><SectionHeading eyebrow="My academics" title="Results & Transcript" description="View your semester performance, grade points and academic standing." action={<button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><Download size={15} /> Print transcript</button>} /><div className="grid gap-3 sm:grid-cols-3"><StatCard title="Cumulative GPA" value="3.62" note="Across completed semesters" icon={BarChart3} tone="bg-emerald-50 text-emerald-700" trend="+0.14 " /><StatCard title="Semester GPA" value="3.71" note="Fall 2026 · provisional" icon={GraduationCap} tone="bg-violet-50 text-violet-600" /><StatCard title="Completed credit hours" value="54" note="Out of 133 required" icon={BookMarked} tone="bg-emerald-50 text-emerald-600" /></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-display font-extrabold">Fall 2026 · Semester result</h3><p className="mt-1 text-xs text-slate-400">BS Computer Science · Semester 5</p></div><span className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-700">Provisional result</span></div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400"><th className="pb-3">Course</th><th className="pb-3">Credit hours</th><th className="pb-3">Marks</th><th className="pb-3">Grade</th><th className="pb-3 text-right">Grade points</th></tr></thead><tbody>{results.map((r) => <tr key={r.code} className="border-b border-slate-50 text-xs"><td className="py-4"><p className="font-extrabold">{r.title}</p><p className="mt-1 text-[10px] text-slate-400">{r.code}</p></td><td>{r.credits}</td><td><div className="flex items-center gap-2"><span>{r.marks}%</span><div className="h-1.5 w-16 rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand" style={{ width: `${r.marks}%` }} /></div></div></td><td><span className="rounded-lg bg-emerald-50 px-2 py-1 font-extrabold text-emerald-700">{r.grade}</span></td><td className="text-right font-bold">{r.gp.toFixed(2)}</td></tr>)}</tbody></table></div><div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3"><Detail label="Semester GPA" value="3.71 / 4.00" /><Detail label="Cumulative CGPA" value="3.62 / 4.00" /><Detail label="Academic standing" value="Good standing" /></div><p className="mt-4 text-[10px] leading-5 text-slate-400">Demo academic results for interface development. Official GPA/CGPA must be calculated from verified grade records and the university's approved grading policy.</p></div></div>;
}
function TimetablePage() {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const slots = [{ time: "09:00 - 10:30", day: "Monday", course: "Data Structures & Algorithms", room: "Lab 04", code: "CS-301", color: "bg-emerald-50 border-emerald-100 text-emerald-800" }, { time: "11:00 - 12:30", day: "Tuesday", course: "Database Systems", room: "Room 208", code: "CS-302", color: "bg-violet-50 border-violet-100 text-violet-800" }, { time: "10:00 - 11:30", day: "Wednesday", course: "Operating Systems", room: "Room 105", code: "CS-303", color: "bg-amber-50 border-amber-100 text-amber-800" }, { time: "13:00 - 14:30", day: "Thursday", course: "Web Engineering", room: "Lab 02", code: "CS-304", color: "bg-emerald-50 border-emerald-100 text-emerald-800" }, { time: "09:00 - 10:00", day: "Friday", course: "Database Systems Tutorial", room: "Room 210", code: "CS-302", color: "bg-violet-50 border-violet-100 text-violet-800" }];
  return <div className="space-y-5"><SectionHeading eyebrow="My academics" title="Class Timetable" description="Your weekly class schedule for Fall 2026." action={<span className="rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-600 ring-1 ring-slate-200">Fall 2026 · Semester 5</span>} /><div className="grid gap-3 sm:grid-cols-3"><StatCard title="Weekly classes" value="05" note="Scheduled sessions" icon={CalendarDays} tone="bg-emerald-50 text-emerald-700" /><StatCard title="Class hours" value="7.5 hrs" note="Per week" icon={Clock3} tone="bg-violet-50 text-violet-600" /><StatCard title="Free days" value="02" note="Saturday and Sunday" icon={Sparkles} tone="bg-emerald-50 text-emerald-600" /></div><div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6"><div className="mb-4 flex items-center justify-between"><h3 className="font-display font-extrabold">Weekly schedule</h3><span className="text-[10px] text-slate-400">All times in Pakistan Standard Time</span></div><div className="grid min-w-[720px] grid-cols-[110px_repeat(5,minmax(120px,1fr))] gap-2"><div className="p-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Time</div>{days.map((day) => <div key={day} className="rounded-lg bg-slate-50 p-3 text-center text-xs font-extrabold">{day}</div>)}{["09:00 - 10:30", "10:00 - 11:30", "11:00 - 12:30", "13:00 - 14:30"].map((time) => <><div key={time + "label"} className="flex items-start pt-3 text-[10px] font-bold text-slate-400">{time}</div>{days.map((day) => { const item = slots.find((s) => s.day === day && s.time === time); return <div key={time + day} className="min-h-24 rounded-xl border border-dashed border-slate-100 p-1.5">{item && <div className={`h-full rounded-lg border p-2 ${item.color}`}><p className="text-[9px] font-extrabold">{item.code}</p><p className="mt-1 text-[10px] font-extrabold leading-4">{item.course}</p><p className="mt-2 text-[9px] opacity-70">{item.room}</p></div>}</div>})}</>)}</div></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5"><h3 className="font-display font-extrabold">Academic calendar</h3><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><CalendarEvent date="Nov 23" title="Mid-semester assessments" state="Upcoming" /><CalendarEvent date="Dec 07" title="Project submission week" state="Upcoming" /><CalendarEvent date="Dec 14" title="Final examinations begin" state="Scheduled" /><CalendarEvent date="Jan 05" title="Semester break" state="Scheduled" /></div></div></div>;
}
function CalendarEvent({ date, title, state }: { date: string; title: string; state: string }) { return <div className="flex gap-3 rounded-xl bg-slate-50 p-3"><div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-white text-brand shadow-sm"><span className="text-[9px] font-bold uppercase">{date.split(" ")[0]}</span><span className="text-sm font-extrabold">{date.split(" ")[1]}</span></div><div><p className="text-xs font-extrabold">{title}</p><p className="mt-1 text-[10px] text-slate-400">{state}</p></div></div>; }
function FeesPage({ toast }: { toast: (message: string) => void }) {
  const dispatch = useAppDispatch();
  const finance = useAppSelector((state) => state.financeWorkspace);
  const studentId = "STU-2024-0186";
  const voucher = finance.vouchers.find((item) => item.studentId === studentId && item.amount > item.paidAmount);
  const history = finance.payments.filter((item) => item.studentId === studentId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const [proofReference, setProofReference] = useState("");
  const [proofAmount, setProofAmount] = useState("");
  const [method, setMethod] = useState<"Bank Deposit" | "Bank Transfer" | "Cash" | "Cheque">("Bank Transfer");
  const [proofFileName, setProofFileName] = useState("");
  const [showSubmit, setShowSubmit] = useState(false);
  const outstanding = voucher ? Math.max(0, voucher.amount - voucher.paidAmount) : 0;
  const paid = finance.vouchers.filter((item) => item.studentId === studentId).reduce((sum, item) => sum + item.paidAmount, 0);
  const submitProof = () => {
    if (!voucher || !proofReference.trim() || !Number.isFinite(Number(proofAmount)) || Number(proofAmount) <= 0 || Number(proofAmount) > outstanding) return;
    dispatch(addFinancePayment({
      id: `pay-student-${Date.now()}`,
      reference: proofReference.trim(),
      studentId,
      studentName: "Ali Raza",
      voucherNumber: voucher.voucherNumber,
      amount: Number(proofAmount),
      method,
      submittedAt: new Date().toISOString().slice(0, 10),
      proofFileName: proofFileName || undefined,
      status: "Pending Verification",
    }));
    setProofReference("");
    setProofAmount("");
    setProofFileName("");
    setShowSubmit(false);
    toast("Payment proof submitted. Finance will verify it before your balance changes.");
  };
  return <div className="space-y-5">
    <SectionHeading eyebrow="Student services" title="Fees & Payments" description="Your vouchers, verified payments and outstanding balance are supplied by the University Finance workspace." />
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard title="Outstanding balance" value={money(outstanding)} note={voucher ? `Due ${new Date(`${voucher.dueDate}T00:00:00`).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}` : "No outstanding vouchers"} icon={CreditCard} tone="bg-amber-50 text-amber-600" />
      <StatCard title="Paid this account" value={money(paid)} note="Verified Finance payments" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
      <StatCard title="Pending verification" value={String(history.filter((item) => item.status === "Pending Verification").length)} note="Submitted payment claims" icon={Clock3} tone="bg-violet-50 text-violet-600" />
    </div>
    {voucher ? <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div><h3 className="font-display font-extrabold">Current fee voucher</h3><p className="mt-1 text-xs text-slate-400">Voucher # {voucher.voucherNumber} · {voucher.session} · {voucher.semester}</p></div>
        <span className={`w-fit rounded-full px-3 py-1.5 text-[10px] font-extrabold ${voucher.status === "Paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{voucher.status}</span>
      </div>
      <div className="mt-5 grid gap-4 border-y border-dashed border-slate-200 py-5 sm:grid-cols-2">
        <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Amount outstanding</p><p className="mt-1 font-display text-3xl font-extrabold">{money(outstanding)}</p><p className="mt-1 text-[10px] text-slate-400">Due date: {voucher.dueDate}</p></div>
        <div className="flex items-center sm:justify-end"><button onClick={() => setShowSubmit(true)} disabled={outstanding <= 0} className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-3 text-xs font-extrabold text-white hover:bg-brand-dark disabled:opacity-40">Submit payment proof <ExternalLink size={14} /></button></div>
      </div>
      <div className="mt-5 space-y-3"><FeeLine label="Voucher total" value={money(voucher.amount)} /><FeeLine label="Verified payments" value={money(voucher.paidAmount)} /><div className="border-t border-slate-100 pt-3"><FeeLine label="Remaining balance" value={money(outstanding)} strong /></div></div>
    </div> : <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5 text-sm text-emerald-800">You have no outstanding fee vouchers.</div>}
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"><h3 className="font-display font-extrabold">Payment history</h3><div className="mt-4 space-y-3">{history.length ? history.map((item) => <div key={item.id} className="flex items-center gap-3"><div className={`flex size-10 items-center justify-center rounded-xl ${item.status === "Verified" ? "bg-emerald-50 text-emerald-600" : item.status === "Rejected" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"}`}>{item.status === "Verified" ? <Check size={18} /> : <Clock3 size={18}/>}</div><div className="min-w-0 flex-1"><p className="text-xs font-extrabold">{item.method} · {item.reference}</p><p className="mt-1 text-[10px] text-slate-400">{item.submittedAt} · {item.voucherNumber} · {item.status}</p></div><p className="text-xs font-extrabold">{money(item.amount)}</p></div>) : <p className="py-5 text-xs text-slate-400">No payments have been submitted yet.</p>}</div><p className="mt-4 text-[10px] text-slate-400">Payment claims remain pending until a Finance Officer verifies the bank or cash record. Only verified payments reduce your outstanding balance.</p></div>
    {showSubmit && <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/40 p-4"><div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><div><h3 className="font-display font-extrabold">Submit payment proof</h3><p className="mt-1 text-xs text-slate-500">Finance will manually verify this payment.</p></div><button onClick={() => setShowSubmit(false)} aria-label="Close" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={16}/></button></div><div className="mt-5 space-y-3"><label className="block text-xs font-semibold text-slate-600">Bank / receipt reference<input value={proofReference} onChange={(event) => setProofReference(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" placeholder="Enter transaction reference"/></label><label className="block text-xs font-semibold text-slate-600">Amount (PKR)<input type="number" min="1" max={outstanding} value={proofAmount} onChange={(event) => setProofAmount(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm" placeholder={`Maximum ${outstanding}`}/></label><label className="block text-xs font-semibold text-slate-600">Payment method<select value={method} onChange={(event) => setMethod(event.target.value as typeof method)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option>Bank Transfer</option><option>Bank Deposit</option><option>Cash</option><option>Cheque</option></select></label><label className="block text-xs font-semibold text-slate-600">Payment proof attachment<input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(event) => setProofFileName(event.target.files?.[0]?.name ?? "")} className="mt-1.5 block w-full rounded-lg border border-slate-200 p-2 text-xs"/><span className="mt-1 block text-[10px] font-normal text-slate-400">{proofFileName || "Optional · demo stores filename only"}</span></label><div className="flex justify-end gap-2 pt-2"><button onClick={() => setShowSubmit(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">Cancel</button><button disabled={!proofReference.trim() || Number(proofAmount) <= 0 || Number(proofAmount) > outstanding} onClick={submitProof} className="rounded-lg bg-brand px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-40">Submit for verification</button></div></div></div></div>}
  </div>;
}
function FeeLine({ label, value, strong }: { label: string; value: string; strong?: boolean }) { return <div className={`flex justify-between gap-3 text-xs ${strong ? "font-extrabold text-slate-900" : "text-slate-500"}`}><span>{label}</span><span>{value}</span></div>; }
function ProfilePage({ name, setName, editing, setEditing, toast }: { name: string; setName: (value: string) => void; editing: boolean; setEditing: (value: boolean) => void; toast: (message: string) => void }) {
  const [draft, setDraft] = useState(name);
  return <div className="space-y-5"><SectionHeading eyebrow="Student services" title="My Profile" description="Your student identity and personal information." action={editing ? <div className="flex gap-2"><button onClick={() => { setDraft(name); setEditing(false); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold">Cancel</button><button onClick={() => { setName(draft); setEditing(false); toast("Demo profile updated in this session."); }} className="rounded-xl bg-brand px-4 py-2.5 text-xs font-extrabold text-white">Save changes</button></div> : <button onClick={() => { setDraft(name); setEditing(true); }} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold hover:bg-slate-50">Edit profile</button>} /><div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white"><div className="h-28 bg-gradient-to-r from-emerald-700 via-emerald-600 to-violet-500" /><div className="px-5 pb-6 sm:px-7"><div className="-mt-10 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="flex size-20 items-center justify-center rounded-2xl border-4 border-white bg-emerald-100 text-2xl font-extrabold text-emerald-700">AR</div><div className="pb-1"><h3 className="font-display text-lg font-extrabold">{name}</h3><p className="text-xs text-slate-400">Student ID: STU-2024-0186 · Active student</p></div><span className="mb-1 w-fit rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-extrabold text-emerald-700 sm:ml-auto">Active</span></div><div className="mt-7 grid gap-5 md:grid-cols-2">{editing ? <div className="md:col-span-2"><label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full name</label><input value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand" /></div> : null}<Detail label="Registration number" value="STU-2024-0186" /><Detail label="National ID" value="XXXXX-XXXXXXX-X" /><Detail label="Program" value="BS Computer Science" /><Detail label="Faculty" value="Faculty of Computing & IT" /><Detail label="Current semester" value="Semester 5 · Fall 2026" /><Detail label="Section" value="BSCS-5A" /><Detail label="Email address" value="ali.student@example.edu.pk" /><Detail label="Phone number" value="+92 300 0000000" /><Detail label="Campus" value="Main Campus, Lahore" /><Detail label="Enrollment date" value="September 2024" /></div></div></div><div className="grid gap-4 md:grid-cols-2"><div className="rounded-2xl border border-slate-200/80 bg-white p-5"><div className="flex items-center gap-2"><ShieldCheck className="text-brand" size={18} /><h3 className="font-display text-sm font-extrabold">Account security</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Your account security settings will be available when university authentication is connected.</p><button onClick={() => toast("Password management requires the authentication service.")} className="mt-4 text-xs font-extrabold text-brand">Manage password <ArrowRight className="ml-1 inline" size={13} /></button></div><div className="rounded-2xl border border-slate-200/80 bg-white p-5"><div className="flex items-center gap-2"><Settings className="text-brand" size={18} /><h3 className="font-display text-sm font-extrabold">Personal preferences</h3></div><p className="mt-2 text-xs leading-5 text-slate-500">Language, accessibility and portal preferences will be configurable here.</p><button onClick={() => toast("Preference settings are planned for a later iteration.")} className="mt-4 text-xs font-extrabold text-brand">Portal preferences <ArrowRight className="ml-1 inline" size={13} /></button></div></div></div>;
}
function Detail({ label, value }: { label: string; value: string }) { return <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1.5 text-sm font-bold text-slate-700">{value}</p></div>; }
function EmptyState({ title, text }: { title: string; text: string }) { return <div className="py-10 text-center"><div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"><FileText size={20} /></div><p className="mt-3 text-sm font-extrabold">{title}</p><p className="mt-1 text-xs text-slate-400">{text}</p></div>; }
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) { return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><h3 className="font-display text-lg font-extrabold">{title}</h3><button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div>{children}</div></div>; }
