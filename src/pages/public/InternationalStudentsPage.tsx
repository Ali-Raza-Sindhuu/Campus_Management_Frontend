import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FaqList } from '@/components/shared/FaqList';
import { PageHero } from '@/components/shared/PageHero';
import { ProcessSteps } from '@/components/shared/ProcessSteps';
import { ProgrammeCard } from '@/components/shared/ProgrammeCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
import {
  accommodationInfo,
  equivalenceGuidance,
  internationalEntryRequirements,
  internationalFaqs,
  internationalFeesGuidance,
  internationalRequiredDocuments,
  internationalSteps,
  internationalSupport,
  visaGuidance,
} from '@/data/admissions';
import { isDemoMode } from '@/lib/dataMode';
import { paths } from '@/routes/paths';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicPrograms } from '@/services/publicContentService';

function GuidanceList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-3 pl-5 text-slate-600">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

const sectionLinks = [
  ['overview', 'Overview'],
  ['programmes', 'Programmes'],
  ['requirements', 'Entry requirements'],
  ['process', 'Application process'],
  ['fees', 'Tuition & fees'],
  ['scholarships', 'Scholarships'],
  ['documents', 'Documents'],
  ['equivalence', 'Credential equivalence'],
  ['visa', 'Visa guidance'],
  ['faqs', 'FAQs'],
  ['apply', 'Apply'],
] as const;

export function InternationalStudentsPage() {
  const programsQuery = useQuery({ queryKey: ['international-public-programmes'], queryFn: getPublicPrograms });
  return (
    <>
      <PageHero
        eyebrow="International admissions"
        title="International admissions"
        description="Illustrative guidance for applicants educated or residing outside the university’s home country. Programme requirements and official procedures must be confirmed before production use."
      />

      <nav aria-label="International admissions sections" className="page-container overflow-x-auto py-5">
        <ul className="flex min-w-max gap-5 text-sm">
          {sectionLinks.map(([id, label]) => <li key={id}><a className="inline-flex items-center rounded-full border border-slate-900/15 px-3 py-1.5 text-slate-600 transition-colors hover:border-primary hover:text-primary" href={`#${id}`}>{label}</a></li>)}
        </ul>
      </nav>

      <section id="overview" className="page-container scroll-mt-24 py-16">
        <SectionHeading eyebrow="Overview" title="International applicant overview" description="A clear starting point for exploring programmes, documentation, and the university application process." />
        <p className="max-w-3xl leading-relaxed text-slate-600">
          This page contains configurable demonstration content only. University procedures are separated from credential evaluation and visa processes run by external authorities. No visa outcome, partnership, accreditation, or official policy is represented here.
        </p>
        <div className="mt-5 rounded-lg border border-primary/20 bg-primary-soft p-4 text-sm text-ink">
          {isDemoMode ? 'DEMO MODE: use fictional information only. No application, payment, document, or external notification is sent.' : 'Confirm current requirements with the university and relevant external authorities before applying.'}
        </div>
      </section>

      <section id="programmes" className="scroll-mt-24 bg-slate-50 py-16">
        <div className="page-container">
          <SectionHeading eyebrow="Programmes" title="Available programmes" description="Programme availability and eligibility may vary by admission session." />
          {programsQuery.isLoading ? <p role="status">Loading programmes…</p>
            : programsQuery.isError ? <p role="alert" className="text-red-700">{getApiErrorMessage(programsQuery.error, 'Programmes could not be loaded.')}</p>
              : programsQuery.data?.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {programsQuery.data.map((program) => <ProgrammeCard key={program.id} programme={program} />)}
              </div> : <p className="text-slate-600">No programmes are currently published.</p>}
        </div>
      </section>

      <section id="requirements" className="page-container scroll-mt-24 py-16">
        <SectionHeading title="Entry requirements" description="Requirements must be configured for each programme and qualification." />
        <GuidanceList items={internationalEntryRequirements} />
      </section>

      <section id="process" className="scroll-mt-24 bg-slate-50 py-16">
        <div className="page-container">
          <SectionHeading eyebrow="Process" title="Application process" description="Illustrative steps only; programme-specific instructions take precedence." />
          <ProcessSteps steps={internationalSteps} />
        </div>
      </section>

      <section id="fees" className="page-container scroll-mt-24 py-16">
        <SectionHeading title="Tuition and fees" description="Amounts are not published here because approved international rates have not been configured." />
        <GuidanceList items={internationalFeesGuidance} />
      </section>

      <section id="scholarships" className="scroll-mt-24 bg-slate-50 py-16">
        <div className="page-container">
          <SectionHeading title="Scholarships and financial aid" description="See illustrative scholarship categories and eligibility details." />
          <Link to={paths.scholarships} className="font-medium text-primary underline">Browse scholarships and financial aid</Link>
        </div>
      </section>

      <section id="documents" className="page-container scroll-mt-24 py-16">
        <SectionHeading title="Required documents" description="The list is configurable and conditional; not every item applies to every applicant." />
        <GuidanceList items={internationalRequiredDocuments} />
      </section>

      <section id="equivalence" className="scroll-mt-24 bg-slate-50 py-16">
        <div className="page-container">
          <SectionHeading title="Equivalence and credential evaluation" description="University admission review and external credential evaluation are separate processes." />
          <GuidanceList items={equivalenceGuidance} />
        </div>
      </section>

      <section id="visa" className="page-container scroll-mt-24 py-16">
        <SectionHeading title="Student visa guidance" description="General orientation only; government rules and visa outcomes are outside university control." />
        <GuidanceList items={visaGuidance} />
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <div><h3 className="mb-3 font-semibold">Accommodation</h3><GuidanceList items={accommodationInfo} /></div>
          <div><h3 className="mb-3 font-semibold">Applicant support</h3><GuidanceList items={internationalSupport} /></div>
        </div>
      </section>

      <section id="faqs" className="scroll-mt-24 bg-slate-50 py-16">
        <div className="page-container max-w-4xl">
          <SectionHeading title="Frequently asked questions" />
          <FaqList items={internationalFaqs} />
        </div>
      </section>

      <section id="apply" className="page-container scroll-mt-24 py-16">
        <SectionHeading eyebrow="Apply" title="Apply as an international student" description="Create an admission account to access the application workspace." />
        <p className="mb-5 max-w-2xl text-sm text-slate-600">
          Demo international applications are stored in this browser and remain separate from admission decisions. University review is illustrative; equivalence evaluation and visa status are not controlled or guaranteed by this application.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link to={paths.admissionsApply} className="inline-flex items-center gap-2 rounded-full bg-primary py-2.5 pl-5 pr-2 text-sm font-medium text-slate-900 transition-colors hover:bg-primary-soft">Open international application</Link>
          <Link to={paths.admissionsLogin} className="inline-flex items-center rounded-full border border-slate-900/15 px-5 py-2.5 text-sm font-medium text-slate-900 transition-colors hover:border-primary hover:text-primary">Applicant login</Link>
        </div>
      </section>
    </>
  );
}
