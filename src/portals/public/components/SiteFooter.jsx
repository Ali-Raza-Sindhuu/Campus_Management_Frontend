import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, Youtube } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { footerColumns } from '../nav';
import { Logo } from './Logo';

const socialIcons = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube };

/** Public footer — flat graphite: address and contacts, three columns of links, one closing line (docs/10 §13). */
export function SiteFooter() {
  const { data: institution } = useInstitution();
  return (
    <footer className="bg-side-900 text-[14.5px] text-side-text">
      <div className="container-page">
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <address className="mt-5 max-w-xs space-y-2 not-italic leading-6">
              {institution?.address && <p>{institution.address}, {institution.city}</p>}
              {institution?.phone && <p><a href={`tel:${institution.phone.replaceAll(' ', '')}`} className="hover:text-white hover:underline">{institution.phone}</a></p>}
              {institution?.email && <p><a href={`mailto:${institution.email}`} className="hover:text-white hover:underline">{institution.email}</a></p>}
            </address>
          </div>
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h2 className="text-[18px] font-medium text-white">{column.title}</h2>
              <ul className="mt-4 space-y-2.5">{column.links.map(([label, to]) => <li key={to}><Link to={to} className="hover:text-white hover:underline">{label}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4 border-t border-side-line py-5 text-[13px] md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {institution?.name ?? 'Northbridge University'}{institution?.hecCode ? `, HEC recognised (${institution.hecCode})` : ''}</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/verify" className="hover:text-white">Check a letter</Link>
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/image-credits" className="hover:text-white">Image credits</Link>
            <div className="flex gap-1">
              {Object.entries(institution?.socialLinks ?? {}).filter(([key]) => socialIcons[key]).map(([key, href]) => {
                const Icon = socialIcons[key];
                return <a key={key} href={href} aria-label={key} className="flex size-9 items-center justify-center rounded-md text-side-text transition-colors hover:bg-brand-600 hover:text-white"><Icon className="size-4" aria-hidden="true" /></a>;
              })}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
