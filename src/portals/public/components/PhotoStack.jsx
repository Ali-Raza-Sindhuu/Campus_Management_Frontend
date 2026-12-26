import { tiltStyle, useTilt } from '@/shared/hooks/useTilt';

/**
 * Three campus photographs layered in depth that turn towards the pointer (docs/12 P-01).
 * On touch screens and with reduced motion the layers simply rest.
 */
export default function PhotoStack({ main, others }) {
  const tilt = useTilt(12);
  const [back, front] = others;
  return (
    <div className="[perspective:1200px]" onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave}>
      <div ref={tilt.ref} style={tiltStyle} className="relative pb-8 pr-6 pt-8">
        <img src={main.src} alt={main.alt} loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover shadow-overlay" />
        {back && <img src={back.src} alt={back.alt} loading="lazy" className="absolute right-0 top-0 aspect-[4/3] w-2/5 rounded-xl border-4 border-white object-cover shadow-overlay [transform:translateZ(60px)]" />}
        {front && <img src={front.src} alt={front.alt} loading="lazy" className="absolute bottom-0 right-8 aspect-[4/3] w-1/3 rounded-xl border-4 border-white object-cover shadow-overlay [transform:translateZ(90px)]" />}
      </div>
    </div>
  );
}
