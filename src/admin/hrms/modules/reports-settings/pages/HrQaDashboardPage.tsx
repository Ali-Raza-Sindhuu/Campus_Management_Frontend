import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FlaskConical, ListChecks, Play, RefreshCw } from 'lucide-react';
import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';

type Requirement = {
  id: number;
  moduleCode: string;
  requirementKey: string;
  title: string;
  requirementText: string;
  verificationStatus: 'PENDING' | 'PARTIAL' | 'VERIFIED' | 'BLOCKED';
  testFile: string | null;
  testName: string | null;
};

type MockAdapter = { code: string; name: string; status: string; enabledByDefault: boolean };

type QaOverview = {
  environment: string;
  databaseName: string;
  requirements: Requirement[];
  recentRuns: Array<{ id: number; moduleCode: string; runLabel: string; status: string; startedAt: string; summary?: Record<string, unknown> }>;
  recentResults: Array<{ id: number; runId: number; requirementKey: string; testName: string | null; status: string; evidence: Record<string, unknown> | null }>;
  summary: { moduleCount: number; requirementCount: number; verifiedCount: number; pendingCount: number; runCount: number; passedTestCount: number; failedTestCount: number; blockedRequirementCount: number };
};

type Envelope<T> = { success: boolean; message: string; data: T };

export default function HrQaDashboardPage() {
  const [overview, setOverview] = useState<QaOverview | null>(null);
  const [adapters, setAdapters] = useState<MockAdapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [overviewResponse, adapterResponse] = await Promise.all([
        apiDataClient.get<Envelope<QaOverview>>(endpoints.admin.hrQaOverview),
        apiDataClient.get<Envelope<MockAdapter[]>>(endpoints.admin.hrQaMockAdapters),
      ]);
      if (!overviewResponse.data.success) throw new Error(overviewResponse.data.message);
      if (!adapterResponse.data.success) throw new Error(adapterResponse.data.message);
      setOverview(overviewResponse.data.data);
      setAdapters(adapterResponse.data.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load the HR QA environment.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const statusStyle = (status: string) => {
    if (status === 'VERIFIED' || status === 'PASSED') return 'bg-emerald-50 text-emerald-700';
    if (status === 'BLOCKED' || status === 'FAILED') return 'bg-rose-50 text-rose-700';
    if (status === 'PARTIAL' || status === 'RUNNING') return 'bg-amber-50 text-amber-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <main className="space-y-5 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-wider text-primary">HRMS / Quality Assurance</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Centralized HR QA Dashboard</h1><p className="mt-1 text-sm text-slate-500">Requirements, mock dependencies, test runs and verification evidence in the local CMS development database.</p></div>
        <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-semibold"><RefreshCw size={15}/> Refresh</button>
      </header>
      {error && <p role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={17}/>{error}</p>}
      {overview && (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            {([
              ['Modules', overview.summary.moduleCount, FlaskConical],
              ['Requirements', overview.summary.requirementCount, ListChecks],
              ['Latest run passed', overview.summary.passedTestCount, CheckCircle2],
              ['Latest run failed', overview.summary.failedTestCount, AlertCircle],
              ['Blocked requirements', overview.summary.blockedRequirementCount, AlertCircle],
              ['Recent runs', overview.summary.runCount, Play],
            ] as const).map(([label, value, Icon]) => <article key={label} className="rounded-xl border bg-white p-4"><div className="flex justify-between text-sm text-slate-500"><span>{label}</span><Icon size={17}/></div><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></article>)}
          </section>
          <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="overflow-hidden rounded-xl border bg-white"><div className="border-b p-5"><h2 className="font-semibold">Requirement verification tracker</h2><p className="mt-1 text-xs text-slate-500">A requirement is verified only after actual test evidence is recorded.</p></div><div className="divide-y">{overview.requirements.map((requirement) => <article key={requirement.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-slate-400">{requirement.moduleCode} · {requirement.requirementKey}</p><h3 className="mt-1 font-semibold text-slate-900">{requirement.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{requirement.requirementText}</p>{requirement.testFile && <p className="mt-2 text-xs text-slate-500">Evidence: {requirement.testFile}{requirement.testName ? ` · ${requirement.testName}` : ''}</p>}</div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(requirement.verificationStatus)}`}>{requirement.verificationStatus}</span></div></article>)}</div></div>
            <div className="space-y-5">
              <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Configured CMS database</h2><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs text-slate-500">Environment</dt><dd className="mt-1 font-semibold text-slate-800">{overview.environment}</dd></div><div><dt className="text-xs text-slate-500">Database</dt><dd className="mt-1 font-mono text-xs text-slate-800">{overview.databaseName}</dd></div></dl><p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">The HR QA runner uses this configured CMS database; it never switches to a separate test database. It is opt-in: set <code>CMS_ENABLE_DB_TESTS=true</code> in the backend shell before running <code>npm run test:hr-qa</code>. Review the suite first: it creates fictional test records and persists QA run results. Never run demo seeding or QA tests against production data.</p></section>
              <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Mock adapters</h2><div className="mt-4 space-y-3">{adapters.map((adapter) => <div key={adapter.code} className="flex items-start justify-between gap-3 border-b pb-3 last:border-0"><div><p className="text-sm font-semibold">{adapter.name}</p><p className="mt-1 text-xs text-slate-500">{adapter.code}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{adapter.status}</span></div>)}</div></section>
              <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Recent runs</h2><div className="mt-4 space-y-3">{overview.recentRuns.map((run) => <div key={run.id} className="border-b pb-3 last:border-0"><div className="flex justify-between gap-3"><p className="text-sm font-semibold">{run.runLabel}</p><span className={`h-fit rounded-full px-2 py-1 text-xs ${statusStyle(run.status)}`}>{run.status}</span></div><p className="mt-1 text-xs text-slate-500">{run.moduleCode} · {run.startedAt.slice(0, 16).replace('T', ' ')}</p><p className="mt-1 text-xs text-slate-500">Passed: {String((run.summary as Record<string, unknown> | undefined)?.passedTests ?? '—')} · Failed: {String((run.summary as Record<string, unknown> | undefined)?.failedTests ?? '—')}</p></div>)}</div>{overview.recentRuns.length === 0 && <p className="mt-4 text-sm text-slate-500">No QA runs yet.</p>}</section>
              <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Latest recorded test evidence</h2><div className="mt-4 space-y-3">{overview.recentResults.slice(0, 10).map((result) => <div key={result.id} className="border-b pb-3 last:border-0"><div className="flex justify-between gap-3"><p className="text-sm font-semibold">{result.requirementKey}</p><span className={`h-fit rounded-full px-2 py-1 text-xs ${statusStyle(result.status)}`}>{result.status}</span></div><p className="mt-1 text-xs leading-5 text-slate-500">{result.testName ?? 'No matching automated test is registered for this requirement.'}</p></div>)}</div>{overview.recentResults.length === 0 && <p className="mt-4 text-sm text-slate-500">No test evidence has been recorded.</p>}</section>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
