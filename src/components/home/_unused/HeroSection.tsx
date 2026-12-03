import { Link } from 'react-router-dom';
import { ChevronDown, Landmark } from 'lucide-react';
import heroImage from '@/assets/campus-hero.png';
import { CampusOutlineMark } from '../CampusOutlineMark';
import { ApplyLink } from '@/components/shared/ApplyLink';

interface HeroSectionProps {
  description?: string;
  applyHref?: string;
}

/**
 * Homepage hero, reproduced from the design reference.
 * Positions are percentages of the inset frame so the layout scales with the viewport.
 */
export function HeroSection({
  description = 'Empowering future leaders through world-class education, innovative learning, and limitless opportunities.',
  applyHref,
}: HeroSectionProps) {
  return (
    <section className="relative min-h-dvh overflow-hidden bg-cta font-sans text-white">
      {/* Outer pale backdrop: same photograph, washed out, visible around the frame */}
      <div aria-hidden="true" className="absolute inset-0">
        <img src={heroImage} alt="" className="h-full w-full object-cover opacity-45 blur-[2px]" />
        <div className="absolute inset-0 bg-white/35" />
      </div>

      {/* Inset main frame */}
      <div className="relative mx-auto mt-[17%] flex min-h-[calc(100dvh-17%)] w-[90%] flex-col overflow-hidden lg:mt-[17%]">
        <img
          src={heroImage}
          alt="Historic colonnaded university buildings with a central walkway"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Dark semi-transparent overlay */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/15 to-black/45" />

        {/* Header */}
        <header className="relative z-10 flex items-center justify-between px-[3.8%] pt-[4.5%]">
          <button
            type="button"
            className="flex items-center gap-2 rounded-sm text-[0.8rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            aria-label="Open menu"
          >
            <span aria-hidden="true" className="flex w-6 flex-col gap-[5px]">
              <span className="h-px w-full bg-white" />
              <span className="h-px w-4/5 bg-white" />
              <span className="h-px w-full bg-white" />
            </span>
            <span>Menu</span>
          </button>

          <Link
            to="/"
            aria-label="NorthBridge University home"
            className="absolute left-1/2 top-[4.5%] -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-[4px] border border-white/80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Landmark className="h-4 w-4" strokeWidth={1.25} aria-hidden="true" />
          </Link>

          <button
            type="button"
            className="flex items-center gap-1 text-[0.8rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            aria-label="Language: English"
          >
            <span>EN</span>
            <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </header>

        {/* Centre outline mark */}
        <CampusOutlineMark className="absolute left-1/2 top-[22%] h-auto w-[33%] -translate-x-[52%] translate-y-0" />

        {/* Bottom content */}
        <div className="relative z-10 mt-auto flex flex-col justify-between gap-10 px-[3.8%] pb-[4%] lg:flex-row lg:items-end">
          <h1 className="text-[clamp(3.25rem,8.2vw,6.25rem)] font-normal leading-[0.98] tracking-[-0.03em]">
            NorthBridge
            <br />
            University
          </h1>

          <div className="max-w-[300px] lg:mb-[1%] lg:ml-auto">
            <p className="text-[0.72rem] leading-[1.45] text-white">{description}</p>
            <ApplyLink
              href={applyHref}
              label="Apply Now"
              className="mt-4 inline-flex items-center rounded-full bg-white px-5 py-2 text-[0.72rem] font-medium text-ink transition-colors hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
// Unused design reference retained intentionally for possible future reuse.

