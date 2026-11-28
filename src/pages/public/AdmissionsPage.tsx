import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, FileCheck2, WalletCards } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApplyLink } from '@/components/shared/ApplyLink';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicAdmissionOptions } from '@/services/studentAdmissionService';
import { getPublicContent } from '@/services/publicContentService';
import { paths } from '@/routes/paths';
import { getPublicAdvertisements, getPublicWalkInCenters } from '@/services/admissionAdvertisementService';

const steps = [
  { title: 'Explore', description: 'Choose a programme and check its entry requirements.' },
  { title: 'Prepare', description: 'Gather the academic and identity documents you will need.' },
  { title: 'Apply', description: 'Create an account, complete your form, and submit your application.' },
  { title: 'Connect', description: 'Follow your application and hear from the admissions team.' },
];

export function AdmissionsPage() {
  const optionsQuery = useQuery({ queryKey: ['public-admission-options'], queryFn: getPublicAdmissionOptions });
  const faqsQuery = useQuery({ queryKey: ['public-content', 'faq'], queryFn: () => getPublicContent('faq') });
  const advertisementsQuery = useQuery({ queryKey: ['public-admission-advertisements'], queryFn: () => getPublicAdvertisements(1, 12) });
  const walkInsQuery = useQuery({ queryKey: ['public-admission-walk-ins'], queryFn: () => getPublicWalkInCenters(1, 20) });

  return (
    <>
      <PageHero
        eyebrow="Admissions"
        title="Your next chapter starts here."
        description="A clear path from choosing a programme to submitting your application. Explore what to prepare and get guidance when you need it."
        actions={<ApplyLink className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover" label="Start your application" withArrow />}
      />

      <section className="bg-portal-paper py-14 md:py-18">
        <div className="public-container">
          <SectionHeading eyebrow="Current opportunities" title="Programmes open for applications" description="Published programme information comes from the active admission session." />
          {advertisementsQuery.isPending ? <p role="status" className="mt-6 text-sm text-ink-muted">Loading current programme opportunities…</p> : advertisementsQuery.isError ? <p role="alert" className="mt-6 text-sm text-danger">{getApiErrorMessage(advertisementsQuery.error, 'Programme opportunities could not be loaded.')}</p> : advertisementsQuery.data?.items.length ? <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{advertisementsQuery.data.items.map((item) => <article key={item.id} className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">{item.bannerImageUrl && <img src={item.bannerImageUrl} alt="" className="aspect-[16/7] w-full object-cover" /> }<div className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-primary">{item.programCode} · {item.sessionName}</p><h3 className="mt-2 text-lg font-semibold">{item.programName}</h3><p className="mt-2 text-sm leading-6 text-ink-muted">{item.tagline || 'Explore this published programme and its admission requirements.'}</p>{item.highlights.length > 0 && <ul className="mt-4 space-y-1 text-sm text-ink-muted">{item.highlights.map((highlight) => <li key={highlight}>• {highlight}</li>)}</ul>}<div className="mt-5 flex flex-wrap gap-3">{item.brochureUrl && <a href={item.brochureUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm font-semibold text-primary">View brochure</a>}<ApplyLink className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover" label="Apply online" withArrow /></div></div></article>)}</div> : <p className="mt-6 rounded-xl bg-white p-5 text-sm text-ink-muted">No programme advertisements are currently published.</p>}
          {walkInsQuery.isError ? <p role="alert" className="mt-6 text-sm text-danger">{getApiErrorMessage(walkInsQuery.error, 'Walk-in centre information could not be loaded.')}</p> : walkInsQuery.data?.items.length ? <div className="mt-10"><h3 className="text-lg font-semibold">Find a walk-in centre</h3><div className="mt-4 grid gap-4 md:grid-cols-2">{walkInsQuery.data.items.map((center) => <div key={center.id} className="rounded-xl border border-line bg-white p-5"><p className="font-semibold">{center.location}</p><p className="mt-1 text-sm text-ink-muted">{center.contactPerson}{center.contactPhone ? ` · ${center.contactPhone}` : ''}</p><p className="mt-2 text-xs text-ink-muted">{center.startDate} – {center.endDate}</p>{center.notes && <p className="mt-2 text-sm text-ink-muted">{center.notes}</p>}</div>)}</div></div> : null}
        </div>
      </section>

      <section className="bg-white py-20 md:py-24">
        <div className="public-container">
          <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
            <div>
              <SectionHeading eyebrow="The process" title="Four steps, with support at every stage." description="Take the application one step at a time. Our admissions team can help you understand the process and your options." />
              <ol className="mt-8 grid gap-6 sm:grid-cols-2">
                {steps.map((step, index) => (
                  <li key={step.title} className="relative rounded-2xl border border-line p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{`0${index + 1}`}</span>
                    <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-ink-muted">{step.description}</p>
                  </li>
                ))}
              </ol>
              <div className="mt-10">
                <SectionHeading eyebrow="Eligibility" title="Check the entry guidance." description="Requirements can vary by programme. Review the current programme listing and confirm any details with admissions before applying." />
                <p className="mt-5 rounded-xl bg-portal-paper p-4 text-sm leading-6 text-ink-muted">Programme-specific entry requirements are shown when published admission options are available. No general eligibility checklist has been published.</p>
              </div>
            </div>

            <aside className="h-fit space-y-4 lg:sticky lg:top-24">
              <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-lg">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-400">Take the next step</p>
                <h2 className="mt-3 text-2xl font-semibold">Ready to begin?</h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">Start an application, save your progress, and return when you are ready.</p>
                <ApplyLink className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100" label="Apply online" withArrow />
                <Link to={paths.programs} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/25 text-sm font-medium text-white hover:bg-white/10">Browse programmes<ArrowRight className="h-4 w-4" /></Link>
              </div>
              <div className="rounded-2xl border border-line bg-white p-5">
                <h3 className="flex items-center gap-2 font-semibold"><FileCheck2 className="h-4 w-4 text-primary" />Before you apply</h3>
                <p className="mt-3 text-sm leading-6 text-ink-muted">Document requirements depend on the selected programme and admission session. Check the application form for the current requirements.</p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="bg-primary-soft py-20 md:py-24">
        <div className="public-container">
          <SectionHeading eyebrow="Dates and availability" title="Plan ahead." description="Admission sessions and application deadlines are confirmed by the admissions office. Check this page for the latest published information." />
          {optionsQuery.isLoading ? <p role="status" className="mt-6 text-sm text-ink-muted">Loading current admission sessions…</p>
            : optionsQuery.isError ? <p role="alert" className="mt-6 text-sm text-danger">{getApiErrorMessage(optionsQuery.error, 'Admission sessions could not be loaded.')}</p>
              : optionsQuery.data?.length ? (
                <div className="mt-8 space-y-4">
                  {optionsQuery.data.map((session) => (
                    <article key={session.id} className="grid gap-4 rounded-2xl border border-white bg-white p-5 sm:grid-cols-[1fr_auto] sm:items-center md:p-6">
                      <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">{session.name}</p><h3 className="mt-2 text-lg font-semibold">Application session</h3></div>
                      <div className="flex items-center gap-3 rounded-xl bg-portal-paper px-4 py-3 text-sm"><CalendarDays className="h-4 w-4 text-primary" /><span>{session.applicationStartDate ?? 'Opening date to be confirmed'} – {session.applicationEndDate ?? 'Closing date to be confirmed'}</span></div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-8 rounded-2xl border border-white bg-white p-6">
                  <CalendarDays className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 font-semibold">Key dates are being confirmed</h3>
                  <p className="mt-2 text-sm text-ink-muted">Please contact admissions for current intake dates and programme availability.</p>
                </div>
              )}
        </div>
      </section>

      <section className="bg-white py-20 md:py-24">
        <div className="public-container grid gap-10 lg:grid-cols-[1fr_320px]">
          <div>
            <SectionHeading eyebrow="Costs and support" title="Understand your options." description="Tuition varies by programme and study level. Review fee guidance and explore scholarships before you apply." />
            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <Link to={paths.tuitionFees} className="public-lift rounded-2xl border border-line p-6">
                <WalletCards className="h-6 w-6 text-primary" /><h3 className="mt-4 font-semibold">Tuition & fees</h3><p className="mt-2 text-sm leading-6 text-ink-muted">See the published fee guidance and ask about payment arrangements.</p><span className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Review fee information<ArrowRight className="h-4 w-4" /></span>
              </Link>
              <Link to={paths.scholarships} className="public-lift rounded-2xl border border-line p-6">
                <FileCheck2 className="h-6 w-6 text-primary" /><h3 className="mt-4 font-semibold">Scholarships</h3><p className="mt-2 text-sm leading-6 text-ink-muted">View scholarship schemes currently published for applicants.</p><span className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary">Explore scholarships<ArrowRight className="h-4 w-4" /></span>
              </Link>
            </div>
            <div className="mt-10">
              <SectionHeading eyebrow="Questions" title="Admissions FAQ" />
              {faqsQuery.isLoading ? <p role="status" className="mt-4 text-sm text-ink-muted">Loading published FAQs…</p>
                : faqsQuery.isError ? <p role="alert" className="mt-4 text-sm text-danger">{getApiErrorMessage(faqsQuery.error, 'Published FAQs could not be loaded.')}</p>
                  : faqsQuery.data?.rows.length ? <div className="mt-4 space-y-3">{faqsQuery.data.rows.map((item) => <details key={item.id} className="rounded-xl border border-line bg-white p-4"><summary className="cursor-pointer font-medium">{item.title}</summary><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink-muted">{item.body}</p></details>)}</div>
                    : <p className="mt-4 rounded-xl bg-portal-paper p-4 text-sm text-ink-muted">No admissions FAQs have been published.</p>}
            </div>
          </div>
          <aside className="h-fit rounded-2xl bg-primary p-6 text-white lg:sticky lg:top-24">
            <h2 className="text-xl font-semibold">Need a hand?</h2>
            <p className="mt-3 text-sm leading-6 text-white/85">Our admissions team can help with programme choices, required documents, and application steps.</p>
            <Link to={paths.contact} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink hover:bg-primary-soft">Contact admissions<ArrowRight className="h-4 w-4" /></Link>
          </aside>
        </div>
      </section>
    </>
  );
}
