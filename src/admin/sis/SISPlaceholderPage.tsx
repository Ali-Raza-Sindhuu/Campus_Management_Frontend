import { useLocation } from 'react-router-dom';
import { LayoutList } from 'lucide-react';
import { Breadcrumbs } from '@/admin/academic/shared/Breadcrumbs';
import { EmptyState } from '@/components/ui/empty-state';
import { paths } from '@/routes/paths';
import '@/admin/academic/academic-design.css';

type SISPage = { title: string; group: string; description: string };

const SIS_PAGES: Record<string, SISPage> = {
  [paths.admin.sis.dashboard]: { title: 'SIS Dashboard', group: 'SIS Module', description: 'A central view of student records and lifecycle operations.' },
  [paths.admin.sis.students]: { title: 'Students', group: 'Student Records', description: 'Search and manage the university student record.' },
  [paths.admin.sis.guardians]: { title: 'Guardians and Contacts', group: 'Student Records', description: 'Maintain guardian relationships and emergency contacts.' },
  [paths.admin.sis.documents]: { title: 'Student Documents', group: 'Student Records', description: 'Review and organize student identity and academic documents.' },
  [paths.admin.sis.corrections]: { title: 'Data Correction Requests', group: 'Student Records', description: 'Review requests to correct protected student data.' },
  [paths.admin.sis.numberRules]: { title: 'Number and ID Rules', group: 'Enrollment Setup', description: 'Configure student, roll and identity number rules.' },
  [paths.admin.sis.allocation]: { title: 'Batch and Section Allocation', group: 'Enrollment Setup', description: 'Allocate students to batches and sections.' },
  [paths.admin.sis.imports]: { title: 'Bulk Import and Update', group: 'Enrollment Setup', description: 'Prepare controlled bulk student data operations.' },
  [paths.admin.sis.statusChanges]: { title: 'Status Changes', group: 'Student Lifecycle', description: 'Process lifecycle status changes with an audit trail.' },
  [paths.admin.sis.transfers]: { title: 'Program and Section Transfers', group: 'Student Lifecycle', description: 'Manage approved program and section transfers.' },
  [paths.admin.sis.standing]: { title: 'Academic Standing', group: 'Student Lifecycle', description: 'Review academic standing and progression outcomes.' },
  [paths.admin.sis.clearance]: { title: 'Graduation and Clearance', group: 'Student Lifecycle', description: 'Coordinate graduation eligibility and clearance checks.' },
  [paths.admin.sis.holds]: { title: 'Student Holds', group: 'Student Services', description: 'Track active holds and their resolution.' },
  [paths.admin.sis.idCards]: { title: 'ID Cards', group: 'Student Services', description: 'Manage student identity card issuance and status.' },
  [paths.admin.sis.medical]: { title: 'Medical Records', group: 'Student Services', description: 'Store and review restricted student medical records.' },
  [paths.admin.sis.discipline]: { title: 'Disciplinary Cases', group: 'Student Services', description: 'Manage student conduct cases and outcomes.' },
  [paths.admin.sis.scholarships]: { title: 'Scholarship Records', group: 'Student Services', description: 'View scholarship awards linked to student records.' },
  [paths.admin.sis.guardianAccess]: { title: 'Guardian Portal Access', group: 'Access and Reports', description: 'Control guardian access to approved student information.' },
  [paths.admin.sis.reports]: { title: 'SIS Reports', group: 'Access and Reports', description: 'Build and export student information reports.' },
  [paths.admin.sis.accessLog]: { title: 'Record Access Log', group: 'Access and Reports', description: 'Review access activity for protected student records.' },
};

export function SISPlaceholderPage() {
  const { pathname } = useLocation();
  const page = SIS_PAGES[pathname] ?? SIS_PAGES[paths.admin.sis.dashboard];

  return (
    <div className="academic-page">
      <header className="academic-page-header">
        <Breadcrumbs items={[{ label: 'SIS Module', href: paths.admin.sis.dashboard }, { label: page.group }, { label: page.title }]} />
        <div className="academic-page-heading">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">SIS Module</p>
            <h1>{page.title}</h1>
            <p>{page.description}</p>
          </div>
        </div>
      </header>
      <div className="academic-page-body academic-stack">
        <EmptyState icon={LayoutList} title="Design pending" description="This SIS page is ready in the admin shell. Its tables, filters and workflows will be designed in the next page slice." className="py-16" />
      </div>
    </div>
  );
}
