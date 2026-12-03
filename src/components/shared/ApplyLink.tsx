import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { getApplyHref, isExternalHref } from '@/lib/admission';
import { ctaPrimary } from '@/lib/theme';

interface ApplyLinkProps {
  /** Defaults to the primary call-to-action style. */
  className?: string;
  href?: string | null;
  disabledReason?: string;
  label?: string;
  onNavigate?: () => void;
  /** Appends a small circular arrow glyph after the label, for the coral pill CTA style. */
  withArrow?: boolean;
}

/** Sends students to the configured admission portal or applicant registration route. */
export function ApplyLink({
  className = ctaPrimary,
  href: targetHref,
  disabledReason,
  label = 'Apply Now',
  onNavigate,
  withArrow = false,
}: ApplyLinkProps) {
  const href = targetHref === undefined ? getApplyHref() : targetHref;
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

  if (!href || disabledReason) {
    return (
      <span className="inline-flex flex-col items-start gap-1">
        <button
          type="button"
          className={`${className} cursor-not-allowed opacity-60`}
          disabled
        >
          {content}
        </button>
        {disabledReason && <span role="status" className="text-xs text-ink-muted">{disabledReason}</span>}
      </span>
    );
  }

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
