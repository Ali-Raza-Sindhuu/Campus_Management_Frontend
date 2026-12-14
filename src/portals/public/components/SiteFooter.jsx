import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { footerColumns } from '../nav';
import { Logo } from './Logo';

const socialIcons = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube };

export function SiteFooter() {
  const { data: institution } = useInstitution();
  return (
    <footer className="bg-brand-900 text-white/70">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-sm leading-7">{institution?.tagline}</p>
          <ul className="mt-6 space-y-3 text-sm">
            {institution?.address && <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />{institution.address}, {institution.city}</li>}
            {institution?.phone && <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" />{institution.phone}</li>}
            {institution?.email && <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden="true" /><a href={`mailto:${institution.email}`} className="hover:text-white">{institution.email}</a></li>}
          </ul>
        </div>
        {footerColumns.map((column) => (
          <div key={column.title}>
            <h2 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-white">{column.title}</h2>
            <ul className="mt-5 space-y-3">
              {column.links.map(([label, to]) => <li key={to}><Link to={to} className="transition hover:text-white">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-4 py-6 text-sm md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {institution?.name ?? 'Northbridge University'}. {institution?.hecCode && `HEC recognised · ${institution.hecCode}`}</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <div className="flex gap-2">
              {Object.entries(institution?.socialLinks ?? {}).filter(([key]) => socialIcons[key]).map(([key, href]) => {
                const Icon = socialIcons[key];
                return <a key={key} href={href} aria-label={key} className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-brand-800"><Icon className="size-4" aria-hidden="true" /></a>;
              })}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
