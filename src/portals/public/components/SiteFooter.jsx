import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { Button } from '@/shared/ui';
import { footerColumns } from '../nav';
import { Logo } from './Logo';

const socialIcons = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin, youtube: Youtube };

/** Public footer — v3.0: neutral night surface, CTA row, hairline columns, quiet bottom bar (docs/10 §7.2). */
export function SiteFooter() {
  const { data: institution } = useInstitution();
  return (
    <footer className="bg-night-950 text-white/60">
      <div className="container-page">
        <div className="flex flex-col gap-8 border-b border-white/10 py-14 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="pub-index pub-index-light">Admissions</p>
            <h2 className="mt-3 text-balance text-3xl font-medium leading-[1.1] text-white md:text-[40px]">Start your journey at {institution?.shortName ?? 'Northbridge'}.</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="public-cta" size="lg"><Link to="/admissions">Apply now</Link></Button>
            <Button asChild variant="public-outline-light" size="lg"><Link to="/admissions/inquiry">Ask admissions</Link></Button>
          </div>
        </div>

        <div className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            {institution?.tagline && <p className="mt-5 max-w-sm text-[15px] leading-7">{institution.tagline}</p>}
            <ul className="mt-6 space-y-2.5 text-[14px]">
              {institution?.address && <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-white/40" aria-hidden="true" />{institution.address}, {institution.city}</li>}
              {institution?.phone && <li className="flex gap-3"><Phone className="mt-0.5 size-4 shrink-0 text-white/40" aria-hidden="true" /><a href={`tel:${institution.phone.replaceAll(' ', '')}`} className="hover:text-white">{institution.phone}</a></li>}
              {institution?.email && <li className="flex gap-3"><Mail className="mt-0.5 size-4 shrink-0 text-white/40" aria-hidden="true" /><a href={`mailto:${institution.email}`} className="hover:text-white">{institution.email}</a></li>}
            </ul>
          </div>
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h2 className="font-display text-[13px] font-medium text-white">{column.title}</h2>
              <ul className="mt-5 space-y-3 text-[14.5px]">
                {column.links.map(([label, to]) => (
                  <li key={to}>
                    <Link to={to} className="group inline-flex items-center gap-1 transition hover:text-white">
                      {label}<ArrowUpRight className="size-3.5 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 border-t border-white/10 py-6 text-[13px] md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {institution?.name ?? 'Northbridge University'}{institution?.hecCode ? ` · HEC recognised · ${institution.hecCode}` : ''}</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-white">Privacy</Link>
            <Link to="/terms" className="hover:text-white">Terms</Link>
            <Link to="/image-credits" className="hover:text-white">Image credits</Link>
            <div className="flex gap-1.5">
              {Object.entries(institution?.socialLinks ?? {}).filter(([key]) => socialIcons[key]).map(([key, href]) => {
                const Icon = socialIcons[key];
                return <a key={key} href={href} aria-label={key} className="flex size-8 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-white hover:bg-white hover:text-ink-950"><Icon className="size-3.5" aria-hidden="true" /></a>;
              })}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
