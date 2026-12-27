import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui';
import { resolveMediaUrl } from '@/shared/lib/media';

/**
 * Home banner — docs/10 §13. The words stand on the crimson panel and the photograph stays uncovered beside it;
 * together they fill the first screen, whatever its height. Slides change by themselves until the visitor uses the arrows.
 */
export function Hero({ banners }) {
  const still = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [resting, setResting] = useState(false);
  const [taken, setTaken] = useState(false);
  const many = banners.length > 1;
  useEffect(() => {
    if (!many || resting || taken || still) return undefined;
    const timer = setInterval(() => setIndex((current) => (current + 1) % banners.length), 7000);
    return () => clearInterval(timer);
  }, [many, resting, taken, still, banners.length]);
  const banner = banners[index];
  if (!banner) return null;
  const go = (step) => { setTaken(true); setIndex((index + step + banners.length) % banners.length); };

  return (
    <section className="relative isolate overflow-hidden bg-brand-600 lg:h-[clamp(420px,calc(100svh-73px),700px)]" onMouseEnter={() => setResting(true)} onMouseLeave={() => setResting(false)} aria-roledescription="carousel" aria-label="Highlights">
      <div className="relative -z-20 h-60 overflow-hidden sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[58%]">
        {banners.map((item, itemIndex) => (
          <img key={item.title} src={resolveMediaUrl(item.imageUrl)} alt="" className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${itemIndex === index ? 'opacity-100' : 'opacity-0'}`} />
        ))}
      </div>
      <div className="cut-panel absolute inset-y-0 left-0 -z-10 hidden w-[calc(50%+22px)] bg-white lg:block" aria-hidden="true" />
      <div className="cut-panel absolute inset-y-0 left-0 -z-10 hidden w-1/2 bg-brand-600 lg:block" aria-hidden="true" />

      <div className="container-page flex h-full flex-col justify-center py-9 lg:py-8">
        <motion.div key={banner.title} initial={still ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="lg:max-w-[39%]">
          {banner.eyebrow && <p className="text-[15px] font-semibold text-white">{banner.eyebrow}</p>}
          <h1 className="mt-3 text-[clamp(40px,4.7vw,68px)] font-medium leading-[1.02] text-white">{banner.title}</h1>
          {banner.subtitle && <p className="mt-4 text-[16px] leading-7 text-white">{banner.subtitle}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            {banner.ctaLabel && <Button asChild variant="public-light" size="lg"><Link to={banner.ctaUrl}>{banner.ctaLabel}</Link></Button>}
            {banner.secondaryCtaLabel && <Button asChild variant="public-outline-light" size="lg"><Link to={banner.secondaryCtaUrl}>{banner.secondaryCtaLabel}</Link></Button>}
          </div>
        </motion.div>
      </div>
      {many && (
        <div className="absolute right-0 top-0 flex bg-white lg:bottom-0 lg:top-auto">
          <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="flex size-12 items-center justify-center text-ink-900 transition-colors hover:bg-brand-600 hover:text-white"><ChevronLeft className="size-5" /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next slide" className="flex size-12 items-center justify-center text-ink-900 transition-colors hover:bg-brand-600 hover:text-white"><ChevronRight className="size-5" /></button>
        </div>
      )}
    </section>
  );
}
