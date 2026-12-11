import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Filter, LayoutList, MoreHorizontal, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { EmptyState } from '@/components/ui/empty-state';
import { getApiErrorMessage } from '@/services/apiErrors';
import {
  getAdminAdmissionConfiguration,
  getAdminAdmissionInquiries,
  getAdminAdmissionOffers,
  getAdminApplications,
  getAdminEnrollments,
} from '@/admin/admissions/services/adminAdmissionService';

export type AdmissionTabKind = 'table' | 'split';

export type AdmissionLiveEndpoint =
  | 'cycles'
  | 'applications'
  | 'leads'
  | 'offers'
  | 'enrollment';

export interface AdmissionLiveTabConfig {
  title: string;
  columns: readonly string[];
  kind?: AdmissionTabKind;
  endpoint?: AdmissionLiveEndpoint;
}

type AdmissionRow = { values: string[]; key: string };
type LiveRows = { rows: AdmissionRow[]; total?: number; source: string };

function text(value: unknown, fallback = '—'): string {
  if (typeof value === 'string' && value.trim()) return value;
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function StatusTag({ children }: { children: string }) {
  return (
    <span className="academic-status-tag academic-status-neutral">
      <span>{children}</span>
    </span>
  );
}

function AdmissionFilters({ title, cycleId }: { title: string; cycleId: string }) {
  return (
    <Card className="academic-card">
      <CardHeader className="academic-card-heading">
        <CardTitle>Filters and controls</CardTitle>
        <span className="academic-muted text-xs">Connected to Admission API · Cycle: {cycleId}</span>
      </CardHeader>
      <CardContent className="academic-card-content">
        <div className="academic-toolbar">
          <div className="academic-toolbar-filters">
            <label className="academic-field">
              <span>Search</span>
              <span className="academic-search">
                <Search className="size-3.5" />
                <input className="academic-control" placeholder={`Search ${title.toLowerCase()}`} />
              </span>
            </label>
            <label className="academic-field">
              <span>Status</span>
              <select className="academic-control" defaultValue="all">
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="complete">Complete</option>
              </select>
            </label>
          </div>
          <button type="button" className="academic-control inline-flex items-center gap-2 px-3">
            <Filter className="size-3.5" />
            More filters
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

function AdmissionTable({
  config,
  live,
  loading,
}: {
  config: AdmissionLiveTabConfig;
  live: LiveRows | null;
  loading: boolean;
}) {
  return (
    <Card className="academic-card">
      <CardHeader className="academic-card-heading">
        <CardTitle>{config.title} records</CardTitle>
        <span className="academic-muted text-xs">
          {loading
            ? 'Loading…'
            : live?.total === undefined
              ? `${live?.rows.length ?? 0} records`
              : `${live.rows.length} of ${live.total} records`}
        </span>
      </CardHeader>
      <CardContent className="academic-card-content">
        {loading ? (
          <p role="status" className="academic-muted">Loading live records…</p>
        ) : live?.rows.length ? (
          <div className="academic-table-scroll">
            <table className="academic-table">
              <thead>
                <tr>
                  {config.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {live.rows.map((row) => (
                  <tr key={row.key}>
                    {config.columns.map((column, index) => (
                      <td key={column}>
                        {index === config.columns.length - 1 ? (
                          <StatusTag>{row.values[index] ?? '—'}</StatusTag>
                        ) : (
                          row.values[index] ?? '—'
                        )}
                      </td>
                    ))}
                    <td className="academic-row-actions">
                      <button type="button" aria-label={`Open ${row.key}`} className="academic-icon-button">
                        <MoreHorizontal className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={LayoutList}
            title="No records returned"
            description={live?.source ?? 'The Admission API returned no records for this view.'}
            className="py-8"
          />
        )}
      </CardContent>
    </Card>
  );
}

function AdmissionSplitPanel({
  config,
  live,
  loading,
}: {
  config: AdmissionLiveTabConfig;
  live: LiveRows | null;
  loading: boolean;
}) {
  return (
    <div className="academic-two-column">
      <AdmissionTable config={config} live={live} loading={loading} />
      <Card className="academic-card">
        <CardHeader className="academic-card-heading">
          <CardTitle>{config.title} editor</CardTitle>
        </CardHeader>
        <CardContent className="academic-card-content">
          <EmptyState
            icon={LayoutList}
            title="Design pending"
            description="The live read model is connected. Create and edit actions will be enabled when their backend command contract is exposed."
            className="py-8"
          />
        </CardContent>
      </Card>
    </div>
  );
}

function fetchRowsForEndpoint(endpoint?: AdmissionLiveEndpoint): Promise<LiveRows> {
  if (endpoint === 'applications') {
    return getAdminApplications({ page: 1, pageSize: 25 }).then((result) => ({
      total: result.total,
      source: 'Applications endpoint',
      rows: result.items.map((item) => ({
        key: String(item.id),
        values: [
          text(item.applicationNumber, `Application ${item.id}`),
          text(`${item.applicantProfile?.firstName ?? ''} ${item.applicantProfile?.lastName ?? ''}`.trim()),
          text(item.programAdmissionSession?.program?.name),
          text(item.paymentStatus),
          text(item.applicationStatus),
        ],
      })),
    }));
  }

  if (endpoint === 'leads') {
    return getAdminAdmissionInquiries().then((items) => ({
      source: 'Admission inquiries endpoint',
      rows: items.map((item) => ({
        key: String(item.id),
        values: [
          text(item.fullName),
          text(item.email ?? item.phone),
          text(item.notes),
          text(item.nextFollowUpAt),
          text(item.status),
        ],
      })),
    }));
  }

  if (endpoint === 'offers') {
    return getAdminAdmissionOffers().then((items) => ({
      source: 'Admission offers endpoint',
      rows: items.map((item) => ({
        key: String(item.id),
        values: [
          String(item.id),
          String(item.applicationId),
          text(item.status),
          text(item.expiresAt),
          '—',
        ],
      })),
    }));
  }

  if (endpoint === 'enrollment') {
    return getAdminEnrollments().then((items) => ({
      source: 'Enrollment endpoint',
      rows: items.map((item) => ({
        key: String(item.id),
        values: [
          String(item.applicationId),
          text(item.enrollmentNumber),
          text(item.status),
          text(item.studentUserId),
          text(item.activation?.emailStatus),
        ],
      })),
    }));
  }

  if (endpoint === 'cycles') {
    return getAdminAdmissionConfiguration().then((items) => ({
      source: 'Admission sessions endpoint',
      rows: items.map((item) => ({
        key: String(item.id),
        values: [
          item.name,
          item.academicYear,
          `${item.applicationStartDate} – ${item.applicationEndDate}`,
          item.status,
          item.isActive ? 'Ready' : 'Inactive',
        ],
      })),
    }));
  }

  return Promise.resolve({
    source: 'No verified read contract is registered for this workflow yet.',
    rows: [],
  });
}

export function AdmissionLiveTab({
  config,
  cycleId,
}: {
  config: AdmissionLiveTabConfig;
  cycleId: string;
}) {
  const [searchParams] = useSearchParams();
  const previewState = searchParams.get('state');
  const [live, setLive] = useState<LiveRows | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (previewState === 'empty') {
      setLoading(false);
      setError('');
      setLive({ rows: [], source: `Preview empty state for ${config.title}.` });
      return;
    }
    if (previewState === 'loading') {
      setLoading(true);
      setError('');
      return;
    }
    if (previewState === 'error') {
      setLoading(false);
      setError(`Preview error state for ${config.title}.`);
      return;
    }

    setLoading(true);
    setError('');
    fetchRowsForEndpoint(config.endpoint)
      .then(setLive)
      .catch((reason: unknown) => setError(getApiErrorMessage(reason)))
      .finally(() => setLoading(false));
  }, [config.endpoint, config.title, previewState]);

  useEffect(() => {
    setLive(null);
    load();
  }, [load, cycleId]);

  const isConnected = Boolean(config.endpoint) || previewState === 'loading' || previewState === 'empty';

  return (
    <div className="academic-stack">
      <AdmissionFilters title={config.title} cycleId={cycleId} />
      {isConnected ? (
        config.kind === 'split' ? (
          <AdmissionSplitPanel config={config} live={live} loading={loading} />
        ) : (
          <AdmissionTable config={config} live={live} loading={loading} />
        )
      ) : (
        <EmptyState
          icon={LayoutList}
          title="Backend contract pending"
          description="This page is intentionally not using dummy records. Its verified backend read contract will be connected in the next workflow slice."
          className="py-12"
        />
      )}
      {error ? (
        <div role="alert" className="academic-widget-error">
          <AlertTriangle className="size-4" />
          <span>{error}</span>
          <button type="button" onClick={load} className="academic-control">
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
