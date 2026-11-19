import type { LucideIcon } from 'lucide-react';
import { BookOpen, FlaskConical, GraduationCap, Users } from 'lucide-react';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { displayFont } from '@/lib/theme';

interface Reason {
  icon: LucideIcon;
  title: string;
  description: string;
}

const reasons: Reason[] = [
  {
    icon: GraduationCap,
    title: 'Academic excellence',
    description: 'Teach motivated students and contribute to an established academic tradition.',
  },
  {
    icon: FlaskConical,
    title: 'Research and innovation',
    description: 'Develop research programmes with access to laboratories and collaborators across departments.',
  },
  {
    icon: BookOpen,
    title: 'Professional development',
    description: 'Opportunities for teaching development and career progression, as set out in your appointment.',
  },
  {
    icon: Users,
    title: 'Collaborative community',
    description: 'Work alongside colleagues from many disciplines in a supportive, inclusive environment.',
  },
];

export function WhyWorkWithUs() {
  return (
    <section aria-labelledby="why-work-heading" className="public-container py-20 md:py-24">
      <div id="why-work-heading">
        <SectionHeading title="Why work with us?" />
      </div>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {reasons.map(({ icon: Icon, title, description }) => (
          <li key={title} className="rounded-2xl border border-line bg-white p-6">
            <Icon className="h-6 w-6 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className={`${displayFont} mt-5 text-xl text-ink`}>{title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
