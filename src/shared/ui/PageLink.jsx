import { Link } from 'react-router-dom';
import { usePermission } from '../lib/permission';

/** A link to a page that has its own permission (`can`): plain text for someone who may not open that page. */
export function PageLink({ can, to, className, plainClassName, children, ...rest }) {
  const allowed = usePermission();
  if (!allowed(can)) return <span className={plainClassName ?? className?.split(' ').filter((name) => !/^hover:|underline|^text-brand-/.test(name)).join(' ')}>{children}</span>;
  return <Link to={to} className={className} {...rest}>{children}</Link>;
}
