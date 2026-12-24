import { Link } from 'react-router-dom';
import { MapPinOff } from 'lucide-react';
import { Button, EmptyState } from '@/shared/ui';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';

/** A wrong address says so and links back; it never shows another page in its place — docs/14 v5.0. */
export function PortalNotFound({ title = 'This page does not exist', description = 'The address may be old or mistyped.', to, back }) {
  useDocumentTitle('Not found');
  return <EmptyState icon={MapPinOff} title={title} description={description} className="bg-white py-20" action={<Button asChild variant="secondary"><Link to={to}>{back}</Link></Button>} />;
}
