import { ModuleNotConnectedPage } from '@/components/ModuleNotConnectedPage';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';

export default function StudentPortalApp() {
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <ModuleNotConnectedPage
        title="Student learning portal"
        description="The student learning management portal is not connected to a backend module."
        plannedContent={['Course materials and learning activities', 'Student submissions and feedback', 'Course announcements and progress']}
      />
      <section className="mx-auto max-w-4xl">
        <ChangePasswordForm role="student" />
      </section>
    </div>
  );
}
