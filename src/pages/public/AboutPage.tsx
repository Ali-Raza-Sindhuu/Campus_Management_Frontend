import { aboutContent, university } from '@/data/university';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { UniversityImage } from '@/components/shared/UniversityImage';
import { publicImages } from '@/data/publicImages';
import { displayFont } from '@/lib/theme';
import { isDemoMode } from '@/lib/dataMode';
import { Link } from 'react-router-dom';
import { paths } from '@/routes/paths';

export function AboutPage() {
  const siteName = isDemoMode ? university.name : 'University';
  const showProfile = isDemoMode;
  return (
    <>
      <PageHero eyebrow="About us" title={`About ${siteName}`} description={showProfile ? aboutContent.introduction : 'University profile information is not currently available from the backend.'} />

      <section className="public-container grid gap-12 py-20 md:py-24 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading eyebrow="Our story" title="History and background" />
          {showProfile && aboutContent.history.length ? (
            <ol className="mt-6 space-y-5 border-l border-primary/30 pl-6">
              {aboutContent.history.map((paragraph, index) => <li key={paragraph} className="relative text-base leading-relaxed text-ink-muted"><span className="absolute -left-[1.65rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-primary ring-1 ring-primary/30" /><span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-primary">{index === 0 ? 'Our beginnings' : 'Today'}</span>{paragraph}</li>)}
            </ol>
          ) : <p className="text-slate-600">{showProfile ? 'An approved university history will be published here.' : 'University history is not currently available from the backend.'}</p>}
        </div>
        <UniversityImage src={publicImages.admissionsHero} alt="NorthBridge University campus and students" className="aspect-[4/3] rounded-2xl" />
      </section>

      <section className="bg-slate-900 text-white">
        <div className="public-container grid gap-12 py-20 md:grid-cols-2 md:py-24">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">Our purpose</p>
            <h2 className={`${displayFont} text-3xl`}>Mission</h2>
            <p className="mt-4 leading-relaxed text-slate-300">{showProfile ? aboutContent.mission : 'University mission information is not currently available from the backend.'}</p>
          </div>
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">Looking ahead</p>
            <h2 className={`${displayFont} text-3xl`}>Vision</h2>
            <p className="mt-4 leading-relaxed text-slate-300">{showProfile ? aboutContent.vision : 'University vision information is not currently available from the backend.'}</p>
          </div>
        </div>
      </section>

      <section className="public-container py-20 md:py-24">
        <SectionHeading eyebrow="What we stand for" title="Core values" />
        {showProfile && aboutContent.values.length ? <dl className="grid gap-10 md:grid-cols-3">
          {aboutContent.values.map((value) => (
            <div key={value.title} className="border-t border-slate-900/15 pt-6">
              <dt className={`${displayFont} text-2xl`}>{value.title}</dt>
              <dd className="mt-3 text-sm leading-relaxed text-slate-600">{value.description}</dd>
            </div>
          ))}
        </dl> : <p className="text-slate-600">{showProfile ? 'Approved university values will be published here.' : 'University values are not currently available from the backend.'}</p>}
      </section>

      <section className="bg-primary-soft py-20 md:py-24">
        <div className="public-container">
          <SectionHeading eyebrow="Leadership" title="Meet the people guiding our community." description="Leadership at NorthBridge brings together academic experience, clear direction, and a commitment to student success." />
          {showProfile && aboutContent.leadership.length ? (
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {aboutContent.leadership.map((leader) => (
                <li key={leader.role} className="rounded-2xl border border-white bg-white p-6">
                  <p className={`${displayFont} text-xl`}>{leader.name}</p>
                  <p className="mt-2 text-sm text-ink-muted">{leader.role}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-slate-600">{showProfile ? 'No approved leadership profiles are available yet.' : 'Leadership profiles are not currently available from the backend.'}</p>}
          <Link to={paths.leadership} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore university leadership <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="public-container py-20 md:py-24">
        <SectionHeading eyebrow="Campus" title="Campus and facilities" />
        {showProfile && aboutContent.facilities.length ? (
          <div className="grid gap-10 md:grid-cols-3">
            {aboutContent.facilities.map((facility) => (
              <div key={facility.title}>
                <h3 className={`${displayFont} text-xl`}>{facility.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{facility.description}</p>
              </div>
            ))}
          </div>
        )
          : <p className="text-slate-600">{showProfile ? 'Facilities information will be published after confirmation.' : 'Facilities information is not currently available from the backend.'}</p>}
      </section>
      <section className="bg-primary py-14 text-white">
        <div className="public-container grid grid-cols-2 gap-6 text-center md:grid-cols-4">
          {[['25+', 'years of learning'], ['8,500+', 'students'], ['40+', 'study programmes'], ['60+', 'countries represented']].map(([value, label]) => <div key={label}><p className="text-3xl font-semibold">{value}</p><p className="mt-1 text-xs text-white/80">{label}</p></div>)}
        </div>
      </section>
    </>
  );
}
