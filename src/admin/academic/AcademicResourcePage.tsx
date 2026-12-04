import { useParams } from 'react-router-dom';
import { AcademicCrudPage } from './shared/AcademicCrudPage';
import { facultiesConfig } from './shared/facultiesConfig';
import { departmentsConfig } from './shared/departmentsConfig';
import { programsConfig } from './shared/programsConfig';
import { specializationsConfig } from './shared/specializationsConfig';
import { AcademicModulePage } from './AcademicModulePage';
import { AcademicDesignPage } from './AcademicDesignPage';
import { CurriculumWorkspacePage } from '@/modules/academic/curriculum/pages/CurriculumWorkspacePage';
import { PrerequisitesPage } from '@/modules/academic/curriculum/pages/PrerequisitesPage';
import { DegreeLevelsPage } from '@/modules/academic/structure/pages/DegreeLevelsPage';
import { OutcomesPage } from '@/modules/academic/structure/pages/OutcomesPage';
import { AcademicYearsPage } from '@/modules/academic/calendar/pages/AcademicYearsPage';
import { TermsPage } from '@/modules/academic/calendar/pages/TermsPage';
<<<<<<< HEAD
import { PublishingQueuePage } from '@/modules/academic/catalog/components/PublishingQueuePage';
=======
import { CatalogPublishingWorkspacePage } from '@/modules/academic/catalog/pages/CatalogPublishingWorkspacePage';
>>>>>>> 93111e06d7c7f2b3999076f61635e4d170fdc483

const designResources = new Set([
  'courses',
  'curricula',
  'prerequisites',
  'academic-years',
  'terms',
  'offerings',
  'sections',
  'instructors',
  'timetable',
  'batches',
  'registration-windows',
  'add-drop',
  'advisor-approvals',
  'grading-schemes',
  'results',
  'result-approval',
  'transcripts',
]);

export function AcademicResourcePage({ resourceOverride }: { resourceOverride?: string } = {}) {
  const { resource: routeResource } = useParams<{ resource: string }>();
  const resource = resourceOverride ?? routeResource;
  if (resource === 'faculties') return <AcademicCrudPage key={resource} config={facultiesConfig} />;
  if (resource === 'departments') return <AcademicCrudPage key={resource} config={departmentsConfig} />;
  if (resource === 'programs') return <AcademicCrudPage key={resource} config={programsConfig} />;
  if (resource === 'specializations') return <AcademicCrudPage key={resource} config={specializationsConfig} />;
  if (resource === 'degree-levels') return <DegreeLevelsPage />;
  if (resource === 'outcomes') return <OutcomesPage />;
  if (resource === 'curricula') return <CurriculumWorkspacePage />;
  if (resource === 'prerequisites') return <PrerequisitesPage />;
  if (resource === 'academic-years') return <AcademicYearsPage />;
  if (resource === 'terms') return <TermsPage />;
<<<<<<< HEAD
  if (resource === 'publishing-queue') return <PublishingQueuePage />;
=======
  if (resource === 'program-offerings' || resource === 'catalog-pages' || resource === 'publishing-queue') {
    return <CatalogPublishingWorkspacePage resource={resource} />;
  }
>>>>>>> 93111e06d7c7f2b3999076f61635e4d170fdc483
  if (resource && designResources.has(resource)) return <AcademicDesignPage key={resource} resourceOverride={resource} />;
  return <AcademicModulePage />;
}
