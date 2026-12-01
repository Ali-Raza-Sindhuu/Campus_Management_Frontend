import { useParams } from 'react-router-dom';
import { AcademicCrudPage } from './shared/AcademicCrudPage';
import { facultiesConfig } from './shared/facultiesConfig';
import { departmentsConfig } from './shared/departmentsConfig';
import { programsConfig } from './shared/programsConfig';
import { specializationsConfig } from './shared/specializationsConfig';
import { AcademicModulePage } from './AcademicModulePage';

export function AcademicResourcePage({ resourceOverride }: { resourceOverride?: string } = {}) {
  const { resource: routeResource } = useParams<{ resource: string }>();
  const resource = resourceOverride ?? routeResource;
  if (resource === 'faculties') return <AcademicCrudPage key={resource} config={facultiesConfig} />;
  if (resource === 'departments') return <AcademicCrudPage key={resource} config={departmentsConfig} />;
  if (resource === 'programs') return <AcademicCrudPage key={resource} config={programsConfig} />;
  if (resource === 'specializations') return <AcademicCrudPage key={resource} config={specializationsConfig} />;
  return <AcademicModulePage />;
}
