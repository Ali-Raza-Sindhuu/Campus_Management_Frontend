import { useState } from 'react';
import { resolveMediaUrl } from '@/shared/lib/media';
import { cn } from '@/shared/lib/cn';

/** One student at a time in large type; the others wait beside it. */
export function Voices({ testimonials }) {
  const [active, setActive] = useState(0);
  const shown = testimonials[active];
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16">
      <blockquote key={shown.name} className="animate-[fade-in_400ms_ease-out] font-display text-[25px] leading-[1.35] text-ink-950 md:min-h-[170px] md:text-[32px]" aria-live="polite">“{shown.quote}”</blockquote>
      <div className="space-y-2" role="tablist" aria-label="Students">
        {testimonials.map((item, index) => (
          <button key={item.name} type="button" role="tab" aria-selected={index === active} onClick={() => setActive(index)}
            className={cn('flex w-full items-center gap-4 rounded-md p-3 text-left transition-colors focus-visible:shadow-focus focus-visible:outline-none', index === active ? 'bg-brand-600 text-night-0' : 'bg-white text-ink-900 hover:bg-ink-200')}>
            {item.photoUrl && <img src={resolveMediaUrl(item.photoUrl)} alt="" loading="lazy" className="size-12 shrink-0 rounded-md object-cover" />}
            <span className="min-w-0"><span className="block text-[15px] font-semibold">{item.name}</span><span className={cn('block text-[13px] leading-5', index === active ? 'text-white' : 'text-ink-600')}>{item.programLabel.split(' — ')[0]}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
