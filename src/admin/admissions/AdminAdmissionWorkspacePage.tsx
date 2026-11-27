import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  Filter,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
  XCircle,
  AlertCircle,
  ArrowLeft,
  Eye,
  Check,
  DollarSign,
  ChevronRight,
  Send,
  Building2,
  ArrowUpRight
} from 'lucide-react';
import {
  getAdminApplications,
  getAdminApplication,
  getAdminDashboard,
  getAdminAdmissionInquiries,
  updateAdminAdmissionInquiry,
  getAdminAdmissionConfiguration,
  getAdminAdmissionOffers,
  getAdminEnrollments,
  getAdmissionBankSettings,
  updateAdmissionBankSettings,
  saveManualApplication,
  submitManualApplication,
  submitManualBankPaymentEvidence,
  uploadManualDocument,
  runReviewCommand,
  recordDirectAdmissionDecision,
  issueDirectAdmissionOffer,
  withdrawDirectAdmissionOffer,
  approveDirectEnrollment,
  updateProgramOffering,
  updateAdmissionSession,
  createManualApplicantActivationInvitation,
  getAdminDocumentUrl,
  type AdminAdmissionInquiry,
  type AdmissionInquiryStatus,
  type AdminAdmissionSession,
  type AdmissionBankSettings,
  type AdminEnrollment,
  type EnrollmentApprovalResult
} from '@/admin/admissions/services/adminAdmissionService';
import { AdminInternationalDetailsPanel } from '@/admin/admissions/AdminInternationalDetailsPanel';
import { getApiErrorMessage } from '@/services/apiErrors';
import type {
  ApplicationDetail,
  ApplicationFilters,
  ApplicationRow,
  DashboardData
} from '@/admin/types/admin';
import { getAdminAdmissionSteps, type AdminAdmissionStepId } from '@/admin/admissions/lib/admissionTimeline';
import { AdmissionStepCard, AdmissionStepper } from '@/pages/student/admission/AdmissionStepper';
import { university } from '@/data/university';
import { paths } from '@/routes/paths';

type ApplicantSummary = {
  student?: { name?: string | null; email?: string | null } | null;
  applicantProfile?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null;
  admissionSession?: { name?: string | null } | null;
  programAdmissionSession?: { program?: { name?: string | null } | null } | null;
};

function getApplicantName(application: ApplicantSummary): string {
  const profileName = [application.applicantProfile?.firstName, application.applicantProfile?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();
  return application.student?.name?.trim() || profileName || 'Applicant';
}

function getApplicantEmail(application: ApplicantSummary): string {
  return application.student?.email || application.applicantProfile?.email || '—';
}

function getProgramName(application: ApplicantSummary): string {
  return application.programAdmissionSession?.program?.name || '—';
}

function getSessionName(application: ApplicantSummary): string {
  return application.admissionSession?.name || '—';
}

function ActiveAdmissionSessionBadge() {
  const [label, setLabel] = useState('Loading admission session…');
  useEffect(() => {
    let active = true;
    getAdminAdmissionConfiguration()
      .then((sessions) => {
        if (!active) return;
        const current = sessions.find((session) => session.isActive);
        setLabel(current ? `${current.name} Active` : 'No active admission session');
      })
      .catch(() => {
        if (active) setLabel('Admission session unavailable');
      });
    return () => { active = false; };
  }, []);
  return <>{label}</>;
}

export function AdminAdmissionWorkspacePage() {
  const { module: rawModule, id: detailId } = useParams<{ module?: string; id?: string }>();
  const navigate = useNavigate();

  // Normalize module key
  const activeModule = useMemo(() => {
    if (!rawModule || rawModule === 'overview') return 'overview';
    if (rawModule === 'review-queues' || rawModule === 'applicants') return 'applications';
    if (rawModule === 'configuration' || rawModule === 'seats') return 'sessions';
    if (rawModule === 'fees') return 'payments';
    return rawModule;
  }, [rawModule]);

  // Global state
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Auto-dismiss notices after 5 seconds
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Tab definitions
  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, path: '/admin/admission' },
    { id: 'applications', label: 'Applications Queue', icon: FileText, path: '/admin/admission/applications' },
    { id: 'manual-applications', label: 'Manual Entry', icon: UserPlus, path: '/admin/admission/manual-applications' },
    { id: 'sessions', label: 'Sessions & Seats', icon: Calendar, path: '/admin/admission/sessions' },
    { id: 'offers', label: 'Admission Offers', icon: Award, path: '/admin/admission/offers' },
    { id: 'enrollments', label: 'Enrollments', icon: GraduationCap, path: '/admin/admission/enrollments' },
    { id: 'payments', label: 'Payment Verification', icon: CreditCard, path: '/admin/admission/payments' },
    { id: 'inquiries', label: 'Inquiries', icon: Mail, path: '/admin/admission/inquiries' },
    { id: 'letters', label: 'Offer Letters', icon: FileCheck2, path: '/admin/admission/letters' },
    { id: 'settings', label: 'Settings', icon: Settings2, path: '/admin/admission/settings' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Workspace Header */}
      <div className="rounded-2xl border border-rose-900/20 bg-gradient-to-r from-rose-950 via-slate-900 to-rose-900 p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-amber-400/20 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
                Admissions Directorate
              </span>
              <span className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200">
                <ActiveAdmissionSessionBadge />
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
              Admissions & Enrollment Management
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Complete applicant lifecycle: screening, document and fee verification, merit evaluation, offers, and student matriculation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/admission/manual-applications"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
            >
              <Plus className="size-4" />
              New Manual Application
            </Link>
            <Link
              to="/admin/admission/applications"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
            >
              <FileText className="size-4" />
              Applications Queue
            </Link>
          </div>
        </div>

        {/* Workspace Navigation Bar */}
        <div className="mt-6 flex flex-wrap gap-1.5 border-t border-white/10 pt-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeModule === tab.id && !detailId;
            return (
              <Link
                key={tab.id}
                to={tab.path}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-white text-rose-950 shadow-sm font-semibold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`size-3.5 ${isActive ? 'text-rose-900' : 'text-slate-300'}`} />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Global Action Feedback Alert */}
      {notice && (
        <div
          className={`flex items-center justify-between rounded-xl p-4 text-sm font-medium ${
            notice.type === 'success'
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="size-5 text-emerald-600" />
            ) : (
              <AlertCircle className="size-5 text-rose-600" />
            )}
            <span>{notice.message}</span>
          </div>
          <button
            onClick={() => setNotice(null)}
            className="text-xs uppercase tracking-wider text-slate-500 hover:text-slate-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Content Rendering Switch */}
      {detailId && activeModule === 'payments' ? (
        <PaymentDetailView
          id={Number(detailId)}
          onBack={() => navigate('/admin/admission/payments')}
          notify={(type, message) => setNotice({ type, message })}
        />
      ) : detailId ? (
        <ApplicationDetailView
          id={Number(detailId)}
          onBack={() => navigate('/admin/admission/applications')}
          notify={(type, message) => setNotice({ type, message })}
        />
      ) : activeModule === 'applications' ? (
        <ApplicationsQueueView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'manual-applications' ? (
        <ManualApplicationView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'sessions' ? (
        <SessionsConfigurationView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'offers' ? (
        <OffersManagementView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'enrollments' ? (
        <EnrollmentsManagementView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'payments' ? (
        <PaymentsVerificationView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'inquiries' ? (
        <InquiriesView />
      ) : activeModule === 'letters' ? (
        <OfferLettersView notify={(type, message) => setNotice({ type, message })} />
      ) : activeModule === 'settings' ? (
        <SettingsView notify={(type, message) => setNotice({ type, message })} />
      ) : (
        <OverviewDashboardView notify={(type, message) => setNotice({ type, message })} />
      )}
    </div>
  );
}

/* =========================================================================
   1. OVERVIEW DASHBOARD VIEW
   ========================================================================= */
function OverviewDashboardView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const dash = await getAdminDashboard();
      setData(dash);
    } catch {
      notify('error', 'Unable to load admission dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw className="size-5 animate-spin text-rose-900" />
          <span className="text-sm font-medium">Loading admission statistics...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Applications"
          value={data.metrics.totalApplications}
          subtext={`${data.metrics.onlineApplications} online · ${data.metrics.physicalApplications} walk-in`}
          icon={FileText}
          accent="rose"
        />
        <MetricCard
          title="Payment Status"
          value={data.metrics.paidApplications}
          subtext={`${data.metrics.pendingPayments} pending verification`}
          icon={CreditCard}
          accent="amber"
        />
        <MetricCard
          title="Eligible & Selected"
          value={data.metrics.eligibleApplicants}
          subtext={`${data.metrics.selectedApplicants} offer issued / accepted`}
          icon={UserCheck}
          accent="emerald"
        />
        <MetricCard
          title="Final Enrolled"
          value={data.metrics.enrolledStudents}
          subtext={`${data.metrics.rejectedApplicants} rejected applications`}
          icon={GraduationCap}
          accent="blue"
        />
      </div>

      {/* Action Banners */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <div className="flex items-center gap-3.5">
            <div className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800">
              <FileCheck2 className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Document Verification Queue</h3>
              <p className="text-xs text-slate-600">
                {data.pendingTasks.documents} applicant documents waiting for review
              </p>
            </div>
          </div>
          <Link
            to="/admin/admission/applications"
            className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
          >
            Review Docs
          </Link>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/60 p-5">
          <div className="flex items-center gap-3.5">
            <div className="grid size-10 place-items-center rounded-xl bg-rose-100 text-rose-900">
              <CreditCard className="size-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">Payment Verification Queue</h3>
              <p className="text-xs text-slate-600">
                {data.pendingTasks.payments} payment vouchers awaiting bank check
              </p>
            </div>
          </div>
          <Link
            to="/admin/admission/payments"
            className="rounded-xl bg-rose-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-800"
          >
            Review Payments
          </Link>
        </div>
      </div>

      {/* Breakdown Grids */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Breakdown by Program */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Intake by Degree Programme</h3>
            <span className="text-xs text-slate-500">Applications</span>
          </div>
          <div className="space-y-3">
            {data.byProgram?.map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <span className="text-sm font-medium text-slate-700">{item.name}</span>
                <span className="rounded-full bg-rose-900/10 px-2.5 py-0.5 text-xs font-semibold text-rose-900">
                  {item.count} applicants
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Breakdown by Session */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Applications by Academic Session</h3>
            <span className="text-xs text-slate-500">Distribution</span>
          </div>
          <div className="space-y-3">
            {data.bySession?.map((item) => (
              <div key={item.name} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <span className="text-sm font-medium text-slate-700">{item.name}</span>
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                  {item.count} total
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Applications Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <div>
            <h3 className="font-semibold text-slate-900">Recent Applications</h3>
            <p className="text-xs text-slate-500">Latest applicants submitted across online and manual channels</p>
          </div>
          <Link
            to="/admin/admission/applications"
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-900 hover:underline"
          >
            View all applications <ChevronRight className="size-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Applicant #</th>
                <th className="px-4 py-3">Applicant Name</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentApplications?.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                    {app.applicationNumber}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{getApplicantName(app)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                      {app.applicationSource}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={app.applicationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/admin/admission/applications/${app.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="size-3 text-slate-500" />
                      Review
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   2. APPLICATIONS QUEUE VIEW
   ========================================================================= */
function ApplicationsQueueView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const pageSize = 20;
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');

  const fetchApplications = async (requestedPage = page) => {
    try {
      setLoading(true);
      const filters: ApplicationFilters = {};
      if (statusFilter !== 'ALL') filters.applicationStatus = statusFilter;
      if (sourceFilter !== 'ALL') filters.applicationSource = sourceFilter;
      if (paymentFilter !== 'ALL') filters.paymentStatus = paymentFilter;
      if (search.trim()) filters.search = search.trim();
      filters.page = requestedPage;
      filters.pageSize = pageSize;

      const result = await getAdminApplications(filters);
      setApplications(result.items);
      setTotal(result.total);
    } catch {
      notify('error', 'Failed to retrieve application queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, sourceFilter, paymentFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    if (page === 1) fetchApplications(1);
  };

  const statusOptions = [
    'ALL',
    'DRAFT',
    'SUBMITTED',
    'UNDER_REVIEW',
    'VERIFIED',
    'ELIGIBLE',
    'NEEDS_CORRECTION',
    'ACCEPTED',
    'REJECTED',
    'ENROLLED',
  ];

  return (
    <div className="space-y-4">
      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
          <div className="relative min-w-[240px] flex-1">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, CNIC or app #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs outline-none focus:border-rose-900 focus:ring-1 focus:ring-rose-900"
            />
          </div>
          <button
            type="submit"
            className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
          >
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
          >
            <option value="ALL">Channel: All</option>
            <option value="ONLINE">Online</option>
            <option value="MANUAL">Manual / Walk-in</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => { setPaymentFilter(e.target.value); setPage(1); }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
          >
            <option value="ALL">Payment: All</option>
            <option value="PAID">Paid</option>
            <option value="PENDING_VERIFICATION">Pending Bank Check</option>
            <option value="UNPAID">Unpaid</option>
            <option value="WAIVED">Waived</option>
          </select>

          <button
            onClick={() => fetchApplications()}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            title="Refresh queue"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Applications Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-slate-50/50 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Found {total} Applications
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">App # / Date</th>
                <th className="px-4 py-3">Applicant Name</th>
                <th className="px-4 py-3">Programme</th>
                <th className="px-4 py-3">Session</th>
                <th className="px-4 py-3">Fee Status</th>
                <th className="px-4 py-3">Application Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs font-bold text-slate-900">{app.applicationNumber}</span>
                    <span className="block text-[11px] text-slate-500">
                      {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : 'Draft'} ·{' '}
                      {app.applicationSource}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{getApplicantName(app)}</p>
                    <span className="block text-xs text-slate-500">{getApplicantEmail(app)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{getProgramName(app)}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{getSessionName(app)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        app.paymentStatus === 'PAID'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : app.paymentStatus === 'PENDING_VERIFICATION'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {app.paymentStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={app.applicationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/admin/admission/applications/${app.id}`}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-800"
                    >
                      <Eye className="size-3.5" />
                      Review & Decide
                    </Link>
                  </td>
                </tr>
              ))}
              {applications.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No applications matched the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <span>Page {page} of {Math.max(1, Math.ceil(total / pageSize))} · {total} applications</span>
          <div className="flex gap-2">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Previous</button>
            <button type="button" disabled={page >= Math.max(1, Math.ceil(total / pageSize)) || loading} onClick={() => setPage((value) => value + 1)} className="rounded border px-3 py-1.5 disabled:opacity-40">Next</button>
          </div>
        </footer>
      </div>
    </div>
  );
}

/* =========================================================================
   3. APPLICATION DETAIL & REVIEW VIEW
   ========================================================================= */
function ApplicationDetailView({
  id,
  onBack,
  notify,
}: {
  id: number;
  onBack: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [walkInPaymentFile, setWalkInPaymentFile] = useState<File>();
  const [walkInPaymentReference, setWalkInPaymentReference] = useState('');
  const [selectedStep, setSelectedStep] = useState<AdminAdmissionStepId | null>(null);

  // Decision inputs
  const [rejectionReason, setRejectionReason] = useState('');
  const [correctionRemarks, setCorrectionRemarks] = useState('');
  const [offerDays, setOfferDays] = useState('14');

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const detail = await getAdminApplication(id);
      setApp(detail);
    } catch (error: unknown) {
      notify('error', getApiErrorMessage(error, 'Unable to retrieve application details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  if (loading || !app) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw className="size-5 animate-spin text-rose-900" />
          <span className="text-sm font-medium">Loading applicant dossier #{id}...</span>
        </div>
      </div>
    );
  }

  // Administrative Review Handlers
  const handleAppAction = async (action: 'under_review' | 'needs_correction' | 'verified' | 'eligible' | 'ineligible') => {
    try {
      setActionLoading(true);
      const reason = action === 'needs_correction' ? correctionRemarks : action === 'ineligible' ? rejectionReason : undefined;
      if (action === 'ineligible' && !rejectionReason.trim()) {
        notify('error', 'A rejection reason is required.');
        return;
      }
      if (action === 'needs_correction' && !correctionRemarks.trim()) {
        notify('error', 'Please describe the required correction.');
        return;
      }
      await runReviewCommand({ kind: 'application', id, action, reason });
      notify('success', `Application status changed to ${action}.`);
      await fetchDetail();
    } catch (err: unknown) {
      notify('error', getApiErrorMessage(err, 'Application status could not be changed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocumentAction = async (docId: number, action: 'verify' | 'reject') => {
    try {
      setActionLoading(true);
      const reason = action === 'reject' ? 'Document does not meet standard.' : undefined;
      await runReviewCommand({ kind: 'document', id: docId, action, reason });
      notify('success', `Document ${action === 'verify' ? 'verified' : 'rejected'}.`);
      await fetchDetail();
    } catch (err: unknown) {
      notify('error', getApiErrorMessage(err, 'Document review action failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handlePaymentAction = async (paymentId: number, action: 'verify' | 'reject') => {
    try {
      setActionLoading(true);
      await runReviewCommand({ kind: 'payment', id: paymentId, action, reason: action === 'reject' ? 'Payment could not be verified.' : undefined });
      notify('success', `Payment ${action === 'verify' ? 'verified' : 'rejected'}.`);
      await fetchDetail();
    } catch (err: unknown) {
      notify('error', getApiErrorMessage(err, 'Payment review action failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleWalkInPaymentEvidence = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!walkInPaymentFile || walkInPaymentReference.trim().length < 4) {
      notify('error', 'Upload the bank receipt and enter a valid transaction reference.');
      return;
    }
    try {
      setActionLoading(true);
      await submitManualBankPaymentEvidence(id, walkInPaymentFile, walkInPaymentReference.trim());
      setWalkInPaymentFile(undefined);
      setWalkInPaymentReference('');
      notify('success', 'Walk-in payment evidence submitted for administrator verification.');
      await fetchDetail();
    } catch (error: unknown) {
      notify('error', getApiErrorMessage(error, 'Payment evidence could not be submitted.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleIssueOffer = async () => {
    try {
      setActionLoading(true);
      const days = Number.parseInt(offerDays, 10) || 14;
      const expiresAt = new Date(Date.now() + days * 86400000).toISOString();
      await issueDirectAdmissionOffer(id, expiresAt);
      notify('success', `Admission offer successfully issued (expires in ${days} days).`);
      await fetchDetail();
    } catch (err: unknown) {
      notify('error', getApiErrorMessage(err, 'Failed to issue offer.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveDirectAdmission = async () => {
    try {
      setActionLoading(true);
      await recordDirectAdmissionDecision(id, 'APPROVED', '');
      notify('success', 'Direct admission approved. You can now issue the admission offer.');
      await fetchDetail();
    } catch (err: unknown) {
      notify('error', getApiErrorMessage(err, 'Failed to approve direct admission.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateManualApplicantActivation = async () => {
    try {
      setActionLoading(true);
      const invitation = await createManualApplicantActivationInvitation(id);
      notify('success', `Applicant activation invitation queued for ${invitation.email}.`);
      await fetchDetail();
    } catch (error: unknown) {
      notify('error', getApiErrorMessage(error, 'Applicant activation invitation could not be created.'));
    } finally {
      setActionLoading(false);
    }
  };

  const steps = getAdminAdmissionSteps({
    applicationStatus: app.applicationStatus,
    paymentStatus: app.paymentStatus,
    documentStatuses: (app.documents ?? []).map((d) => d.verificationStatus),
    offerStatuses: [],
    enrollmentStatuses: [],
    submittedAt: app.submittedAt,
  });
  const activeStepId = selectedStep ?? steps.find((step) => step.state === 'current')?.id ?? steps[0].id;
  const applicationFeeAmount = Number(app.programAdmissionSession?.applicationFee ?? 0);
  const paymentBlocksAdmission = applicationFeeAmount > 0
    && !['PAID', 'WAIVED'].includes(app.paymentStatus);
  const documentRequirementsVerified = app.readiness?.checks?.requiredDocumentsVerified === true;
  const paymentProofs = app.documents?.filter((document) => document.documentType === 'BANK_PAYMENT_PROOF') ?? [];
  const canStartReview = ['SUBMITTED', 'NEEDS_CORRECTION'].includes(app.applicationStatus)
    && !paymentBlocksAdmission;
  const canMarkVerified = app.applicationStatus === 'UNDER_REVIEW'
    && documentRequirementsVerified
    && !paymentBlocksAdmission;
  const canMarkEligible = app.applicationStatus === 'VERIFIED'
    && app.readiness?.checks?.eligibility === true
    && documentRequirementsVerified
    && !paymentBlocksAdmission;
  const canApproveDirectAdmission = app.applicationStatus === 'ELIGIBLE'
    && app.readiness?.ready === true
    && app.directAdmissionDecision?.decision !== 'APPROVED';
  const canIssueOffer = app.applicationStatus === 'SELECTED'
    && app.directAdmissionDecision?.decision === 'APPROVED'
    && app.readiness?.ready === true;
  const needsManualApplicantActivation = app.applicationSource === 'MANUAL'
    && !app.admissionAccountId;
  const canSubmitWalkInPaymentEvidence = app.applicationSource === 'MANUAL'
    && app.paymentStatus === 'UNPAID'
    && applicationFeeAmount > 0
    && (app.programAdmissionSession?.paymentTiming === 'AFTER_SUBMISSION'
      ? ['SUBMITTED', 'UNDER_REVIEW'].includes(app.applicationStatus)
      : ['SUBMITTED', 'UNDER_REVIEW', 'NEEDS_CORRECTION'].includes(app.applicationStatus));

  return (
    <div className="space-y-6">
      {/* Top Bar Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" />
          Back to Applications Queue
        </button>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-500">App ID: #{app.id}</span>
          <StatusBadge status={app.applicationStatus} />
        </div>
      </div>

      {/* Applicant Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid size-14 place-items-center rounded-2xl bg-rose-900 text-xl font-bold text-white shadow-inner">
              {app.applicantProfile?.firstName?.[0] ?? app.student?.name?.[0] ?? 'A'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">
                  {app.applicantProfile?.firstName} {app.applicantProfile?.lastName}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {app.applicationNumber}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Applied for <span className="font-semibold text-rose-900">{app.programAdmissionSession?.program?.name}</span> ·{' '}
                {app.admissionSession?.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-center">
              <span className="block text-[10px] uppercase text-slate-400">Payment</span>
              <span className="font-bold text-slate-800">{app.paymentStatus}</span>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-center">
              <span className="block text-[10px] uppercase text-slate-400">Channel</span>
              <span className="font-bold text-slate-800">{app.applicationSource}</span>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-center">
              <span className="block text-[10px] uppercase text-slate-400">Voucher</span>
              <span className="font-bold text-slate-800">{app.voucher?.status ?? 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Workflow Stepper */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div role="tablist" aria-label="Admission review stages" className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {steps.map((st, i) => (
              <button
                type="button"
                key={st.id}
                id={`admission-stage-tab-${st.id}`}
                role="tab"
                aria-selected={activeStepId === st.id}
                aria-controls="admission-stage-panel"
                tabIndex={activeStepId === st.id ? 0 : -1}
                onClick={() => setSelectedStep(st.id)}
                onKeyDown={(event) => {
                  const currentIndex = steps.findIndex((step) => step.id === st.id);
                  const nextIndex = event.key === 'ArrowRight'
                    ? (currentIndex + 1) % steps.length
                    : event.key === 'ArrowLeft'
                      ? (currentIndex - 1 + steps.length) % steps.length
                      : event.key === 'Home'
                        ? 0
                        : event.key === 'End'
                          ? steps.length - 1
                          : -1;
                  if (nextIndex < 0) return;
                  event.preventDefault();
                  const nextStep = steps[nextIndex];
                  setSelectedStep(nextStep.id);
                  document.getElementById(`admission-stage-tab-${nextStep.id}`)?.focus();
                }}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition-colors ${
                  activeStepId === st.id
                    ? 'border-rose-400 bg-rose-50 text-rose-950 font-bold shadow-sm'
                    : st.state === 'done'
                    ? 'border border-emerald-200 bg-emerald-50/50 text-emerald-900 font-medium'
                    : st.state === 'current'
                    ? 'border-rose-300 bg-rose-50/50 text-rose-950 font-bold'
                    : st.state === 'blocked'
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-slate-100 bg-slate-50 text-slate-400'
                }`}
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white text-[11px] font-bold shadow-sm">
                  {i + 1}
                </span>
                <span className="truncate">{st.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Only the selected workflow stage is shown below. */}
      <div id="admission-stage-panel" role="tabpanel" aria-labelledby={`admission-stage-tab-${activeStepId}`} tabIndex={0}>
      <div className={activeStepId === 'eligibility' ? 'grid gap-6 lg:grid-cols-3' : 'space-y-6'}>
        <div className={`space-y-6 ${activeStepId === 'eligibility' ? 'lg:col-span-2' : ''}`}>
          {activeStepId === 'documents' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 font-semibold text-slate-900">Personal & Contact Information</h3>
            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <FieldItem label="Full Name" value={`${app.applicantProfile?.firstName ?? ''} ${app.applicantProfile?.lastName ?? ''}`} />
              <FieldItem label="Email Address" value={app.applicantProfile?.email ?? app.student?.email} />
              <FieldItem label="Phone Number" value={app.applicantProfile?.phone ?? app.student?.phone} />
              <FieldItem label="CNIC / B-Form" value={app.applicantProfile?.cnic} />
              <FieldItem label="Date of Birth" value={app.applicantProfile?.dateOfBirth} />
              <FieldItem label="City & Country" value={`${app.applicantProfile?.city ?? ''}, ${app.applicantProfile?.country ?? ''}`} />
              <div className="sm:col-span-2">
                <FieldItem label="Address" value={app.applicantProfile?.address} />
              </div>
            </div>

            {app.applicantGuardian && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <h4 className="mb-3 text-xs font-semibold text-slate-700 uppercase tracking-wider">Guardian Details</h4>
                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <FieldItem label="Guardian Name" value={app.applicantGuardian.guardianName} />
                  <FieldItem label="Relationship" value={app.applicantGuardian.relationship} />
                  <FieldItem label="Guardian Phone" value={app.applicantGuardian.phone} />
                  <FieldItem label="Guardian Address" value={app.applicantGuardian.address} />
                </div>
              </div>
            )}
            {app.applicantType === 'INTERNATIONAL' && <AdminInternationalDetailsPanel applicationId={id} />}
          </div>
          )}

          {activeStepId === 'eligibility' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 font-semibold text-slate-900">Academic Background</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Qualification</th>
                    <th className="px-3 py-2">Institution</th>
                    <th className="px-3 py-2">Board/Uni</th>
                    <th className="px-3 py-2">Year</th>
                    <th className="px-3 py-2">Marks</th>
                    <th className="px-3 py-2">Grade / %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {app.academicRecords?.map((rec, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-medium text-slate-900">{rec.qualificationLevel}</td>
                      <td className="px-3 py-2 text-slate-600">{rec.institutionName}</td>
                      <td className="px-3 py-2 text-slate-600">{rec.board}</td>
                      <td className="px-3 py-2 text-slate-600">{rec.passingYear}</td>
                      <td className="px-3 py-2 font-mono text-slate-900">
                        {rec.obtainedMarks} / {rec.totalMarks}
                      </td>
                      <td className="px-3 py-2 font-semibold text-rose-900">{rec.percentage}%</td>
                    </tr>
                  ))}
                  {(!app.academicRecords || app.academicRecords.length === 0) && (
                    <tr>
                      <td colSpan={6} className="px-3 py-4 text-center text-slate-400">
                        No academic records attached.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )}

          {activeStepId === 'documents' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 font-semibold text-slate-900">Uploaded Documents & Verification</h3>
            <div className="space-y-3">
              {app.documents?.filter((doc) => doc.documentType !== 'BANK_PAYMENT_PROOF').map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid size-9 place-items-center rounded-lg bg-white text-slate-700 shadow-sm border border-slate-200">
                      <FileText className="size-4 text-rose-900" />
                    </div>
                    <div>
                      <span className="font-semibold text-xs text-slate-900">{doc.documentType}</span>
                      <p className="text-[11px] text-slate-500">{doc.originalFilename ?? 'Uploaded document'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={getAdminDocumentUrl(doc.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {doc.documentType === 'BANK_PAYMENT_PROOF' ? 'View receipt' : 'View file'}
                    </a>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        doc.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.verificationStatus === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {doc.verificationStatus}
                    </span>

                    {doc.documentType !== 'BANK_PAYMENT_PROOF' && (
                      <>
                        <button
                          onClick={() => handleDocumentAction(doc.id, 'verify')}
                          disabled={actionLoading || doc.verificationStatus === 'VERIFIED'}
                          className="rounded-lg bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-40"
                        >
                          Verify
                        </button>
                        <button
                          onClick={() => handleDocumentAction(doc.id, 'reject')}
                          disabled={actionLoading || doc.verificationStatus === 'REJECTED'}
                          className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-800 disabled:opacity-40"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {(!app.documents || app.documents.every((doc) => doc.documentType === 'BANK_PAYMENT_PROOF')) && (
                <p className="text-xs text-slate-500">No admission documents have been uploaded.</p>
              )}
            </div>
          </div>
          )}

          {/* Payment & Voucher Information */}
          {activeStepId === 'payment' && (
          <div id="application-payment-review" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-4 font-semibold text-slate-900">Application Fee & Payments</h3>
            <div className="grid gap-4 sm:grid-cols-2 text-xs">
              <FieldItem label="Payment Timing" value={app.programAdmissionSession?.paymentTiming ?? 'AFTER_SUBMISSION'} />
              <FieldItem label="Application Fee" value={`PKR ${app.programAdmissionSession?.applicationFee ?? 5000}`} />
              <FieldItem label="Voucher Number" value={app.voucher?.voucherNumber ?? 'None generated'} />
              <FieldItem label="Voucher Status" value={app.voucher?.status ?? 'N/A'} />
            </div>

            {app.applicationSource === 'MANUAL' && documentRequirementsVerified && paymentBlocksAdmission && (
              <p role="status" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                Required walk-in documents are verified. Next: submit the applicant’s bank receipt below, then verify the payment in the transaction history to continue admission review.
              </p>
            )}

            {canSubmitWalkInPaymentEvidence && (
              <form onSubmit={handleWalkInPaymentEvidence} className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <div>
                  <h4 className="text-sm font-semibold text-amber-950">Submit walk-in bank payment for verification</h4>
                  <p className="mt-1 text-xs text-amber-900">Upload the applicant’s receipt. The payment stays pending until an administrator verifies it.</p>
                </div>
                <label className="block text-xs font-medium text-slate-700">
                  Bank transaction reference *
                  <input
                    required
                    minLength={4}
                    maxLength={120}
                    value={walkInPaymentReference}
                    onChange={(event) => setWalkInPaymentReference(event.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2"
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Payment receipt (PDF, JPEG, or PNG) *
                  <input
                    required
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(event) => setWalkInPaymentFile(event.target.files?.[0])}
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white p-2"
                  />
                </label>
                <button
                  type="submit"
                  disabled={actionLoading || !walkInPaymentFile || walkInPaymentReference.trim().length < 4}
                  className="rounded-lg bg-amber-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {actionLoading ? 'Submitting…' : 'Submit receipt for verification'}
                </button>
              </form>
            )}

            {app.payments && app.payments.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <h4 className="mb-2 text-xs font-semibold uppercase text-slate-500">Transaction History</h4>
                {app.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="font-mono font-bold text-slate-900">Ref: {p.transactionReference}</span>
                      <p className="text-[11px] text-slate-500">
                        {p.paymentMethod} · PKR {p.amount} · Status: {p.paymentStatus}
                      </p>
                    </div>
                    {p.paymentStatus === 'PENDING_VERIFICATION' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handlePaymentAction(p.id, 'verify')}
                          disabled={actionLoading}
                          className="rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white hover:bg-emerald-800"
                        >
                          Verify Payment
                        </button>
                        <button
                          onClick={() => handlePaymentAction(p.id, 'reject')}
                          disabled={actionLoading}
                          className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white hover:bg-rose-800"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {paymentProofs.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <h4 className="mb-3 text-xs font-semibold uppercase text-slate-500">Payment receipt</h4>
                <div className="space-y-4">
                  {paymentProofs.map((proof) => {
                    const proofUrl = getAdminDocumentUrl(proof.id);
                    const isImage = proof.mimeType?.startsWith('image/')
                      || /\.(png|jpe?g|gif|webp)$/i.test(proof.originalFilename ?? '');
                    const isPdf = proof.mimeType === 'application/pdf'
                      || /\.pdf$/i.test(proof.originalFilename ?? '');

                    return (
                      <div key={proof.id} className="space-y-2">
                        <p className="text-xs text-slate-500">{proof.originalFilename ?? 'Uploaded payment receipt'}</p>
                        {isImage ? (
                          <img
                            src={proofUrl}
                            alt={`Payment receipt ${proof.originalFilename ?? ''}`}
                            crossOrigin="use-credentials"
                            className="max-h-[560px] w-full border border-slate-200 object-contain object-left"
                          />
                        ) : isPdf ? (
                          <iframe
                            src={proofUrl}
                            title={`Payment receipt ${proof.originalFilename ?? ''}`}
                            className="h-[560px] w-full border border-slate-200"
                          />
                        ) : null}
                        <a href={proofUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-rose-900 underline">
                          Open receipt in a new tab
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          )}

          {activeStepId === 'offer' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-semibold text-slate-900">Offer status</h3>
              <div className="grid gap-4 text-xs sm:grid-cols-2">
                <FieldItem label="Application status" value={app.applicationStatus} />
                <FieldItem label="Decision" value={app.directAdmissionDecision?.decision ?? 'Not recorded'} />
              </div>
            </div>
          )}

          {activeStepId === 'enrollment' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-semibold text-slate-900">Enrollment status</h3>
              <FieldItem label="Application status" value={app.applicationStatus} />
              <p className="mt-3 text-xs text-slate-500">
                Enrollment is available after the applicant accepts the admission offer and submits an enrollment request.
              </p>
            </div>
          )}
        </div>

        {activeStepId !== 'documents' && activeStepId !== 'payment' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-rose-900/20 bg-white p-5 shadow-sm">
            <h3 className="mb-2 font-bold text-slate-900">
              {activeStepId === 'eligibility' ? 'Eligibility & Decision' : activeStepId === 'offer' ? 'Admission Offer' : 'Enrollment'}
            </h3>
            <p className="mb-4 text-xs text-slate-500">
              {activeStepId === 'eligibility'
                ? 'Review academic qualifications and record the eligibility decision.'
                : activeStepId === 'offer'
                  ? 'Approve the admission decision and issue the applicant offer.'
                  : 'Complete the applicant account and enrollment handoff.'}
            </p>

            {activeStepId === 'eligibility' && paymentBlocksAdmission && (
              <div role="status" className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <p className="font-semibold">Verify the application fee before progressing admission review.</p>
                <p className="mt-1">Current payment status: {app.paymentStatus}.</p>
                <button type="button" onClick={() => setSelectedStep('payment')} className="mt-2 font-semibold underline">
                  {app.paymentStatus === 'PENDING_VERIFICATION'
                    ? 'Review submitted payment'
                    : app.applicationSource === 'MANUAL'
                      ? 'Add walk-in payment receipt'
                      : 'View applicant payment details'}
                </button>
              </div>
            )}

            {activeStepId === 'enrollment' && needsManualApplicantActivation && (
              <div className="mb-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-950">
                <p className="font-semibold">Walk-in applicant account setup</p>
                <p className="mt-1">The applicant must activate an account before accepting an offer and requesting enrollment.</p>
                <button
                  type="button"
                  onClick={() => void handleCreateManualApplicantActivation()}
                  disabled={actionLoading}
                  className="mt-2 rounded-lg border border-blue-300 bg-white px-3 py-1.5 font-semibold text-blue-800 disabled:opacity-50"
                >
                  Send activation invitation
                </button>
              </div>
            )}

            <div className="space-y-3">
              {activeStepId === 'eligibility' && (
              <>
              {/* Screening Stage */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <span className="text-[11px] font-bold uppercase text-slate-500">Stage 1: Eligibility Screening</span>
                <p className="text-[11px] leading-5 text-slate-600">
                  {paymentBlocksAdmission
                    ? documentRequirementsVerified
                      ? 'Required documents are verified. Submit and verify the application fee to continue.'
                      : 'Verify the application fee before continuing.'
                    : !documentRequirementsVerified
                      ? 'Verify all required documents before completing screening.'
                      : app.applicationStatus === 'SUBMITTED'
                        ? 'Payment and documents are verified. Move the application to Under Review to continue.'
                        : app.applicationStatus === 'UNDER_REVIEW'
                          ? 'Required documents are verified. Mark the application verified to continue.'
                          : app.applicationStatus === 'VERIFIED'
                            ? 'Screening is complete. Confirm eligibility to continue.'
                            : 'Complete each available screening action in order.'}
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => handleAppAction('under_review')}
                    disabled={actionLoading || !canStartReview}
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                  >
                    Move to Under Review
                  </button>
                  <button
                    onClick={() => handleAppAction('verified')}
                    disabled={actionLoading || !canMarkVerified}
                    className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    Mark Documents & Details Verified
                  </button>
                  <button
                    onClick={() => handleAppAction('eligible')}
                    disabled={actionLoading || !canMarkEligible}
                    className="w-full rounded-lg bg-emerald-700 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
                  >
                    Mark Candidate Eligible
                  </button>
                </div>
              </div>

              {/* Correction Request */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                <span className="text-[11px] font-bold uppercase text-amber-900">Request Applicant Correction</span>
                <textarea
                  value={correctionRemarks}
                  onChange={(e) => setCorrectionRemarks(e.target.value)}
                  placeholder="Explain required correction (e.g. Upload clear CNIC copy)..."
                  className="w-full rounded-lg border border-amber-300 p-2 text-xs outline-none focus:ring-1 focus:ring-amber-500"
                  rows={2}
                />
                <button
                  onClick={() => handleAppAction('needs_correction')}
                  disabled={actionLoading || !correctionRemarks.trim() || !['SUBMITTED', 'UNDER_REVIEW'].includes(app.applicationStatus)}
                  className="w-full rounded-lg bg-amber-600 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
                >
                  Request Correction
                </button>
              </div>
              </>
              )}

              {/* Offer Issuance */}
              {activeStepId === 'offer' && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 space-y-2">
                <span className="text-[11px] font-bold uppercase text-rose-950">Stage 2: Admission Decision & Offer</span>
                <p className="text-[11px] text-slate-600">
                  {app.directAdmissionDecision?.decision === 'APPROVED'
                    ? 'Admission is approved. Issue the offer for the applicant to accept.'
                    : 'Complete screening and confirm the direct admission decision before issuing an offer.'}
                </p>
                <button
                  type="button"
                  onClick={() => void handleApproveDirectAdmission()}
                  disabled={actionLoading || !canApproveDirectAdmission}
                  className="w-full rounded-lg border border-rose-300 bg-white py-2 text-xs font-semibold text-rose-900 hover:bg-rose-50 disabled:opacity-40"
                >
                  Approve Direct Admission
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">Valid days:</span>
                  <input
                    type="number"
                    value={offerDays}
                    onChange={(e) => setOfferDays(e.target.value)}
                    className="h-8 w-16 rounded border border-rose-200 px-2 text-xs font-semibold text-slate-900"
                  />
                </div>
                <button
                  onClick={handleIssueOffer}
                  disabled={actionLoading || !canIssueOffer}
                  className="w-full rounded-lg bg-rose-900 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-800 disabled:opacity-40"
                >
                  Issue Admission Offer
                </button>
              </div>
              )}

              {/* Enrollment */}
              {activeStepId === 'enrollment' && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
                <span className="text-[11px] font-bold uppercase text-blue-900">Stage 3: Enrollment</span>
                <p className="text-[11px] leading-5 text-slate-600">
                  Enrollment becomes available after the applicant accepts the offer and submits an enrollment request.
                </p>
                <Link
                  to={paths.admin.admissionEnrollments}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 underline"
                >
                  Open Student Enrollments <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
              )}

              {/* Rejection */}
              {activeStepId === 'eligibility' && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <span className="text-[11px] font-bold uppercase text-rose-700">Reject Application</span>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Official reason for rejection..."
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs outline-none"
                />
                <button
                  onClick={() => handleAppAction('ineligible')}
                  disabled={actionLoading || !rejectionReason.trim() || app.applicationStatus !== 'VERIFIED'}
                  className="w-full rounded-lg border border-rose-300 bg-rose-50 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-40"
                >
                  Reject Application
                </button>
              </div>
              )}
            </div>
          </div>
        </div>
        )}
      </div>
      </div>
    </div>
  );
}

/* =========================================================================
   4. MANUAL APPLICATION VIEW (Staff Assisted / Walk-in)
   ========================================================================= */
const WALK_IN_DOCUMENT_MAX_FILE_BYTES = 5 * 1024 * 1024;
const WALK_IN_DOCUMENT_ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const walkInDocumentLabels: Record<string, string> = {
  PHOTOGRAPH: 'Photograph',
  SIGNATURE: 'Signature',
  CNIC: 'CNIC / B-Form',
  GUARDIAN_CNIC: "Father's / Guardian CNIC",
  MATRIC_CERTIFICATE: 'Matric Certificate',
  MATRIC_TRANSCRIPT: 'Matric Transcript',
  INTERMEDIATE_CERTIFICATE: 'Intermediate Certificate',
  INTERMEDIATE_TRANSCRIPT: 'Intermediate Transcript',
  PREVIOUS_DEGREE: 'Previous Degree Documents',
  ADDITIONAL: 'Additional document',
};

const walkInQualificationLabels: Record<string, string> = {
  MATRIC: 'Matriculation / O-Level',
  INTERMEDIATE: 'Higher Secondary / Intermediate / A-Level',
};

interface WalkInAcademicRecordForm {
  institutionName: string;
  board: string;
  passingYear: string;
  rollNumber: string;
  obtainedMarks: string;
  totalMarks: string;
}

const emptyWalkInAcademicRecord = (): WalkInAcademicRecordForm => ({
  institutionName: '',
  board: '',
  passingYear: '',
  rollNumber: '',
  obtainedMarks: '',
  totalMarks: '',
});

interface WalkInDocumentPreview {
  documentType: string;
  file: File;
  url: string;
}

function ManualApplicationView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<AdminAdmissionSession[]>([]);
  const [bankSettings, setBankSettings] = useState<AdmissionBankSettings | null>(null);
  const [bankSettingsError, setBankSettingsError] = useState('');
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [draftId, setDraftId] = useState<number>();
  const [documentFiles, setDocumentFiles] = useState<Record<string, File>>({});
  const [documentPreviewUrls, setDocumentPreviewUrls] = useState<Record<string, string>>({});
  const [documentErrors, setDocumentErrors] = useState<Record<string, string>>({});
  const [previewDocument, setPreviewDocument] = useState<WalkInDocumentPreview | null>(null);
  const [bankEvidenceFile, setBankEvidenceFile] = useState<File>();
  const [bankEvidencePreviewUrl, setBankEvidencePreviewUrl] = useState<string>();
  const [bankReference, setBankReference] = useState('');
  const [academicRecords, setAcademicRecords] = useState<Record<string, WalkInAcademicRecordForm>>({
    MATRIC: emptyWalkInAcademicRecord(),
    INTERMEDIATE: emptyWalkInAcademicRecord(),
  });
  const documentObjectUrls = useRef<Record<string, string>>({});

  useEffect(() => () => {
    Object.values(documentObjectUrls.current).forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!bankEvidenceFile || !bankEvidenceFile.type.startsWith('image/')) {
      setBankEvidencePreviewUrl(undefined);
      return;
    }
    const url = URL.createObjectURL(bankEvidenceFile);
    setBankEvidencePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [bankEvidenceFile]);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    cnic: '',
    dateOfBirth: '',
    address: '',
    city: '',
    guardianName: '',
    relationship: '',
    guardianPhone: '',
    sessionId: 0,
    programOfferingId: 0,
  });

  useEffect(() => {
    let active = true;
    getAdminAdmissionConfiguration()
      .then((res) => {
        if (!active) return;
        const today = new Date().toISOString().slice(0, 10);
        const available = res.filter((session) =>
          session.isActive &&
          session.status === 'OPEN' &&
          session.applicationStartDate <= today &&
          session.applicationEndDate >= today &&
          session.programs.some((program) => program.isAvailable),
        );
        setSessions(available);
        const firstSession = available[0];
        setForm((prev) => ({
          ...prev,
          sessionId: firstSession?.id ?? 0,
          programOfferingId: firstSession?.programs?.[0]?.id ?? 0,
        }));
        if (!firstSession) {
          setOptionsError('There are no admission sessions currently accepting applications with available programmes.');
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setOptionsError(error instanceof Error ? error.message : 'Admission options could not be loaded.');
        }
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getAdmissionBankSettings()
      .then((settings) => {
        if (active) setBankSettings(settings);
      })
      .catch((error: unknown) => {
        if (active) setBankSettingsError(getApiErrorMessage(error, 'Bank payment instructions are unavailable.'));
      });
    return () => { active = false; };
  }, []);

  const activePrograms = useMemo(() => {
    const sess = sessions.find((s) => s.id === form.sessionId);
    return sess?.programs.filter((program) => program.isAvailable) ?? [];
  }, [sessions, form.sessionId]);
  const selectedProgram = activePrograms.find((program) => program.id === form.programOfferingId);
  const requiredDocumentTypes = useMemo(
    () => [...new Set([
      'PHOTOGRAPH',
      'SIGNATURE',
      ...(selectedProgram?.requiredDocuments ?? [])
        .filter((document) => document.required)
        .map((document) => document.documentType),
    ])],
    [selectedProgram],
  );
  const documentTypes = useMemo(
    () => [...new Set([
      'PHOTOGRAPH',
      'SIGNATURE',
      ...(selectedProgram?.requiredDocuments ?? []).map((document) => document.documentType),
    ])],
    [selectedProgram],
  );
  const qualificationLevels = useMemo(
    () => [...new Set(['MATRIC', 'INTERMEDIATE', ...(selectedProgram?.requiredQualifications ?? [])])],
    [selectedProgram],
  );
  const requiresPrepayment = selectedProgram?.paymentTiming === 'BEFORE_SUBMISSION'
    && Number(selectedProgram.applicationFee) > 0;
  const hasApplicationFee = Number(selectedProgram?.applicationFee ?? 0) > 0;

  function handleDocumentSelect(documentType: string, event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    let validationError = '';
    if (!WALK_IN_DOCUMENT_ACCEPTED_TYPES.includes(file.type)) {
      validationError = 'Only PDF, JPG or PNG files are accepted.';
    } else if (file.size > WALK_IN_DOCUMENT_MAX_FILE_BYTES) {
      validationError = 'File is too large. Maximum size is 5 MB.';
    }
    if (validationError) {
      setDocumentErrors((current) => ({ ...current, [documentType]: validationError }));
      return;
    }

    const previousUrl = documentObjectUrls.current[documentType];
    if (previousUrl) URL.revokeObjectURL(previousUrl);
    const previewUrl = URL.createObjectURL(file);
    documentObjectUrls.current[documentType] = previewUrl;
    setDocumentFiles((current) => ({ ...current, [documentType]: file }));
    setDocumentPreviewUrls((current) => ({ ...current, [documentType]: previewUrl }));
    setDocumentErrors((current) => ({ ...current, [documentType]: '' }));
  }

  function removeDocument(documentType: string) {
    const previewUrl = documentObjectUrls.current[documentType];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    delete documentObjectUrls.current[documentType];
    setDocumentFiles((current) => {
      const next = { ...current };
      delete next[documentType];
      return next;
    });
    setDocumentPreviewUrls((current) => {
      const next = { ...current };
      delete next[documentType];
      return next;
    });
    setDocumentErrors((current) => ({ ...current, [documentType]: '' }));
  }

  function handleBankEvidenceSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!WALK_IN_DOCUMENT_ACCEPTED_TYPES.includes(file.type)) {
      setBankEvidenceFile(undefined);
      notify('error', 'Payment receipt must be a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > WALK_IN_DOCUMENT_MAX_FILE_BYTES) {
      setBankEvidenceFile(undefined);
      notify('error', 'Payment receipt is too large. Maximum size is 5 MB.');
      return;
    }
    setBankEvidenceFile(file);
  }

  function updateAcademicRecord(level: string, field: keyof WalkInAcademicRecordForm, value: string) {
    setAcademicRecords((current) => ({
      ...current,
      [level]: { ...(current[level] ?? emptyWalkInAcademicRecord()), [field]: value },
    }));
  }

  function validateApplicantDetails(): boolean {
    const complete = Boolean(
      selectedProgram &&
      form.sessionId &&
      form.firstName.trim() &&
      form.lastName.trim() &&
      form.email.trim() &&
      form.phone.trim() &&
      form.cnic.trim() &&
      form.dateOfBirth &&
      form.address.trim() &&
      form.guardianName.trim() &&
      form.relationship.trim() &&
      form.guardianPhone.trim(),
    );
    if (!complete) notify('error', 'Complete the required applicant, guardian, session, and programme fields before continuing.');
    if (!complete) return false;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      notify('error', 'Enter a valid applicant email address before continuing.');
      return false;
    }
    return true;
  }

  function buildAcademicPayload(): Array<Record<string, string | number>> | null {
    if (!selectedProgram) return null;
    const requiredQualifications = selectedProgram.requiredQualifications ?? [];
    const academicPayload: Array<Record<string, string | number>> = [];
    for (const qualificationLevel of qualificationLevels) {
      const record = academicRecords[qualificationLevel] ?? emptyWalkInAcademicRecord();
      const isRequired = qualificationLevel === 'INTERMEDIATE'
        || requiredQualifications.includes(qualificationLevel);
      const hasAnyValue = Object.values(record).some((value) => value.trim());
      if (!isRequired && !hasAnyValue) continue;

      const label = walkInQualificationLabels[qualificationLevel] ?? qualificationLevel.replace(/_/g, ' ');
      if (
        !record.institutionName.trim() ||
        !record.board.trim() ||
        !record.passingYear.trim() ||
        !record.obtainedMarks.trim() ||
        !record.totalMarks.trim()
      ) {
        notify('error', `Complete all required academic fields for ${label}.`);
        return null;
      }

      const passingYear = Number(record.passingYear);
      const obtainedMarks = Number(record.obtainedMarks);
      const totalMarks = Number(record.totalMarks);
      if (
        !Number.isInteger(passingYear) ||
        passingYear < 1900 ||
        passingYear > 2100 ||
        !Number.isFinite(obtainedMarks) ||
        !Number.isFinite(totalMarks) ||
        totalMarks <= 0 ||
        obtainedMarks < 0 ||
        obtainedMarks > totalMarks
      ) {
        notify('error', `Enter a valid passing year and marks for ${label}; obtained marks cannot exceed total marks.`);
        return null;
      }

      academicPayload.push({
        qualificationLevel,
        institutionName: record.institutionName.trim(),
        board: record.board.trim(),
        passingYear,
        rollNumber: record.rollNumber.trim(),
        obtainedMarks,
        totalMarks,
      });
    }
    return academicPayload;
  }

  function validateCurrentStep(): boolean {
    if (currentStep === 1) return validateApplicantDetails();
    if (currentStep === 2) {
      const missing = ['PHOTOGRAPH', 'SIGNATURE'].filter((type) => !documentFiles[type]);
      if (missing.length) {
        notify('error', `Upload the required files: ${missing.join(', ')}.`);
        return false;
      }
    }
    if (currentStep === 3 && buildAcademicPayload() === null) return false;
    if (currentStep === 4 && requiresPrepayment && (!bankEvidenceFile || bankReference.trim().length < 4)) {
      notify('error', 'This programme requires the bank payment receipt and transaction reference before submission.');
      return false;
    }
    if (currentStep === 5) {
      const missing = requiredDocumentTypes.filter(
        (type) => !['PHOTOGRAPH', 'SIGNATURE'].includes(type) && !documentFiles[type],
      );
      if (missing.length) {
        notify('error', `Upload the required files: ${missing.join(', ')}.`);
        return false;
      }
    }
    if (currentStep === 7 && hasApplicationFee && !requiresPrepayment && (!bankEvidenceFile || bankReference.trim().length < 4)) {
      notify('error', 'Upload the payment receipt and enter its transaction reference before submitting.');
      return false;
    }
    return true;
  }

  function handleNextStep() {
    if (validateCurrentStep()) setCurrentStep((step) => Math.min(step + 1, 7));
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingOptions || !selectedProgram || !form.sessionId) {
      notify('error', optionsError || 'Select an available admission session and programme.');
      return;
    }
    if (!validateApplicantDetails()) return;
    const academicPayload = buildAcademicPayload();
    if (!academicPayload) return;
    const missingFiles = requiredDocumentTypes.filter((type) => !documentFiles[type]);
    if (missingFiles.length) {
      notify('error', `Upload the required files: ${missingFiles.join(', ')}.`);
      return;
    }
    if (hasApplicationFee && (!bankEvidenceFile || bankReference.trim().length < 4)) {
      notify('error', 'Submit the application fee receipt and transaction reference in the payment step.');
      return;
    }
    let submittedApplicationId: number | undefined;
    let applicationSubmitted = false;
    try {
      setSaving(true);
      const payload = {
        ...(draftId ? { id: draftId } : {}),
        admissionSessionId: form.sessionId,
        programAdmissionSessionId: form.programOfferingId,
        profile: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          cnic: form.cnic,
          dateOfBirth: form.dateOfBirth,
          address: form.address,
          city: form.city,
          country: 'Pakistan',
        },
        guardian: {
          guardianName: form.guardianName,
          relationship: form.relationship,
          phone: form.guardianPhone,
          address: form.address,
        },
        academics: academicPayload,
      };

      const saved = await saveManualApplication(payload);
      setDraftId(saved.id);
      submittedApplicationId = saved.id;
      const savedDocuments = new Set(
        (saved.documents ?? [])
          .filter((document) => document.verificationStatus !== 'REJECTED')
          .map((document) => document.documentType),
      );
      for (const documentType of documentTypes) {
        if (documentFiles[documentType] && !savedDocuments.has(documentType)) {
          await uploadManualDocument(saved.id, documentType, documentFiles[documentType]);
        }
      }
      if (requiresPrepayment && bankEvidenceFile && saved.paymentStatus !== 'PENDING_VERIFICATION') {
        await submitManualBankPaymentEvidence(saved.id, bankEvidenceFile, bankReference.trim());
      }
      await submitManualApplication(saved.id);
      applicationSubmitted = true;
      if (hasApplicationFee && !requiresPrepayment && bankEvidenceFile) {
        await submitManualBankPaymentEvidence(saved.id, bankEvidenceFile, bankReference.trim());
      }
      notify('success', `Manual application #${saved.applicationNumber} registered successfully!`);
      navigate(`/admin/admission/applications/${saved.id}`);
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Failed to save manual application.');
      if (applicationSubmitted && submittedApplicationId) {
        navigate(`/admin/admission/applications/${submittedApplicationId}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const renderDocumentFields = (types: string[]) => (
    <div className="space-y-3">
      {types.map((documentType) => {
        const label = walkInDocumentLabels[documentType] ?? documentType.replace(/_/g, ' ');
        const file = documentFiles[documentType];
        const previewUrl = documentPreviewUrls[documentType];
        const inputId = `walk-in-document-${documentType}`;
        const isRequired = requiredDocumentTypes.includes(documentType);
        return (
          <div key={documentType} className="flex flex-col gap-3 border border-slate-200 p-3 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-slate-200 bg-slate-50">
              {previewUrl && file?.type !== 'application/pdf'
                ? <img src={previewUrl} alt={`${label} preview`} className="h-full w-full object-cover" />
                : <FileText className="size-6 text-rose-900" aria-hidden="true" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-slate-800">{label}</p>
                <span className={`px-2 py-0.5 text-[10px] font-semibold ${isRequired ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-500'}`}>
                  {isRequired ? 'Required' : 'Optional'}
                </span>
              </div>
              {file ? (
                <>
                  <p className="mt-1 truncate text-xs text-slate-600">{file.name}</p>
                  <p className="text-[11px] text-slate-400">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                </>
              ) : <p className="mt-1 text-xs text-slate-400">No file selected</p>}
              {documentErrors[documentType] && (
                <p role="alert" className="mt-1 text-xs text-red-600">{documentErrors[documentType]}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {file && previewUrl && (
                <button
                  type="button"
                  onClick={() => setPreviewDocument({ documentType, file, url: previewUrl })}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-900 hover:underline"
                >
                  <Eye className="size-4" /> Preview
                </button>
              )}
              <label
                htmlFor={inputId}
                className="cursor-pointer border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {file ? 'Replace' : 'Choose file'}
              </label>
              {file && (
                <button type="button" onClick={() => removeDocument(documentType)} className="text-xs font-medium text-slate-500 hover:text-slate-800">
                  Remove
                </button>
              )}
              <input
                id={inputId}
                type="file"
                accept={WALK_IN_DOCUMENT_ACCEPTED_TYPES.join(',')}
                onChange={(event) => handleDocumentSelect(documentType, event)}
                className="sr-only"
              />
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderPaymentEvidenceFields = () => (
    <div className="grid gap-4 sm:grid-cols-2">
      <InputField label="Bank transaction reference *" value={bankReference} onChange={setBankReference} required />
      <label className="block text-xs">
        <span className="mb-1 block font-medium text-slate-700">Payment receipt (PDF, JPG, PNG) *</span>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          required
          onChange={handleBankEvidenceSelect}
          className="block w-full border border-slate-200 p-2 text-xs"
        />
        {bankEvidenceFile && (
          <span className="mt-1 block text-slate-500">{bankEvidenceFile.name}</span>
        )}
        {bankEvidencePreviewUrl && (
          <img
            src={bankEvidencePreviewUrl}
            alt="Payment receipt preview"
            className="mt-3 max-h-48 border border-slate-200 object-contain"
          />
        )}
      </label>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Walk-in & Staff-Assisted Application</h2>
        <p className="mt-1 text-sm text-slate-500">Complete the applicant record one step at a time, following the online admission flow.</p>
      </div>

      {optionsError && (
        <div role="alert" className="border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {optionsError}
        </div>
      )}

      <div className="overflow-x-auto border border-slate-200 bg-white px-4 py-2">
        <AdmissionStepper currentStep={currentStep} />
      </div>

      <form
        onSubmit={currentStep === 7 ? handleSubmit : (event) => {
          event.preventDefault();
          handleNextStep();
        }}
        className="space-y-6"
      >
        {currentStep === 1 && (
        <AdmissionStepCard icon={<Users className="size-5" />} title="Applicant Profile" description="Enter the applicant, guardian, and admission programme details.">
        <div className="space-y-6">
        <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-900">Applicant identity</h3>
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <InputField label="First Name *" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} required />
            <InputField label="Last Name *" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} required />
            <InputField label="Email Address *" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
            <InputField label="Contact Number *" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} required />
            <InputField label="CNIC / B-Form *" value={form.cnic} onChange={(v) => setForm({ ...form, cnic: v })} placeholder="35202-XXXXXXX-X" required />
            <InputField label="Date of Birth *" type="date" value={form.dateOfBirth} onChange={(v) => setForm({ ...form, dateOfBirth: v })} required />
            <div className="sm:col-span-2">
              <InputField label="Residential Address *" value={form.address} onChange={(v) => setForm({ ...form, address: v })} required />
            </div>
          </div>
        </div>

        {/* Academic Program Choice */}
        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-900">Target programme & intake session</h3>
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <label className="block">
              <span className="mb-1 block font-medium text-slate-700">Admission Session *</span>
              <select
                value={form.sessionId}
                required
                disabled={loadingOptions || sessions.length === 0}
                onChange={(e) => {
                  const sessionId = Number(e.target.value);
                  const session = sessions.find((item) => item.id === sessionId);
                  const programs = session?.programs.filter((program) => program.isAvailable) ?? [];
                  setForm({ ...form, sessionId, programOfferingId: programs[0]?.id ?? 0 });
                }}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none"
              >
                {loadingOptions && <option value={0}>Loading admission sessions…</option>}
                {!loadingOptions && sessions.length === 0 && <option value={0}>No active sessions</option>}
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.status})</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block font-medium text-slate-700">Degree Programme *</span>
              <select
                value={form.programOfferingId}
                required
                disabled={loadingOptions || activePrograms.length === 0}
                onChange={(e) => setForm({ ...form, programOfferingId: Number(e.target.value) })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none"
              >
                {activePrograms.length === 0 && <option value={0}>No available programmes</option>}
                {activePrograms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.program?.name} (Fee: PKR {p.applicationFee})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-rose-900">Guardian / emergency contact</h3>
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <InputField label="Guardian Name *" value={form.guardianName} onChange={(v) => setForm({ ...form, guardianName: v })} required />
            <InputField label="Relationship *" value={form.relationship} onChange={(v) => setForm({ ...form, relationship: v })} required />
            <InputField label="Guardian Phone *" value={form.guardianPhone} onChange={(v) => setForm({ ...form, guardianPhone: v })} required />
          </div>
        </div>
        </div>
        </AdmissionStepCard>
        )}

        {currentStep === 3 && (
        <AdmissionStepCard icon={<GraduationCap className="size-5" />} title="Academic History" description="Enter education records; programme requirements determine which credentials are mandatory.">
        {/* Academic History */}
        <div className="border-t border-slate-100 pt-5">
          <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-rose-900">Education records</h3>
          <p className="mb-4 text-xs text-slate-500">Enter Matriculation and Higher Secondary details. Mark requirements follow the selected programme.</p>
          <div className="space-y-4">
            {qualificationLevels.map((level) => {
              const record = academicRecords[level] ?? emptyWalkInAcademicRecord();
              const required = level === 'INTERMEDIATE' || (selectedProgram?.requiredQualifications ?? []).includes(level);
              const obtainedMarks = Number(record.obtainedMarks);
              const totalMarks = Number(record.totalMarks);
              const percentage = Number.isFinite(obtainedMarks) && Number.isFinite(totalMarks)
                && totalMarks > 0 && obtainedMarks >= 0 && obtainedMarks <= totalMarks
                ? `${((obtainedMarks / totalMarks) * 100).toFixed(2)}%`
                : 'Enter marks to calculate';
              const label = walkInQualificationLabels[level] ?? level.replace(/_/g, ' ');
              return (
                <section key={level} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{label}</h4>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {level === 'MATRIC' ? 'Secondary School Certificate or equivalent' : 'Higher Secondary School Certificate or equivalent'}
                      </p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${required ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-500'}`}>
                      {required ? 'Required' : 'Optional'}
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <InputField label="School / College / Institution" value={record.institutionName} onChange={(value) => updateAcademicRecord(level, 'institutionName', value)} required={required} />
                    <InputField label="Education Board / University" value={record.board} onChange={(value) => updateAcademicRecord(level, 'board', value)} required={required} />
                    <InputField label="Passing Year" type="number" value={record.passingYear} onChange={(value) => updateAcademicRecord(level, 'passingYear', value)} required={required} />
                    <InputField label="Roll Number (optional)" value={record.rollNumber} onChange={(value) => updateAcademicRecord(level, 'rollNumber', value)} />
                    <InputField label="Obtained Marks" type="number" value={record.obtainedMarks} onChange={(value) => updateAcademicRecord(level, 'obtainedMarks', value)} required={required} />
                    <InputField label="Total Marks" type="number" value={record.totalMarks} onChange={(value) => updateAcademicRecord(level, 'totalMarks', value)} required={required} />
                  </div>
                  <p className="mt-3 text-xs text-slate-600">Calculated percentage: <span className="font-semibold text-slate-900">{percentage}</span></p>
                </section>
              );
            })}
          </div>
        </div>
        </AdmissionStepCard>
        )}

        {currentStep === 2 && (
        <AdmissionStepCard icon={<FileCheck2 className="size-5" />} title="Photo & Signature" description="Upload the applicant photograph and signature required for every application.">
          {renderDocumentFields(documentTypes.filter((type) => ['PHOTOGRAPH', 'SIGNATURE'].includes(type)))}
        </AdmissionStepCard>
        )}

        {currentStep === 5 && (
        <AdmissionStepCard icon={<FileText className="size-5" />} title="Supporting Documents" description="PDF, JPG, or PNG files up to 5 MB each. Files are uploaded when the application is submitted.">
          {renderDocumentFields(documentTypes.filter((type) => !['PHOTOGRAPH', 'SIGNATURE'].includes(type)))}
        </AdmissionStepCard>
        )}

        {previewDocument && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${walkInDocumentLabels[previewDocument.documentType] ?? previewDocument.documentType}`}
            onClick={() => setPreviewDocument(null)}
          >
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-900">{previewDocument.file.name}</h3>
                  <p className="text-xs text-slate-500">Document preview</p>
                </div>
                <button type="button" onClick={() => setPreviewDocument(null)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Close preview">
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex min-h-[55vh] items-center justify-center overflow-auto bg-slate-100 p-4">
                {previewDocument.file.type === 'application/pdf'
                  ? <iframe src={previewDocument.url} title={previewDocument.file.name} className="h-[70vh] w-full rounded border border-slate-200 bg-white" />
                  : <img src={previewDocument.url} alt={previewDocument.file.name} className="max-h-[70vh] max-w-full rounded object-contain shadow" />}
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <AdmissionStepCard icon={<CreditCard className="size-5" />} title="Programme & Fee" description="Review the selected programme and follow its configured application-fee timing.">
            {selectedProgram ? (
              <>
                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <FieldItem label="Admission session" value={sessions.find((session) => session.id === form.sessionId)?.name ?? '—'} />
                  <FieldItem label="Programme" value={selectedProgram.program?.name ?? '—'} />
                  <FieldItem label="Application fee" value={`PKR ${selectedProgram.applicationFee}`} />
                  <FieldItem label="Payment timing" value={!hasApplicationFee ? 'No application fee' : requiresPrepayment ? 'Before application submission' : 'After application submission'} />
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  Application fee only; semester tuition is handled separately. Submitted receipts remain pending until an administrator verifies them.
                </p>
                {hasApplicationFee && (
                  <div className="mt-4 border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-xs font-semibold text-slate-800">Bank transfer details</h3>
                    {bankSettings ? (
                      <>
                        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                          <FieldItem label="Bank" value={bankSettings.bankName || 'Not configured'} />
                          <FieldItem label="Account title" value={bankSettings.accountTitle || 'Not configured'} />
                          <FieldItem label="Account number" value={bankSettings.accountNumber || 'Not configured'} />
                          <FieldItem label="IBAN" value={bankSettings.iban || 'Not provided'} />
                        </div>
                        {bankSettings.instructions && <p className="mt-3 whitespace-pre-wrap text-xs text-slate-600">{bankSettings.instructions}</p>}
                      </>
                    ) : (
                      <p role="status" className="mt-2 text-xs text-amber-800">
                        {bankSettingsError || 'Loading bank instructions…'}
                      </p>
                    )}
                  </div>
                )}
                {!hasApplicationFee && (
                  <p role="status" className="mt-4 border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                    No application processing fee is configured for this programme.
                  </p>
                )}
                {hasApplicationFee && requiresPrepayment && (
                  <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                    <p className="text-sm font-medium text-slate-800">Submit bank receipt evidence before the application is submitted.</p>
                    {renderPaymentEvidenceFields()}
                  </div>
                )}
                {hasApplicationFee && !requiresPrepayment && (
                  <p className="mt-4 border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    The voucher is generated after submission. Bank receipt and reference are collected in the final payment step.
                  </p>
                )}
              </>
            ) : (
              <p role="status" className="text-sm text-slate-500">Select an available programme in the Applicant Profile step to view its fee.</p>
            )}
          </AdmissionStepCard>
        )}

        {currentStep === 6 && (
          <AdmissionStepCard icon={<Eye className="size-5" />} title="Review Application" description="Check the applicant details, academic records, uploaded files, and fee before registering.">
            <div className="grid gap-4 text-xs sm:grid-cols-2">
              <FieldItem label="Applicant" value={`${form.firstName} ${form.lastName}`.trim() || '—'} />
              <FieldItem label="Email" value={form.email || '—'} />
              <FieldItem label="Contact" value={form.phone || '—'} />
              <FieldItem label="CNIC / B-Form" value={form.cnic || '—'} />
              <FieldItem label="Guardian" value={form.guardianName || '—'} />
              <FieldItem label="Admission session" value={sessions.find((session) => session.id === form.sessionId)?.name ?? '—'} />
              <FieldItem label="Programme" value={selectedProgram?.program?.name ?? '—'} />
              <FieldItem label="Application fee" value={selectedProgram ? `PKR ${selectedProgram.applicationFee}` : '—'} />
              <FieldItem label="Payment timing" value={!hasApplicationFee ? 'No application fee' : requiresPrepayment ? 'Before submission' : 'After submission'} />
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-600">Academic records</h3>
              <ul className="space-y-2 text-xs">
                {qualificationLevels.map((level) => {
                  const record = academicRecords[level] ?? emptyWalkInAcademicRecord();
                  const hasRecord = Object.values(record).some((value) => value.trim());
                  if (!hasRecord) return null;
                  return (
                    <li key={level} className="flex flex-wrap justify-between gap-2">
                      <span>{walkInQualificationLabels[level] ?? level.replace(/_/g, ' ')}</span>
                      <span className="text-slate-600">{record.institutionName} · {record.board} · {record.passingYear}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-600">Uploaded files</h3>
              <ul className="space-y-2 text-xs">
                {documentTypes.map((type) => (
                  <li key={type} className="flex flex-wrap justify-between gap-2">
                    <span>{walkInDocumentLabels[type] ?? type.replace(/_/g, ' ')}</span>
                    <span className={documentFiles[type] ? 'font-medium text-emerald-700' : requiredDocumentTypes.includes(type) ? 'font-medium text-rose-700' : 'text-slate-500'}>
                      {documentFiles[type]?.name ?? (requiredDocumentTypes.includes(type) ? 'Required — not uploaded' : 'Not provided')}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {hasApplicationFee && (
              <div className="mt-5 border-t border-slate-100 pt-4 text-xs">
                <h3 className="mb-2 font-semibold text-slate-700">Payment evidence</h3>
                <p>Reference: {bankReference || 'Not entered'}</p>
                <p className="mt-1">Receipt: {bankEvidenceFile?.name ?? 'Not uploaded'}</p>
              </div>
            )}
          </AdmissionStepCard>
        )}

        {currentStep === 7 && (
          <AdmissionStepCard icon={<Send className="size-5" />} title="Submit Application" description="Final confirmation and payment evidence.">
            <p className="text-sm leading-6 text-slate-600">
              Registering this walk-in application submits it to admissions. Application-fee payments remain pending until approved by an administrator.
            </p>
            {hasApplicationFee && !requiresPrepayment ? (
              <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
                <div>
                  <h3 className="font-semibold text-slate-900">Application fee payment</h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Voucher amount: PKR {selectedProgram?.applicationFee}. The voucher will be generated when the application is submitted, then this receipt will be linked to it for administrator approval.
                  </p>
                </div>
                {renderPaymentEvidenceFields()}
              </div>
            ) : hasApplicationFee ? (
              <p role="status" className="mt-5 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                The pre-submission receipt was provided in the Programme & Fee step. It will be linked to the application voucher before submission.
              </p>
            ) : (
              <p role="status" className="mt-5 border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                No application fee payment is required for the selected programme.
              </p>
            )}
          </AdmissionStepCard>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={() => currentStep === 1 ? navigate('/admin/admission/applications') : setCurrentStep((step) => step - 1)}
            disabled={saving}
            className="border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {currentStep === 1 ? 'Cancel' : 'Previous'}
          </button>
          {currentStep < 7 ? (
            <button
              type="button"
              onClick={handleNextStep}
              disabled={saving || loadingOptions}
              className="bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              Continue
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving || loadingOptions || !selectedProgram}
              className="bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Registering application…' : 'Submit & Register Application'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

/* =========================================================================
   5. SESSIONS & CONFIGURATION VIEW
   ========================================================================= */
function SessionsConfigurationView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const [sessions, setSessions] = useState<AdminAdmissionSession[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const res = await getAdminAdmissionConfiguration();
      setSessions(res);
    } catch {
      notify('error', 'Unable to retrieve admission sessions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleUpdateSeats = async (sessionId: number, offeringId: number, currentSeats: number, change: number) => {
    try {
      const nextSeats = Math.max(0, currentSeats + change);
      await updateProgramOffering(sessionId, offeringId, { availableSeats: nextSeats });
      notify('success', `Seats updated to ${nextSeats}.`);
      loadSessions();
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Seat update failed.');
    }
  };

  return (
    <div className="space-y-6">
      {sessions.map((sess) => (
        <div key={sess.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between border-b border-slate-100 bg-slate-50/50 p-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900">{sess.name}</h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    sess.status === 'OPEN'
                      ? 'bg-emerald-100 text-emerald-800'
                      : sess.status === 'UPCOMING'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {sess.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Academic Year: {sess.academicYear} · Applications window:{' '}
                {new Date(sess.applicationStartDate).toLocaleDateString()} to{' '}
                {new Date(sess.applicationEndDate).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="p-4">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
              Degree Offerings & Seat Allocation
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Programme</th>
                    <th className="px-3 py-2.5">Available Seats</th>
                    <th className="px-3 py-2.5">Application Fee</th>
                    <th className="px-3 py-2.5">Min Percentage</th>
                    <th className="px-3 py-2.5">Payment Gate Timing</th>
                    <th className="px-3 py-2.5 text-right">Quick Seat Adjustment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sess.programs?.map((prog) => (
                    <tr key={prog.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {prog.program?.name}
                        <span className="block text-[11px] font-normal text-slate-500">
                          {prog.program?.department?.name}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-900">{prog.availableSeats}</td>
                      <td className="px-3 py-2.5 font-mono text-rose-900">PKR {prog.applicationFee}</td>
                      <td className="px-3 py-2.5 text-slate-700">{prog.minimumPercentage ?? 'Open'}%</td>
                      <td className="px-3 py-2.5">
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                          {prog.paymentTiming}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => handleUpdateSeats(sess.id, prog.id, prog.availableSeats, 5)}
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                          >
                            +5 Seats
                          </button>
                          <button
                            onClick={() => handleUpdateSeats(sess.id, prog.id, prog.availableSeats, -5)}
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                          >
                            -5 Seats
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* =========================================================================
   6. OFFERS MANAGEMENT VIEW
   ========================================================================= */
function OffersManagementView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const [offers, setOffers] = useState<Array<{ id: number; applicationId: number; status: string; expiresAt: string }>>([]);
  const [loading, setLoading] = useState(true);

  const loadOffers = async () => {
    try {
      setLoading(true);
      const res = await getAdminAdmissionOffers();
      setOffers(res);
    } catch {
      notify('error', 'Unable to retrieve admission offers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleWithdraw = async (offerId: number) => {
    const reason = window.prompt('Please enter the reason for withdrawing this offer:');
    if (!reason || !reason.trim()) return;
    try {
      await withdrawDirectAdmissionOffer(offerId, reason.trim());
      notify('success', 'Admission offer withdrawn.');
      loadOffers();
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Failed to withdraw offer.');
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/50 p-4">
        <h3 className="font-bold text-slate-900">Direct Admission Offers Register</h3>
        <p className="text-xs text-slate-500">Track issued admission offers, candidate responses, and expiration dates.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Offer ID</th>
              <th className="px-4 py-3">Application ID</th>
              <th className="px-4 py-3">Offer Status</th>
              <th className="px-4 py-3">Expiry Date</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {offers.map((offer) => (
              <tr key={offer.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-bold text-slate-900">OFFER-{offer.id}</td>
                <td className="px-4 py-3">
                  <Link
                    to={`/admin/admission/applications/${offer.applicationId}`}
                    className="font-mono text-rose-900 hover:underline"
                  >
                    #{offer.applicationId}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      offer.status === 'ACCEPTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : offer.status === 'ISSUED'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {offer.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{new Date(offer.expiresAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  {offer.status === 'ISSUED' && (
                    <button
                      onClick={() => handleWithdraw(offer.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      Withdraw Offer
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {offers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  No admission offers recorded in this session.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================================
   7. ENROLLMENTS MANAGEMENT VIEW
   ========================================================================= */
function EnrollmentsManagementView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const [enrollments, setEnrollments] = useState<AdminEnrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [approval, setApproval] = useState<{ enrollmentId: number; result: EnrollmentApprovalResult; message: string } | null>(null);

  const loadEnrollments = async () => {
    try {
      setLoading(true);
      const res = await getAdminEnrollments();
      setEnrollments(res);
    } catch (error: unknown) {
      notify('error', getApiErrorMessage(error, 'Unable to retrieve enrollment records.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnrollments();
  }, []);

  const handleApproveEnrollment = async (enrollmentId: number) => {
    try {
      setApprovingId(enrollmentId);
      const response = await approveDirectEnrollment(enrollmentId);
      setApproval({ enrollmentId, ...response });
      notify('success', response.message);
      await loadEnrollments();
    } catch (error: unknown) {
      notify('error', getApiErrorMessage(error, 'Enrollment could not be approved.'));
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/50 p-4">
        <h3 className="font-bold text-slate-900">Student Matriculation & Final Enrollment Queue</h3>
        <p className="text-xs text-slate-500">Official registry of accepted applicants proceeding into the Student Information System.</p>
      </div>
      {approval && (
        <div role="status" className="border-b border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <p className="font-semibold">{approval.message}</p>
          <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <p>Student number: <strong>{approval.result.studentNumber}</strong></p>
            <p>Roll number: <strong>{approval.result.rollNumber}</strong></p>
            <p>University email: <strong>{approval.result.universityEmail}</strong></p>
            <p>Account: <strong>{approval.result.enrollment.status === 'PROVISIONED' ? 'Activated' : 'Pending activation'}</strong></p>
            <p>Activation token: <strong>{approval.result.activation.tokenIssued ? 'Issued' : 'Not issued'}</strong></p>
            <p>Welcome email: <strong>{approval.result.activation.emailStatus}</strong></p>
            <p>Token expires: <strong>{approval.result.activation.tokenExpiresAt ? new Date(approval.result.activation.tokenExpiresAt).toLocaleString() : 'Not available'}</strong></p>
            <p>Activated at: <strong>{approval.result.activation.activatedAt ? new Date(approval.result.activation.activatedAt).toLocaleString() : 'Not activated'}</strong></p>
          </div>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Enrollment ID</th>
              <th className="px-4 py-3">Application ID</th>
              <th className="px-4 py-3">Student account</th>
              <th className="px-4 py-3">Matriculation Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Loading enrollment requests…</td></tr>
            ) : enrollments.map((enr) => (
              <tr key={enr.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-bold text-slate-900">ENR-{enr.id}</td>
                <td className="px-4 py-3 font-mono text-slate-700">#{enr.applicationId}</td>
                <td className="px-4 py-3 font-mono text-slate-700">
                  {enr.studentUserId ? `Student account #${enr.studentUserId}` : 'Not provisioned'}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{enr.status}</span>
                  {enr.activation && <span className="mt-1 block text-[11px] text-slate-600">Welcome email: {enr.activation.emailStatus} · activation token {enr.activation.tokenIssued ? 'issued' : 'not issued'}</span>}
                  {enr.status === 'PROVISIONED' && <span className="mt-1 block text-[11px] text-emerald-700">Account activated</span>}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      to={paths.admin.admissionApplicationDetail(enr.applicationId)}
                      className="inline-flex items-center gap-1 font-semibold text-rose-900 hover:underline"
                    >
                      View File <ArrowUpRight className="size-3" />
                    </Link>
                    {['PENDING_APPROVAL', 'PENDING_ACTIVATION', 'PROVISIONED'].includes(enr.status) && (
                      <button
                        type="button"
                        onClick={() => void handleApproveEnrollment(enr.id)}
                        disabled={approvingId !== null}
                        className="rounded-lg bg-blue-700 px-3 py-1.5 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {approvingId === enr.id ? 'Processing…' : enr.status === 'PENDING_APPROVAL' ? 'Approve enrollment' : 'Retrieve approval result'}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && enrollments.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  No enrollment requests have been submitted yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================================
   8. PAYMENT REVIEW DETAIL
   ========================================================================= */
function PaymentDetailView({
  id,
  onBack,
  notify,
}: {
  id: number;
  onBack: () => void;
  notify: (type: 'success' | 'error', message: string) => void;
}) {
  const [application, setApplication] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadApplication = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      setApplication(await getAdminApplication(id));
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, 'Unable to retrieve payment details.');
      setLoadError(message);
      notify('error', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadApplication();
  }, [id]);

  const handlePaymentAction = async (paymentId: number, action: 'verify' | 'reject') => {
    try {
      setActionLoading(true);
      await runReviewCommand({
        kind: 'payment',
        id: paymentId,
        action,
        reason: action === 'reject' ? 'Payment could not be verified.' : undefined,
      });
      notify('success', `Payment ${action === 'verify' ? 'verified' : 'rejected'}.`);
      await loadApplication();
    } catch (error: unknown) {
      notify('error', getApiErrorMessage(error, 'Payment review action failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[240px] items-center justify-center border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw className="size-5 animate-spin text-rose-900" />
          <span className="text-sm font-medium">Loading payment voucher…</span>
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="space-y-4 border border-slate-200 bg-white p-6">
        <button type="button" onClick={onBack} className="text-sm font-semibold text-rose-900 hover:underline">
          Back to Payment Verification
        </button>
        <p role="alert" className="text-sm text-rose-800">{loadError ?? 'Payment details are unavailable.'}</p>
        <button type="button" onClick={() => void loadApplication()} className="text-sm font-semibold text-slate-700 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  const paymentProofs = application.documents?.filter((document) => document.documentType === 'BANK_PAYMENT_PROOF') ?? [];
  const payments = application.payments ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" />
          Back to Payment Verification
        </button>
        <div className="text-right">
          <h2 className="text-lg font-bold text-slate-900">Payment Voucher Review</h2>
          <p className="text-xs text-slate-500">
            {getApplicantName(application)} · {application.applicationNumber ?? `Application #${application.id}`}
          </p>
        </div>
      </div>

      <section className="border border-slate-200 bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Voucher details</h3>
        <div className="grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <FieldItem label="Voucher Number" value={application.voucher?.voucherNumber ?? 'No voucher'} />
          <FieldItem
            label="Voucher Amount"
            value={`${application.voucher?.currency ?? 'PKR'} ${application.voucher?.amount ?? application.programAdmissionSession?.applicationFee ?? '—'}`}
          />
          <FieldItem label="Voucher Status" value={application.voucher?.status ?? 'N/A'} />
          <FieldItem label="Payment Status" value={application.paymentStatus} />
          <FieldItem label="Programme" value={getProgramName(application)} />
          <FieldItem label="Admission Session" value={getSessionName(application)} />
        </div>
      </section>

      <section className="border border-slate-200 bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Submitted payment</h3>
        {payments.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {payments.map((payment) => (
              <div key={payment.id} className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="grid flex-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <FieldItem label="Amount" value={`PKR ${payment.amount}`} />
                  <FieldItem label="Method" value={payment.paymentMethod} />
                  <FieldItem label="Transaction Reference" value={payment.transactionReference ?? '—'} />
                  <FieldItem label="Status" value={payment.paymentStatus} />
                </div>
                {payment.paymentStatus === 'PENDING_VERIFICATION' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePaymentAction(payment.id, 'verify')}
                      disabled={actionLoading}
                      className="bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {actionLoading ? 'Processing…' : 'Verify payment'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePaymentAction(payment.id, 'reject')}
                      disabled={actionLoading}
                      className="bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No payment transaction is attached to this voucher.</p>
        )}
      </section>

      <section className="border border-slate-200 bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Payment receipt</h3>
        {paymentProofs.length > 0 ? (
          <div className="space-y-5">
            {paymentProofs.map((proof) => {
              const proofUrl = getAdminDocumentUrl(proof.id);
              const isImage = proof.mimeType?.startsWith('image/')
                || /\.(png|jpe?g|gif|webp)$/i.test(proof.originalFilename ?? '');
              const isPdf = proof.mimeType === 'application/pdf'
                || /\.pdf$/i.test(proof.originalFilename ?? '');

              return (
                <div key={proof.id} className="space-y-2">
                  <p className="text-xs text-slate-500">{proof.originalFilename ?? 'Uploaded payment receipt'}</p>
                  {isImage ? (
                    <img
                      src={proofUrl}
                      alt={`Payment receipt ${proof.originalFilename ?? ''}`}
                      crossOrigin="use-credentials"
                      className="max-h-[560px] w-full border border-slate-200 object-contain object-left"
                    />
                  ) : isPdf ? (
                    <iframe
                      src={proofUrl}
                      title={`Payment receipt ${proof.originalFilename ?? ''}`}
                      className="h-[560px] w-full border border-slate-200"
                    />
                  ) : null}
                  <a href={proofUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-semibold text-rose-900 underline">
                    Open receipt in a new tab
                  </a>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No receipt image was submitted for this payment.</p>
        )}
      </section>
    </div>
  );
}

/* =========================================================================
   9. PAYMENTS VERIFICATION VIEW
   ========================================================================= */
function PaymentsVerificationView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPendingPayments = async () => {
    try {
      setLoading(true);
      const res = await getAdminApplications({ paymentStatus: 'PENDING_VERIFICATION' });
      setApplications(res.items);
    } catch {
      notify('error', 'Unable to retrieve pending payment vouchers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPendingPayments();
  }, []);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/50 p-4">
        <h3 className="font-bold text-slate-900">Pending Application Fee Verifications</h3>
        <p className="text-xs text-slate-500">Review demo-card submissions and bank receipts against their application vouchers.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">App #</th>
              <th className="px-4 py-3">Applicant Name</th>
              <th className="px-4 py-3">Programme</th>
              <th className="px-4 py-3">Voucher / Amount</th>
              <th className="px-4 py-3">Payment Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {applications.map((app) => (
              <tr key={app.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-bold text-slate-900">{app.applicationNumber}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{getApplicantName(app)}</td>
                <td className="px-4 py-3 text-slate-600">{getProgramName(app)}</td>
                <td className="px-4 py-3 text-slate-600">
                  {app.voucher
                    ? <><span className="font-mono">{app.voucher.voucherNumber}</span><span className="block">{app.voucher.currency ?? 'PKR'} {app.voucher.amount}</span></>
                    : 'No voucher'}
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                    {app.paymentStatus}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/admin/admission/payments/${app.id}`}
                    className="rounded-lg bg-rose-900 px-3 py-1.5 font-semibold text-white hover:bg-rose-800"
                  >
                    Review payment
                  </Link>
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  All submitted payments are up-to-date and verified!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================================
   9. INQUIRIES VIEW
   ========================================================================= */
function InquiriesView() {
  const [inquiries, setInquiries] = useState<AdminAdmissionInquiry[]>([]);
  const [drafts, setDrafts] = useState<Record<number, { status: AdmissionInquiryStatus; nextFollowUpAt: string }>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await getAdminAdmissionInquiries();
      setInquiries(rows);
      setDrafts(Object.fromEntries(rows.map((inquiry) => [
        inquiry.id,
        {
          status: inquiry.status,
          nextFollowUpAt: inquiry.nextFollowUpAt?.slice(0, 10) ?? '',
        },
      ])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load admission inquiries.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries]);

  async function saveInquiry(inquiry: AdminAdmissionInquiry) {
    const draft = drafts[inquiry.id];
    if (!draft || draft.status === 'CONVERTED') return;
    setSavingId(inquiry.id);
    setError('');
    try {
      const updated = await updateAdminAdmissionInquiry(inquiry.id, {
        status: draft.status,
        nextFollowUpAt: draft.nextFollowUpAt || null,
      });
      setInquiries((current) => current.map((item) => item.id === updated.id ? updated : item));
      setDrafts((current) => ({
        ...current,
        [updated.id]: {
          status: updated.status,
          nextFollowUpAt: updated.nextFollowUpAt?.slice(0, 10) ?? '',
        },
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update admission inquiry.');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50 p-4">
        <div>
          <h3 className="font-bold text-slate-900">Admissions Contact Inquiries</h3>
          <p className="text-xs text-slate-500">Messages submitted through the public website contact portal.</p>
        </div>
        <button type="button" onClick={() => void loadInquiries()} disabled={loading} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>
      {error && <p role="alert" className="border-b border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</p>}
      <div className="divide-y divide-slate-100">
        {inquiries.map((inquiry) => {
          const draft = drafts[inquiry.id] ?? { status: 'NEW' as const, nextFollowUpAt: '' };
          return (
            <article key={inquiry.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">{inquiry.fullName} · {inquiry.email || 'No email'}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{inquiry.reference} · {new Date(inquiry.createdAt).toLocaleString()}</p>
                  {inquiry.phone && <p className="mt-1 text-[11px] text-slate-500">{inquiry.phone}</p>}
                </div>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-900">{inquiry.status.replace('_', ' ')}</span>
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">{inquiry.notes || 'No message content.'}</p>
              <div className="flex flex-wrap items-end gap-2">
                <label className="text-[11px] font-semibold text-slate-600">Status
                  <select value={draft.status} disabled={inquiry.status === 'CONVERTED'} onChange={(event) => setDrafts((current) => ({ ...current, [inquiry.id]: { ...draft, status: event.target.value as AdmissionInquiryStatus } }))} className="mt-1 block h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs disabled:bg-slate-100">
                    <option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="FOLLOW_UP">Follow up</option><option value="LOST">Lost</option>
                  </select>
                </label>
                <label className="text-[11px] font-semibold text-slate-600">Follow-up date
                  <input type="date" value={draft.nextFollowUpAt} onChange={(event) => setDrafts((current) => ({ ...current, [inquiry.id]: { ...draft, nextFollowUpAt: event.target.value } }))} className="mt-1 block h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs" />
                </label>
                <button type="button" onClick={() => void saveInquiry(inquiry)} disabled={savingId === inquiry.id || inquiry.status === 'CONVERTED'} className="h-9 rounded-lg bg-rose-900 px-3 text-xs font-semibold text-white disabled:opacity-50">
                  {savingId === inquiry.id ? 'Saving…' : 'Save status'}
                </button>
              </div>
            </article>
          );
        })}
        {!loading && inquiries.length === 0 && <p className="p-8 text-center text-xs text-slate-400">No public inquiries received yet.</p>}
      </div>
    </div>
  );
}

/* =========================================================================
   10. OFFER LETTERS VIEW
   ========================================================================= */
function OfferLettersView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const [applications, setApplications] = useState<ApplicationRow[]>([]);

  useEffect(() => {
    getAdminApplications({ applicationStatus: 'ACCEPTED' }).then((res) => setApplications(res.items));
  }, []);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/50 p-4">
        <h3 className="font-bold text-slate-900">Official Admission Offer Letters</h3>
        <p className="text-xs text-slate-500">Formal printable letters generated for candidates with accepted offers.</p>
      </div>
      <div className="p-6 space-y-4">
        {applications.map((app) => (
          <div key={app.id} className="rounded-xl border border-slate-200 p-5 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs uppercase tracking-wider text-rose-900 font-bold">{university.name}</span>
                <h4 className="text-base font-bold text-slate-900">Provisional Offer of Admission</h4>
              </div>
              <button
                onClick={() => window.print()}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Print Official Letter
              </button>
            </div>
            <div className="mt-4 text-xs space-y-2 text-slate-700 leading-relaxed">
              <p><strong>To:</strong> {getApplicantName(app)} ({getApplicantEmail(app)})</p>
              <p><strong>Application Reference:</strong> {app.applicationNumber}</p>
              <p><strong>Programme:</strong> {getProgramName(app)}</p>
              <p>
                We are pleased to inform you that following the review of your academic credentials and documentation,
                the Admissions Directorate of NorthBridge University has granted you provisional admission.
              </p>
            </div>
          </div>
        ))}
        {applications.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-400">
            No accepted candidates awaiting letter issuance in this session.
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   11. SETTINGS & BANK ACCOUNTS VIEW
   ========================================================================= */
function SettingsView({ notify }: { notify: (type: 'success' | 'error', message: string) => void }) {
  const notifyRef = useRef(notify);
  const [bank, setBank] = useState<AdmissionBankSettings>({
    bankName: '',
    accountTitle: '',
    accountNumber: '',
    iban: '',
    instructions: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { notifyRef.current = notify; }, [notify]);
  useEffect(() => {
    let active = true;
    getAdmissionBankSettings()
      .then((settings) => { if (active) setBank(settings); })
      .catch(() => { if (active) notifyRef.current('error', 'Unable to load Admission bank settings.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await updateAdmissionBankSettings(bank);
      notify('success', 'Admission bank settings updated successfully.');
    } catch {
      notify('error', 'Failed to save Admission bank settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-xl font-bold text-slate-900">Admission Bank Configuration</h2>
        <p className="mt-1 text-xs text-slate-500">Configure the bank instructions shown to applicants. For testing, use clearly labeled dummy details and tell applicants not to transfer real funds. Submitted receipts stay pending until reviewed in Payment Verification. Application fees are configured per programme under Sessions & Seats.</p>
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-rose-900">Designated University Bank Account</h3>
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <InputField label="Bank Name" value={bank.bankName} onChange={(v) => setBank({ ...bank, bankName: v })} required />
          <InputField label="Account Title" value={bank.accountTitle} onChange={(v) => setBank({ ...bank, accountTitle: v })} required />
          <InputField label="Account Number" value={bank.accountNumber} onChange={(v) => setBank({ ...bank, accountNumber: v })} required />
          <InputField label="IBAN Number" value={bank.iban ?? ''} onChange={(v) => setBank({ ...bank, iban: v })} />
          <div className="sm:col-span-2">
            <InputField label="Deposit Instructions" value={bank.instructions} onChange={(v) => setBank({ ...bank, instructions: v })} />
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-5">
        <button
          type="submit"
          disabled={saving || loading}
          className="rounded-xl bg-rose-900 px-6 py-2.5 text-xs font-bold text-white shadow hover:bg-rose-800 disabled:opacity-40"
        >
          {loading ? 'Loading...' : saving ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>
    </form>
  );
}

/* =========================================================================
   HELPER ATOMS
   ========================================================================= */
function MetricCard({
  title,
  value,
  subtext,
  icon: Icon,
  accent,
}: {
  title: string;
  value: number;
  subtext: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: 'rose' | 'amber' | 'emerald' | 'blue';
}) {
  const accentClasses = {
    rose: 'border-rose-100 bg-rose-50/40 text-rose-900',
    amber: 'border-amber-100 bg-amber-50/40 text-amber-800',
    emerald: 'border-emerald-100 bg-emerald-50/40 text-emerald-800',
    blue: 'border-blue-100 bg-blue-50/40 text-blue-900',
  }[accent];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">{title}</span>
        <div className={`grid size-9 place-items-center rounded-xl border ${accentClasses}`}>
          <Icon className="size-4" />
        </div>
      </div>
      <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{subtext}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    DRAFT: 'bg-slate-100 text-slate-600',
    SUBMITTED: 'bg-sky-50 text-sky-800 border border-sky-200',
    UNDER_REVIEW: 'bg-amber-50 text-amber-800 border border-amber-200',
    VERIFIED: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
    ELIGIBLE: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    NEEDS_CORRECTION: 'bg-rose-50 text-rose-800 border border-rose-200',
    ACCEPTED: 'bg-purple-50 text-purple-800 border border-purple-200',
    REJECTED: 'bg-slate-100 text-slate-700',
    ENROLLED: 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300',
  }[status] ?? 'bg-slate-100 text-slate-600';

  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${config}`}>
      {status}
    </span>
  );
}

function FieldItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <span className="block text-[11px] font-medium text-slate-400 uppercase tracking-wider">{label}</span>
      <span className="mt-0.5 block font-medium text-slate-800">{value || 'Not provided'}</span>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-rose-900 focus:ring-1 focus:ring-rose-900"
      />
    </label>
  );
}
