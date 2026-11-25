import type { ReactNode } from "react";
import { GraduationCap, LayoutDashboard, Settings2, Users } from "lucide-react";
import Dashboard from "@/apps/campus-erp/modules/dashboard/Dashboard";
import CourseCatalog from "@/apps/campus-erp/modules/catalog/CourseCatalog";
import GradingPoliciesPage from "@/apps/campus-erp/modules/academic/GradingPoliciesPage";
import TimetablePage from "@/apps/campus-erp/modules/academic/TimetablePage";
import AcademicStructureResourcePage from "@/apps/campus-erp/modules/org/AcademicStructureResourcePage";
import CurriculumOfferingsPage from "@/apps/campus-erp/modules/academic/CurriculumOfferingsPage";
import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";

type Leaf = { key: string; label: string; page: ReactNode };
type Item = { key: string; label: string; icon: typeof Users; page?: ReactNode; children?: Leaf[] };
const GROUPS: { label: string; items: Item[] }[] = [
  { label: "Overview", items: [{ key: "dash", label: "Academic Dashboard", icon: LayoutDashboard, page: <Dashboard /> }] },
  { label: "Academic Planning", items: [
    { key: "setup", label: "University Structure", icon: Settings2, children: [
      { key: "setup-institution", label: "University Profile", page: <AcademicStructureResourcePage kind="institution" /> },
      { key: "setup-org", label: "Faculties & Departments", page: <div className="space-y-6"><AcademicStructureResourcePage kind="faculties" /><AcademicStructureResourcePage kind="departments" /></div> },
      { key: "setup-program-master", label: "Degree Programmes", page: <AcademicStructureResourcePage kind="programmes" /> },
      { key: "setup-sessions", label: "Academic Sessions", page: <div className="space-y-6"><AcademicStructureResourcePage kind="admissionSessions" /><AcademicStructureResourcePage kind="academicYears" /><AcademicStructureResourcePage kind="semesters" /><AcademicStructureResourcePage kind="calendarWindows" /></div> },
      { key: "setup-rooms", label: "Rooms", page: <AcademicStructureResourcePage kind="rooms" /> },
      { key: "setup-facilities", label: "Facilities", page: <ModuleNotConnectedPage title="Campus facilities" description="Facility records are not connected to a backend endpoint yet." plannedContent={["Buildings and blocks", "Campus services and facility inventory", "Maintenance and utilities"]} /> },
      { key: "setup-batches", label: "Student Batches", page: <AcademicStructureResourcePage kind="cohorts" /> },
      { key: "setup-sections", label: "Class Sections", page: <AcademicStructureResourcePage kind="sections" /> },
      { key: "setup-degree", label: "Degree Framework", page: <div className="space-y-6"><AcademicStructureResourcePage kind="degreeTypes" /><AcademicStructureResourcePage kind="degrees" /></div> }] },
    { key: "academic-delivery", label: "Academic Delivery", icon: GraduationCap, children: [
      { key: "setup-cat", label: "Course Catalogue & Prerequisites", page: <CourseCatalog /> },
      { key: "setup-acad", label: "Curriculum & Course Offerings", page: <CurriculumOfferingsPage /> },
      { key: "setup-grading", label: "Grading & Assessment Policies", page: <GradingPoliciesPage /> },
      { key: "setup-timetable", label: "Timetable & Class Scheduling", page: <TimetablePage /> }] }] },
];
const LEAVES: Leaf[] = GROUPS.flatMap((group) => group.items.flatMap((item) => item.children ?? (item.page ? [{ key: item.key, label: item.label, page: item.page }] : [])));

export function CampusERPPage({ pageKey = "dash" }: { pageKey?: string }) {
  const current = LEAVES.find((item) => item.key === pageKey) ?? LEAVES[0];
  return <>{current.page}</>;
}

export default CampusERPPage;
