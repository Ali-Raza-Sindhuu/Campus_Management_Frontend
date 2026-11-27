import { Link } from 'react-router-dom';
import type { Programme } from '@/types/university';
import { ApplyLink } from './ApplyLink';
import { displayFont } from '@/lib/theme';

const levelLabel: Record<Programme['level'], string> = {
  undergraduate: 'Undergraduate',
  graduate: 'Graduate',
  postgraduate: 'Postgraduate',
  'not-specified': 'Not specified',
};

export function ProgrammeCard({ programme }: { programme: Programme }) {
  return (
    <article id={programme.id} className={`scroll-mt-28 flex flex-col rounded-xl bg-white p-6 ring-1 ring-slate-900/5 transition-shadow hover:shadow-lg ${displayFont}`}>
      <span className="inline-flex w-fit items-center rounded-full bg-primary-soft px-3 py-1 text-[0.65rem] font-medium uppercase tracking-[0.08em] text-primary">
        {levelLabel[programme.level]}
      </span>
      <h3 className="mt-4 text-2xl font-semibold leading-snug tracking-[-0.01em] text-slate-950">{programme.name}</h3>
      <p className="mt-1 text-sm text-slate-500">{programme.faculty} · {programme.duration}</p>
      <p className="mt-4 flex-1 text-sm leading-relaxed text-slate-600">{programme.summary}</p>
      <div className="mt-6 flex items-center gap-5 text-sm font-medium">
        <Link to={`/programs#${programme.id}`} className="text-primary underline-offset-4 hover:underline">
          View details
        </Link>
        <ApplyLink className="text-slate-950 underline-offset-4 hover:underline" />
      </div>
    </article>
  );
}
