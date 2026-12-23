import { useParams } from 'react-router-dom';
import { useCmsPage } from '@/features/content/queries';
import { ErrorState, Skeleton } from '@/shared/ui';
import { PageHero, Section } from '@/shared/ui/public';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { CmsSections } from '../components/CmsSections';
import NotFoundPage from './NotFoundPage';

/** Generic CMS page (campus life, research, hostel, transport, international, privacy, terms) — docs/12. */
export default function CmsPage({ slug: fixed, breadcrumbs = [] }) {
  const params = useParams();
  const slug = fixed ?? params.slug;
  const { data: page, isPending, isError, error, refetch } = useCmsPage(slug);
  useDocumentTitle(page?.seoTitle ?? page?.title);
  if (isPending) return <><Skeleton className="h-64 rounded-none" /><div className="container-page py-16"><Skeleton className="h-96" /></div></>;
  if (isError) return error.status === 404 ? <NotFoundPage /> : <div className="container-page py-16"><ErrorState error={error} onRetry={refetch} /></div>;
  return (
    <>
      <PageHero title={page.title} description={page.subtitle} image={page.heroImageUrl} breadcrumbs={[...breadcrumbs, { label: page.title }]} />
      <Section><CmsSections sections={page.sections} /></Section>
    </>
  );
}
