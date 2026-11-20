import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { displayFont } from '@/lib/theme';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { scholarshipDocuments } from '@/data/scholarships';
import { ApplyLink } from '@/components/shared/ApplyLink';
import { getApiErrorMessage } from '@/services/apiErrors';
import { getPublicScholarships } from '@/services/publicContentService';
import { isDemoMode } from '@/lib/dataMode';
import { paths } from '@/routes/paths';
import type { Scholarship } from '@/types/university';

function ScholarshipCard({ item }: { item: Scholarship }) {
  return (
    <article className="flex flex-col bg-white p-7">
      <p className="text-sm text-slate-600">{item.category ?? (item.type === 'merit' ? 'Merit-based' : 'Need-based')}</p>
      <h3 className={`${displayFont} mt-2 text-xl leading-snug`}>{item.name}</h3>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.summary}</p>
      <p className="mt-4 text-xs text-slate-500">Illustrative deadline: {item.deadline ?? 'Not configured'}</p>
      <h4 className="mt-5 text-sm font-medium">Eligibility</h4>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
        {item.eligibility.map((rule) => <li key={rule}>{rule}</li>)}
      </ul>
      {item.benefits?.length ? (
        <>
          <h4 className="mt-5 text-sm font-medium">Illustrative benefits</h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            {item.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
          </ul>
        </>
      ) : null}
      {item.requiredDocuments?.length ? (
        <>
          <h4 className="mt-5 text-sm font-medium">Required documents</h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            {item.requiredDocuments.map((document) => <li key={document}>{document}</li>)}
          </ul>
        </>
      ) : null}
      {item.instructions?.length ? (
        <>
          <h4 className="mt-5 text-sm font-medium">Application instructions</h4>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
            {item.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
          </ul>
        </>
      ) : null}
      <Link to={paths.admissionsApply} className="mt-6 inline-flex self-start text-sm font-medium text-primary underline">
        Apply through admissions
      </Link>
    </article>
  );
}

export function ScholarshipsPage() {
  const [checkerOpen, setCheckerOpen] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const scholarshipsQuery = useQuery({ queryKey: ['public-scholarships'], queryFn: getPublicScholarships });
  const scholarships = scholarshipsQuery.data ?? [];
  const categories = [...new Set(scholarships.map((item) => item.category ?? (item.type === 'merit' ? 'Merit-based' : 'Need-based')))];
  return (
    <>
      <PageHero
        eyebrow="Scholarships"
        title="Scholarships and financial assistance"
        description="Browse illustrative merit, need, sports, research, and other financial support categories. Confirm official eligibility and award conditions before relying on any information."
        actions={<ApplyLink withArrow label="Apply for admission" />}
      />

      <section className="page-container py-16">
        <div className="mb-6 rounded-xl border border-primary/20 bg-primary-soft p-4 text-sm text-ink">
          This site uses fictional demonstration records. Scholarship amounts, eligibility, deadlines, and decisions are not official university policies.
        </div>
        <div className="mb-10 rounded-2xl border border-line bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="text-xl font-semibold">Not sure where to start?</h2><p className="mt-1 text-sm text-ink-muted">Use this quick self-check to find scholarship categories worth exploring.</p></div>
            <button type="button" aria-expanded={checkerOpen} aria-controls="scholarship-checker" onClick={() => setCheckerOpen((open) => !open)} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover">
              {checkerOpen ? 'Close self-check' : 'Check if you may qualify'}
            </button>
          </div>
          {checkerOpen && (
            <div id="scholarship-checker" className="mt-5 border-t border-line pt-5">
              <p className="text-sm text-ink-muted">Select any that describe your situation. This is general guidance, not an eligibility decision.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  ['merit', 'I have a strong academic record'],
                  ['need', 'I would benefit from financial support'],
                  ['achievement', 'I have research, sport, or community achievements'],
                ].map(([value, label]) => (
                  <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl bg-portal-paper px-4 text-sm">
                    <input type="checkbox" checked={interests.includes(value)} onChange={(event) => setInterests((current) => event.target.checked ? [...current, value] : current.filter((item) => item !== value))} className="h-4 w-4 accent-primary" />
                    {label}
                  </label>
                ))}
              </div>
              {interests.length > 0 && <p role="status" className="mt-4 rounded-lg bg-primary-soft p-4 text-sm text-ink">You may want to explore {interests.includes('merit') ? 'merit-based ' : ''}{interests.includes('need') ? 'need-based ' : ''}{interests.includes('achievement') ? 'achievement-related ' : ''}support. Review each opportunity’s published requirements and confirm details with admissions.</p>}
            </div>
          )}
        </div>
        <SectionHeading eyebrow="Open opportunities" title="Available scholarships" />
        {scholarshipsQuery.isLoading ? <p role="status" className="text-slate-600">Loading scholarships…</p>
          : scholarshipsQuery.isError ? <p role="alert" className="text-red-700">{getApiErrorMessage(scholarshipsQuery.error, 'Scholarships could not be loaded.')}</p>
            : scholarships.length ? (
              <>
                <ul aria-label="Scholarship categories" className="mb-5 flex flex-wrap gap-2 text-xs">
                  {categories.map((category) => <li key={category} className="rounded-full bg-slate-50 px-3 py-1">{category}</li>)}
                </ul>
                <div className="grid gap-px overflow-hidden rounded-xl bg-slate-200 md:grid-cols-2 xl:grid-cols-3">
                  {scholarships.map((item) => <ScholarshipCard key={item.id} item={item} />)}
                </div>
              </>
            ) : <p className="text-slate-600">{isDemoMode ? 'No illustrative scholarship records are available.' : 'Scholarship records are not available because the backend does not currently provide a scholarship API.'}</p>}
      </section>

      <section className="bg-slate-50 py-16">
        <div className="page-container grid gap-12 md:grid-cols-2">
          <div>
    <SectionHeading eyebrow="Process" title="How to apply" description="Create an admission applicant account, then submit your scholarship information alongside your application." />
            <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-600">
              <li>Review each opportunity’s illustrative eligibility and document checklist.</li>
              <li>Sign in to your admission applicant account and select a scholarship to apply.</li>
              <li>Complete academic information and financial details when requested.</li>
              <li>Mark supporting documents as simulated uploads, then save or submit the application.</li>
              <li>Track review status and remarks from your scholarship dashboard.</li>
            </ol>
            <Link to={paths.admissionsLogin} className="mt-5 inline-block text-sm font-medium text-primary underline">Sign in as an applicant</Link>
          </div>
          <div>
            <SectionHeading title="Document guidance" />
            <ul className="list-disc space-y-3 pl-5 text-slate-600">
              {scholarshipDocuments.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="page-container py-16">
        <div className="max-w-3xl">
          <SectionHeading eyebrow="FAQ" title="Frequently asked questions" />
          <div className="space-y-4 text-sm text-slate-600">
            <details className="rounded-xl border border-slate-900/10 p-4"><summary className="cursor-pointer font-medium text-slate-950">Are these awards official?</summary><p className="mt-3">No. These are illustrative demo records and do not state university policy or promise funding.</p></details>
            <details className="rounded-xl border border-slate-900/10 p-4"><summary className="cursor-pointer font-medium text-slate-950">Are payments or awards real in demo mode?</summary><p className="mt-3">No. Demo submissions and award statuses are stored only in this browser; no money is collected or disbursed.</p></details>
            <details className="rounded-xl border border-slate-900/10 p-4"><summary className="cursor-pointer font-medium text-slate-950">Can an approved scholarship change an admission decision?</summary><p className="mt-3">No. Scholarship decisions and admission decisions are separate workflows.</p></details>
          </div>
        </div>
      </section>
    </>
  );
}
