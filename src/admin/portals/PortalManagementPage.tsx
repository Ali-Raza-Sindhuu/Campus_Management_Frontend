import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";

export function PortalManagementPage({ kind }: { kind: "student" | "teacher" }) {
  const isStudent = kind === "student";
  return <ModuleNotConnectedPage
    title={isStudent ? "Student LMS" : "Teacher LMS"}
    description={`${isStudent ? "Student" : "Teacher"} learning-management data is not connected to a backend module yet.`}
    plannedContent={isStudent
      ? ["Course and class access", "Learning resources and assignments", "Examinations, attendance and results"]
      : ["Teaching courses and class rosters", "Assignments, resources and examinations", "Attendance and marks"]}
  />;
}
