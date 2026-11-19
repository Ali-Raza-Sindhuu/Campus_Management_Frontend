import { ReactNode, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronDown, ClipboardList, GraduationCap, LayoutDashboard, Menu, Search, Settings2, Users, X } from "lucide-react";
import { useAppSelector } from "@/apps/campus-erp/store";
import Dashboard from "@/apps/campus-erp/modules/dashboard/Dashboard";
import Step1 from "@/apps/campus-erp/modules/step1/Step1";
import OrgPage from "@/apps/campus-erp/modules/org/OrgPage";
import InstitutionPage from "@/apps/campus-erp/modules/org/InstitutionPage";
import ProgramMasterTab from "@/apps/campus-erp/modules/org/ProgramMasterTab";
import AcademicSessionsPage from "@/apps/campus-erp/modules/org/AcademicSessionsPage";
import SectionsPage from "@/apps/campus-erp/modules/programs/SectionsPage";
import DegreePage from "@/apps/campus-erp/modules/degrees/DegreePage";
import ProgramsPage from "@/apps/campus-erp/modules/programs/ProgramsPage";
import CourseCatalog from "@/apps/campus-erp/modules/catalog/CourseCatalog";
import Step3 from "@/apps/campus-erp/modules/step3/Step3";
import Step4 from "@/apps/campus-erp/modules/step4/Step4";
import GradingPoliciesPage from "@/apps/campus-erp/modules/academic/GradingPoliciesPage";
import TimetablePage from "@/apps/campus-erp/modules/academic/TimetablePage";
import AdmissionManagementPage from "@/apps/campus-erp/modules/admissions/AdmissionManagementPage";

type Leaf = { key: string; label: string; page: ReactNode };
type Item = { key: string; label: string; icon: typeof Users; page?: ReactNode; children?: Leaf[] };
const GROUPS: { label: string; items: Item[] }[] = [
  { label: "Overview", items: [{ key: "dash", label: "Academic Dashboard", icon: LayoutDashboard, page: <Dashboard /> }] },
  { label: "Academic Planning", items: [
    { key: "setup", label: "University Structure", icon: Settings2, children: [
      { key: "setup-institution", label: "University Profile", page: <InstitutionPage /> },
      { key: "setup-org", label: "Faculties & Departments", page: <OrgPage /> },
      { key: "setup-program-master", label: "Degree Programmes", page: <ProgramMasterTab /> },
      { key: "setup-sessions", label: "Academic Sessions", page: <AcademicSessionsPage /> },
      { key: "setup-batches", label: "Student Batches", page: <ProgramsPage /> },
      { key: "setup-sections", label: "Class Sections", page: <SectionsPage /> },
      { key: "setup-degree", label: "Degree Framework", page: <DegreePage /> }] },
    { key: "academic-delivery", label: "Academic Delivery", icon: GraduationCap, children: [
      { key: "setup-cat", label: "Course Catalogue & Prerequisites", page: <CourseCatalog /> },
      { key: "setup-acad", label: "Curriculum & Academic Calendar", page: <Step1 /> },
      { key: "setup-grading", label: "Grading & Assessment Policies", page: <GradingPoliciesPage /> },
      { key: "setup-timetable", label: "Timetable & Class Scheduling", page: <TimetablePage /> }] }] },
  { label: "Admissions & Students", items: [
    { key: "adm", label: "Admissions Management", icon: ClipboardList, children: [
      { key: "adm-workflow", label: "Applicant Management", page: <AdmissionManagementPage /> },
      { key: "adm-desk", label: "Walk-in Admissions Desk", page: <Step3 /> }] },
    { key: "stu", label: "Student Lifecycle", icon: Users, page: <Step4 /> }] },
];
const LEAVES: Leaf[] = GROUPS.flatMap((g) => g.items.flatMap((i) => i.children ?? [{ key: i.key, label: i.label, page: i.page }]));

function NavBtn({ on, label, Icon, id, sub, onClick, trail }: { on: boolean; label: string; Icon?: typeof Users; id: string; sub?: boolean; onClick: () => void; trail?: ReactNode }) {
  return (
    <button onClick={onClick} className={`relative flex w-full items-center gap-3 rounded-full py-2.5 pr-3 text-left text-sm font-medium transition-colors ${sub ? "pl-10" : "pl-3"} ${on ? "text-white" : "text-ink/70 hover:bg-ink/5"}`}>
      {on && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
      {Icon && <Icon className={`relative size-4 shrink-0 ${on ? "text-brand" : ""}`} />}<span className="relative flex-1">{label}</span>{trail}
    </button>
  );
}
function NavList({ page, go, id }: { page: string; go: (k: string) => void; id: string }) {
  const [ex, setEx] = useState<Record<string, boolean>>({ setup: true, people: true, facilities: true, adm: true });
  return (
    <nav className="space-y-5">{GROUPS.map((g) => (
      <div key={g.label}><p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink/50">{g.label}</p>
        <div className="space-y-1">{g.items.map((it) => it.children ? (
          <div key={it.key}>
            <button onClick={() => setEx({ ...ex, [it.key]: !ex[it.key] })} aria-expanded={!!ex[it.key]} className={`flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium hover:bg-ink/5 ${it.children.some((c) => c.key === page) ? "text-ink" : "text-ink/70"}`}>
              <it.icon className="size-4" /><span className="flex-1 text-left">{it.label}</span><ChevronDown className={`size-4 transition-transform ${ex[it.key] ? "rotate-180" : ""}`} /></button>
            {ex[it.key] && <div className="mt-1 space-y-1">{it.children.map((c) => <NavBtn key={c.key} sub on={page === c.key} label={c.label} id={id} onClick={() => go(c.key)} />)}</div>}
          </div>
        ) : <NavBtn key={it.key} on={page === it.key} label={it.label} Icon={it.icon} id={id} onClick={() => go(it.key)} />)}</div></div>))}</nav>
  );
}
const Logo = () => (<div className="mb-6 flex items-center gap-2.5 px-2"><span className="grid size-9 place-items-center rounded-xl bg-ink text-brand"><GraduationCap className="size-5" /></span><span className="font-semibold tracking-tight">Academic Management</span></div>);

export default function App() {
  const { role, programs, courses } = useAppSelector((s) => s.erp);
  const [page, setPage] = useState(() => typeof window !== "undefined" && LEAVES.some((x) => x.key === window.location.hash.slice(1)) ? window.location.hash.slice(1) : "dash"), [open, setOpen] = useState(false), [q, setQ] = useState("");
  useEffect(() => { const onHash = () => { const key = window.location.hash.slice(1); if (LEAVES.some((x) => x.key === key)) setPage(key); }; window.addEventListener("hashchange", onHash); return () => window.removeEventListener("hashchange", onHash); }, []);
  const cur = LEAVES.find((i) => i.key === page)!;
  const go = (k: string) => { setPage(k); window.location.hash = k; setOpen(false); };
  const hits = useMemo(() => q.trim().length < 2 ? [] : [
    ...programs.filter((p) => (p.code + p.title).toLowerCase().includes(q.toLowerCase())).map((p) => `Program · ${p.code} ${p.title}`),
    ...courses.filter((c) => (c.code + c.title).toLowerCase().includes(q.toLowerCase())).map((c) => `Course · ${c.code} ${c.title}`),
  ].slice(0, 6), [q, programs, courses]);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="flex min-h-screen gap-3 p-3">
      <aside className="sticky top-3 hidden h-[calc(100vh-1.5rem)] w-64 shrink-0 overflow-y-auto rounded-3xl bg-white p-4 shadow-sm ring-1 ring-ink/5 lg:block"><Logo /><NavList page={page} go={go} id="pill-d" /></aside>
      <AnimatePresence>{open && (<>
        <motion.div key="o" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-ink/40 lg:hidden" />
        <motion.aside key="s" initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "tween", duration: 0.2 }} className="fixed inset-y-3 left-3 z-50 w-64 overflow-y-auto rounded-3xl bg-white p-4 shadow-xl lg:hidden">
          <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-ink/5"><X className="size-4" /></button><Logo /><NavList page={page} go={go} id="pill-m" /></motion.aside></>)}</AnimatePresence>
      <div className="min-w-0 flex-1 space-y-3">
        <header className="flex flex-wrap items-center gap-3 px-1 py-1">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full bg-white shadow-sm ring-1 ring-ink/5 lg:hidden"><Menu className="size-4" /></button>
          <div><h1 className="text-xl font-semibold tracking-tight">{cur.label}</h1><p className="text-xs text-ink/60">{today}</p></div>
          <div className="relative ml-auto w-full max-w-xs sm:w-72"><Search className="absolute left-3.5 top-3 size-4 text-ink/50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search programs, courses" className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-sm shadow-sm outline-none ring-1 ring-ink/5 focus:ring-brand" />
            {hits.length > 0 && <ul className="absolute z-30 mt-2 w-full rounded-2xl bg-white p-1.5 text-sm shadow-lg ring-1 ring-ink/5">{hits.map((h) => <li key={h} className="rounded-full px-3 py-1.5 hover:bg-ink/5">{h}</li>)}</ul>}</div>
          <Link to="/admin/dashboard" className="inline-flex h-10 items-center rounded-full bg-white px-4 text-xs font-semibold text-ink shadow-sm ring-1 ring-ink/5 transition hover:bg-ink/5">All applications</Link>
          <button aria-label="Notifications" className="relative grid size-10 place-items-center rounded-full bg-white shadow-sm ring-1 ring-ink/5"><Bell className="size-4" /><span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-brand" /></button>
          <span className="grid size-10 place-items-center rounded-full bg-ink text-xs font-semibold text-white">{role.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
        </header>
        <AnimatePresence mode="wait"><motion.main key={page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>{cur.page}</motion.main></AnimatePresence>
      </div>
    </div>
  );
}


export function CampusERPPage({ pageKey = "dash" }: { pageKey?: string }) {
  const current = LEAVES.find((item) => item.key === pageKey) ?? LEAVES[0];
  return <>{current.page}</>;
}
