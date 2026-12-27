import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CoverArt } from '@/shared/ui/public';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/format';

/** The faculties as a list of names; the one under the pointer (or the keyboard) shows its photograph and facts. */
export function FacultyBrowser({ faculties }) {
  const [active, setActive] = useState(0);
  const shown = faculties[active] ?? faculties[0];
  if (!shown) return null;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
      <ul className="border-t border-ink-300">
        {faculties.map((faculty, index) => (
          <li key={faculty.code} className="border-b border-ink-300">
            <Link to={`/academics/faculties/${faculty.code}`} onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)}
              className={cn('flex items-center justify-between gap-4 py-4 font-display text-[21px] font-medium leading-tight transition-[color,padding] duration-200 focus-visible:outline-none md:text-[25px]', index === active ? 'lg:pl-3 lg:text-brand-600' : 'text-ink-900')}>
              {faculty.name.replace('Faculty of ', '')}
              <ArrowRight className={cn('size-5 shrink-0 text-brand-600 transition-opacity', index === active ? 'opacity-100' : 'opacity-0')} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden lg:block" aria-hidden="true">
        <div className="relative h-[290px] overflow-hidden rounded-md">
          {faculties.map((faculty, index) => (
            <span key={faculty.code} className={cn('absolute inset-0 transition-opacity duration-500', index === active ? 'opacity-100' : 'opacity-0')}><CoverArt src={faculty.heroImageUrl} seed={faculty.code} label={faculty.code} /></span>
          ))}
        </div>
        <p className="mt-4 text-[16px] leading-7 text-ink-700">{shown.summary}</p>
        <p className="mt-1 text-[14px] font-semibold text-ink-900">{plural(shown.departmentCount, 'department')}, {plural(shown.programCount, 'programme')}</p>
      </div>
    </div>
  );
}
