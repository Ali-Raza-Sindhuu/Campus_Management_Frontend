import { useInstitution } from './queries';

/** Gives a printed document the university name and the texts of Settings › Documents (ST5). */
export function SiteDoc({ as: Doc, ...props }) {
  const { data } = useInstitution();
  return <Doc {...props} institution={data} />;
}
