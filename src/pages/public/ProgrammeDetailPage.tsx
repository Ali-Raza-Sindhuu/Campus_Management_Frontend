import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock3, GraduationCap, Layers3 } from 'lucide-react';
import { PageHero } from '@/components/shared/PageHero';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';
import { programmes } from '@/data/programmes';
import { paths } from '@/routes/paths';
import { NotFoundPage } from '@/pages/public/NotFoundPage';

const semesters = [
  ['Foundations of the discipline', 'Academic communication', 'Quantitative reasoning', 'Digital tools and practice'],
  ['Core methods and models', 'Applied project studio', 'Ethics and professional practice', 'Research and evidence'],
  ['Advanced concepts', 'Collaborative design', 'Industry perspectives', 'Elective study'],
  ['Specialist options', 'Capstone preparation', 'Community impact', 'Professional development'],
];

export function ProgrammeDetailPage() {
  const { id } = useParams();
  const programme = programmes.find((item) => item.id === id);
  const [semester, setSemester] = useState(0);

  if (!programme) return <NotFoundPage />;

  const related = programmes.filter((item) => item.id !== programme.id && item.faculty === programme.faculty).slice(0, 3);
  const careerOptions = programme.faculty.toLowerCase().includes('business')
    ? ['Business analyst', 'Project coordinator', 'Operations associate']
    : programme.faculty.toLowerCase().includes('engineering')
      ? ['Design engineer', 'Systems specialist', 'Technical project lead']
      : ['Software developer', 'Data analyst', 'Research assistant'];

  return (
    <>
      <PageHero
        eyebrow={programme.faculty}
        title={programme.name}
        description={programme.summary}
        actions={<Link to={paths.admissionsApply} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">Apply to this programme<ArrowRight className="h-4 w-4" /></Link>}
      />
      <section className="bg-white py-12 md:py-16">
        <div className="public-container grid gap-3 sm:grid-cols-3">
          {[
            { Icon: GraduationCap, label: 'Study level', value: programme.level },
            { Icon: Clock3, label: 'Typical duration', value: programme.duration },
            { Icon: Layers3, label: 'Academic community', value: programme.faculty },
          ].map(({ Icon, label, value }) => (
            <div key={label} className="flex items-start gap-3 rounded-xl bg-portal-paper p-5">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div><p className="text-xs text-ink-muted">{label}</p><p className="mt-1 text-sm font-semibold capitalize">{value}</p></div>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white pb-20 md:pb-24">
        <div className="public-container grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <UniversityImage src={publicImages.laboratory} alt={`${programme.name} learning environment`} className="aspect-[16/7] rounded-2xl" />
            <h2 className="mt-9 text-2xl font-semibold">Overview</h2>
            <p className="mt-4 max-w-3xl leading-7 text-ink-muted">{programme.summary} Students develop a strong foundation through guided study, collaborative projects, and opportunities to connect learning with real-world questions.</p>
            <div className="mt-12">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore the curriculum</p>
              <h2 className="mt-2 text-2xl font-semibold">A journey across semesters.</h2>
              <p className="mt-2 text-sm text-ink-muted">Illustrative curriculum outline; confirm approved course plans with the relevant faculty.</p>
              <div role="tablist" aria-label="Curriculum by semester" className="mt-5 flex flex-wrap gap-2">
                {semesters.map((_, index) => (
                  <button key={index} id={`semester-tab-${index}`} role="tab" aria-selected={semester === index} aria-controls="semester-panel" type="button" onClick={() => setSemester(index)} className={`min-h-11 rounded-full border px-4 text-sm font-medium ${semester === index ? 'border-primary bg-primary text-white' : 'border-line bg-white hover:border-primary hover:text-primary'}`}>
                    Semester {index + 1}
                  </button>
                ))}
              </div>
              <div id="semester-panel" role="tabpanel" aria-labelledby={`semester-tab-${semester}`} className="mt-4 rounded-2xl border border-line p-6">
                <ul className="grid gap-3 sm:grid-cols-2">{semesters[semester].map((course) => <li key={course} className="rounded-lg bg-portal-paper px-4 py-3 text-sm">{course}</li>)}</ul>
              </div>
            </div>
            <div className="mt-12 grid gap-8 sm:grid-cols-2">
              <div><h2 className="text-xl font-semibold">Where it can take you</h2><p className="mt-2 text-sm leading-6 text-ink-muted">Graduates may pursue a range of roles depending on their interests, experience, and further study.</p><ul className="mt-4 space-y-2 text-sm">{careerOptions.map((career) => <li key={career} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{career}</li>)}</ul></div>
              <div><h2 className="text-xl font-semibold">Entry guidance</h2><p className="mt-2 text-sm leading-6 text-ink-muted">Entry requirements depend on the programme and applicant background. Review the current admissions guidance and contact the university to confirm details.</p><Link to={paths.admissions} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Admissions guide<ArrowRight className="h-4 w-4" /></Link></div>
            </div>
          </div>
          <aside className="h-fit rounded-2xl bg-primary-soft p-6 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Take the next step</p>
            <h2 className="mt-3 text-xl font-semibold">Interested in {programme.name}?</h2>
            <p className="mt-3 text-sm leading-6 text-ink-muted">Start an application or contact admissions if you would like guidance before applying.</p>
            <Link to={paths.admissionsApply} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">Apply now<ArrowRight className="h-4 w-4" /></Link>
            <Link to={paths.contact} className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-sm font-medium text-ink hover:text-primary">Ask us a question</Link>
          </aside>
        </div>
      </section>
      {related.length > 0 && (
        <section className="bg-primary-soft py-20 md:py-24">
          <div className="public-container">
            <h2 className="text-2xl font-semibold">Related programmes</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {related.map((item) => <Link key={item.id} to={`${paths.programs}/${item.id}`} className="public-lift rounded-xl border border-white bg-white p-5"><p className="text-xs uppercase tracking-wider text-ink-muted">{item.duration}</p><h3 className="mt-2 font-semibold">{item.name}</h3><span className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore<ArrowRight className="h-4 w-4" /></span></Link>)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
