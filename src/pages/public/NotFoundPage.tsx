import { Link } from 'react-router-dom';
import { PageHero } from '@/components/shared/PageHero';
import { ctaSecondary } from '@/lib/theme';

export function NotFoundPage() {
  return (
    <PageHero
      title="Page not found"
      description="The page you are looking for does not exist or has moved."
      actions={
        <Link to="/" className={ctaSecondary}>
          Return to the home page
        </Link>
      }
    />
  );
}
