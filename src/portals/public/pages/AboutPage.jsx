import { Link } from 'react-router-dom';
import { Compass, Eye, HeartHandshake, Lightbulb, ShieldCheck, Target } from 'lucide-react';
import { useInstitution } from '@/features/settings/queries';
import { useCmsPage } from '@/features/content/queries';
import { Button, Card, QueryState, Skeleton } from '@/shared/ui';
import { PageHero, Section, SectionHeading } from '@/shared/ui/public';
import { formatNumber } from '@/shared/lib/format';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { Figures } from '../components/home/Figures';
import { CmsSections } from '../components/CmsSections';

const values = [
  { icon: Lightbulb, title: 'Curiosity', text: 'We ask hard questions and follow the evidence.' },
  { icon: ShieldCheck, title: 'Integrity', text: 'Honesty and fairness in everything we do.' },
  { icon: HeartHandshake, title: 'Service', text: 'Knowledge that serves our communities.' },
  { icon: Compass, title: 'Inclusion', text: 'A campus where every talented student belongs.' },
];

/** P-02 About — docs/12. */
export default function AboutPage() {
  useDocumentTitle('About');
  const institution = useInstitution();
  const history = useCmsPage('history');
  return (
    <>
      <PageHero title="About Northbridge" description={institution.data?.tagline} breadcrumbs={[{ label: 'About' }]} image="/media/site/glass-building.jpg" />
      <QueryState query={institution} loading={<div className="container-page py-16"><Skeleton className="h-64" /></div>}>
        {(data) => (
          <>
            <Section>
              <div>
                <div className="mb-10 max-w-3xl">
                  <SectionHeading title={`${data.name}, est. ${data.establishedYear}`} className="md:mb-6" />
                  <p className="text-lg leading-8 text-ink-600">{data.about}</p>
                  <p className="mt-8 border-l-2 border-brand-600 pl-4 font-display text-xl font-medium text-ink-950">{data.motto}</p>
                </div>
                <Figures items={[['Students', data.stats.students, '+'], ['Alumni', data.stats.alumni, '+'], ['Teachers', data.stats.faculty, '+'], ['Global partners', data.stats.internationalPartners, '+']]} />
              </div>
            </Section>
            <Section tone="subtle">
              <div className="grid gap-6 md:grid-cols-2">
                <Card className="p-8"><Eye className="size-8 text-brand-600" aria-hidden="true" /><h2 className="mt-4 text-2xl font-semibold">Our vision</h2><p className="mt-3 text-lg leading-8 text-ink-600">{data.vision}</p></Card>
                <Card className="p-8"><Target className="size-8 text-brand-600" aria-hidden="true" /><h2 className="mt-4 text-2xl font-semibold">Our mission</h2><p className="mt-3 text-lg leading-8 text-ink-600">{data.mission}</p></Card>
              </div>
              <h2 className="mb-6 mt-16 text-2xl font-semibold">Our values</h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {values.map(({ icon: Icon, title, text }) => (
                  <div key={title} className="rounded-xl bg-white p-6 ring-1 ring-ink-200"><span className="flex size-11 items-center justify-center rounded-lg bg-ink-50 text-ink-800 ring-1 ring-ink-200"><Icon className="size-5" aria-hidden="true" /></span><h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mt-1 text-ink-500">{text}</p></div>
                ))}
              </div>
            </Section>
          </>
        )}
      </QueryState>
      <Section>
        <SectionHeading title="From one building to a growing campus" />
        <QueryState query={history} loading={<Skeleton className="h-64" />}>{(page) => <CmsSections sections={page.sections} />}</QueryState>
        <div className="mt-12 flex flex-wrap gap-4">
          <Button asChild variant="public-cta" size="lg"><Link to="/about/leadership">Meet our leadership</Link></Button>
          <Button asChild variant="public-outline" size="lg"><Link to="/campus/facilities">See the campus</Link></Button>
        </div>
      </Section>
    </>
  );
}
