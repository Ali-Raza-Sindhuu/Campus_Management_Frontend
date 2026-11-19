import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { paths } from '@/routes/paths';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';

interface PageHeroProps {
  title: string;
  description?: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: string;
  backgroundImage?: string;
}

export function PageHero({ title, description, subtitle, actions, eyebrow, backgroundImage = publicImages.campus }: PageHeroProps) {
  const text = subtitle ?? description ?? '';

  return (
    <section className="relative isolate overflow-hidden bg-cta text-white">
      {backgroundImage && (
        <UniversityImage
          fill
          src={backgroundImage}
          alt=""
          className="w-full bg-cta"
          imageClassName="opacity-20"
          loading="eager"
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-cta via-cta/90 to-cta/60" />
      <div className="public-container relative py-16 md:py-24">
        <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-1.5 text-xs text-white/65">
          <Link to={paths.home} className="min-h-11 inline-flex items-center hover:text-white">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span aria-current="page" className="font-medium text-white">{eyebrow ?? title}</span>
        </nav>
        {eyebrow && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-primary-soft">{eyebrow}</p>}
        <h1 className="max-w-4xl text-[clamp(2.4rem,6vw,4.75rem)] font-semibold leading-[1.03] tracking-[-0.045em]">{title}</h1>
        {text && <p className="mt-6 max-w-2xl text-base leading-7 text-white/75 md:text-lg">{text}</p>}
        {actions && <div className="mt-8 flex flex-wrap items-center gap-3">{actions}</div>}
      </div>
    </section>
  );
}
