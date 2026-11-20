import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { getApplyHref, isExternalHref } from '@/lib/admission';
import { ctaPrimary } from '@/lib/theme';

interface ApplyLinkProps {
  /** Defaults to the primary call-to-action style. */
  className?: string;
  label?: string;
  onNavigate?: () => void;
  /** Appends a small circular arrow glyph after the label, for the coral pill CTA style. */
  withArrow?: boolean;
}

/** Sends students to the configured admission portal, or the internal placeholder page. */
export function ApplyLink({
  className = ctaPrimary,
  label = 'Apply Now',
  onNavigate,
  withArrow = false,
}: ApplyLinkProps) {
  const href = getApplyHref();
  const content = withArrow ? (
    <>
      {label}
      <span
        aria-hidden="true"
        className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-current"
      >
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
    </>
  ) : (
    label
  );

  if (isExternalHref(href)) {
    return (
      <a href={href} className={className} onClick={onNavigate} rel="noopener noreferrer">
        {content}
      </a>
    );
  }

  return (
    <Link to={href} className={className} onClick={onNavigate}>
      {content}
    </Link>
  );
}
