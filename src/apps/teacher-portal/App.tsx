import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { ModuleNotConnectedPage } from "@/components/ModuleNotConnectedPage";

export default function App() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <ModuleNotConnectedPage
        title="Teacher learning portal"
        description="Teaching and learning records are not connected to the backend yet. No sample courses, assignments, students, or marks are shown."
        plannedContent={["Assigned courses and sections", "Course materials and announcements", "Assessments, submissions, and results"]}
      />
      <section className="mx-auto max-w-4xl">
        <ChangePasswordForm role="teacher" />
      </section>
    </div>
  );
}
