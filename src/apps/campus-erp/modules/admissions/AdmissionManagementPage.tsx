import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Users,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import {
  submitApplication,
  updateApplication,
  type AdmissionApplication,
} from "@/apps/campus-erp/store/admissionManagementSlice";
import { addFinanceVoucher } from "@/apps/finance/store/financeWorkspaceSlice";

type AdmissionForm = {
  applicantName: string;
  email: string;
  phone: string;
  cnic: string;
  programCode: string;
  shift: string;
  sessionId: string;
  applicationType: "Fee-based" | "No-fee";
  resultStatus: "Complete" | "Awaiting 12th result";
  documents: string[];
};

const blank: AdmissionForm = {
  applicantName: "",
  email: "",
  phone: "",
  cnic: "",
  programCode: "",
  shift: "Morning",
  sessionId: "Fall-2026",
  applicationType: "Fee-based",
  resultStatus: "Complete",
  documents: [],
};

const control =
  "h-10 w-full rounded-lg border border-ink/10 bg-white px-3 text-sm text-ink outline-none transition placeholder:text-ink/40 focus:border-brand focus:ring-2 focus:ring-brand/10";
const label = "mb-1.5 block text-xs font-semibold text-ink/70";
const statusOptions: AdmissionApplication["applicationStatus"][] = [
  "Draft",
  "Submitted",
  "Under review",
  "Offer issued",
  "Enrolled",
  "Rejected",
];
const workflowSteps = [
  "Applicant registers and completes personal details",
  "Admissions reviews documents and eligibility",
  "Payment is verified when a fee applies",
  "An offer is issued before student enrollment",
];

function statusStyle(status: string) {
  return status === "Enrolled" || status === "Offer issued"
    ? "bg-brand-soft text-brand"
    : "bg-ink/5 text-ink/70";
}

export default function AdmissionManagementPage() {
  const dispatch = useAppDispatch();
  const role = useAppSelector((state) => state.erp.role);
  const canManage = role === "Super Admin" || role === "Admission Counselor";
  const programs = useAppSelector((state) => state.programMaster.list);
  const financePlans = useAppSelector((state) => state.financeWorkspace.plans);
  const sessions = useAppSelector((state) => state.academicSessions.list);
  const applications = useAppSelector((state) => state.admissionManagement.applications);
  const [form, setForm] = useState<AdmissionForm>(blank);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [manual, setManual] = useState(false);
  const [notice, setNotice] = useState("");

  const selectedProgram =
    programs.find((program) => program.code === form.programCode) ?? programs[0];
  const shown = useMemo(
    () =>
      applications.filter(
        (application) =>
          (filter === "All" || application.applicationStatus === filter) &&
          (!search ||
            `${application.applicantName} ${application.email} ${application.cnic} ${application.programCode}`
              .toLowerCase()
              .includes(search.toLowerCase())),
      ),
    [applications, filter, search],
  );
  const counts = {
    total: applications.length,
    submitted: applications.filter((application) => application.applicationStatus === "Submitted").length,
    review: applications.filter((application) => application.applicationStatus === "Under review").length,
    enrolled: applications.filter((application) => application.applicationStatus === "Enrolled").length,
  };
  const valid =
    form.applicantName.trim().length > 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) &&
    form.phone.trim().length >= 10 &&
    form.cnic.trim().length >= 13 &&
    !!(form.programCode || selectedProgram?.code) &&
    !!form.sessionId;

  const set = (patch: Partial<AdmissionForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setNotice("");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage || !valid || !selectedProgram) return;

    const createdAt = new Date().toISOString().slice(0, 10);
    const id = `APP-${Date.now()}`;
    dispatch(
      submitApplication({
        ...form,
        programCode: selectedProgram.code,
        id,
        applicationStatus: "Submitted",
        feeStatus: form.applicationType === "No-fee" ? "Not applicable" : "Unpaid",
        manualEntry: manual,
        createdAt,
      }),
    );

    if (form.applicationType === "Fee-based") {
      const plan = financePlans[selectedProgram.code];
      const amount = (plan?.admissionFee ?? 25000) + (plan?.securityDeposit ?? 0);
      dispatch(
        addFinanceVoucher({
          id: `vch-${id}`,
          voucherNumber: `NB-ADM-${Date.now().toString().slice(-8)}`,
          studentId: id,
          studentName: form.applicantName.trim(),
          program: selectedProgram.name,
          session: form.sessionId,
          semester: "Admission",
          issueDate: createdAt,
          dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
          amount,
          paidAmount: 0,
          status: "Issued",
          category: "Admission Fee",
        }),
      );
    }

    setForm({ ...blank, programCode: selectedProgram.code, shift: selectedProgram.allowedShifts[0] ?? "Morning" });
    setNotice(
      form.applicationType === "Fee-based"
        ? "Application saved and an admission voucher was created in Finance."
        : "Application saved. No admission fee voucher was required.",
    );
  };

  const updateApplicationStatus = (
    application: AdmissionApplication,
    applicationStatus: AdmissionApplication["applicationStatus"],
  ) => {
    dispatch(updateApplication({ ...application, applicationStatus }));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-ink/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand">
            Admissions &amp; Students
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Applicant Management
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink/60">
            Review applications, track admission progress, and coordinate enrollment.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand">
          <ClipboardCheck className="size-4" />
          Academic workspace
        </span>
      </header>

      <section aria-label="Admission metrics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric title="Total applications" value={counts.total} icon={Users} />
        <Metric title="Submitted" value={counts.submitted} icon={FileCheck2} />
        <Metric title="Under review" value={counts.review} icon={ClipboardCheck} />
        <Metric title="Enrolled" value={counts.enrolled} icon={GraduationCap} />
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,.75fr)]">
        <form
          onSubmit={submit}
          className="min-w-0 space-y-5 rounded-2xl border border-ink/10 bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col gap-3 border-b border-ink/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-semibold text-ink">Register applicant</h2>
              <p className="mt-1 text-xs leading-5 text-ink/60">
                Enter the applicant profile and select the intended programme and intake.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink/70">
              <input
                type="checkbox"
                checked={manual}
                disabled={!canManage}
                onChange={(event) => setManual(event.target.checked)}
                className="size-4 accent-[var(--color-primary)]"
              />
              Staff-assisted entry
            </label>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink/50">
              Applicant details
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field title="Full name">
                <input
                  className={control}
                  value={form.applicantName}
                  onChange={(event) => set({ applicantName: event.target.value })}
                  autoComplete="name"
                />
              </Field>
              <Field title="Email address">
                <input
                  className={control}
                  type="email"
                  value={form.email}
                  onChange={(event) => set({ email: event.target.value })}
                  autoComplete="email"
                />
              </Field>
              <Field title="Mobile number">
                <input
                  className={control}
                  value={form.phone}
                  onChange={(event) => set({ phone: event.target.value })}
                  placeholder="03XX-XXXXXXX"
                  autoComplete="tel"
                />
              </Field>
              <Field title="CNIC / B-Form">
                <input
                  className={control}
                  value={form.cnic}
                  onChange={(event) => set({ cnic: event.target.value })}
                  placeholder="XXXXX-XXXXXXX-X"
                />
              </Field>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink/50">
              Admission details
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field title="Programme">
                <select
                  className={control}
                  value={form.programCode || selectedProgram?.code || ""}
                  onChange={(event) => {
                    const program = programs.find((item) => item.code === event.target.value);
                    set({
                      programCode: event.target.value,
                      shift: program?.allowedShifts[0] ?? "Morning",
                    });
                  }}
                  disabled={!canManage || programs.length === 0}
                >
                  {programs.filter((program) => program.status === "Active").map((program) => (
                    <option key={program.code} value={program.code}>
                      {program.code} · {program.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field title="Academic session">
                <select
                  className={control}
                  value={form.sessionId}
                  onChange={(event) => set({ sessionId: event.target.value })}
                  disabled={!canManage}
                >
                  {sessions.filter((session) => session.status !== "Completed").map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.season} {session.year}
                    </option>
                  ))}
                </select>
              </Field>
              <Field title="Shift">
                <select
                  className={control}
                  value={form.shift}
                  onChange={(event) => set({ shift: event.target.value })}
                  disabled={!canManage}
                >
                  {(selectedProgram?.allowedShifts ?? ["Morning"]).map((shift) => (
                    <option key={shift} value={shift}>{shift}</option>
                  ))}
                </select>
              </Field>
              <Field title="Application fee">
                <select
                  className={control}
                  value={form.applicationType}
                  onChange={(event) => set({ applicationType: event.target.value as AdmissionForm["applicationType"] })}
                  disabled={!canManage}
                >
                  <option value="Fee-based">Fee-based</option>
                  <option value="No-fee">No-fee</option>
                </select>
              </Field>
              <Field title="HSSC / 12th result">
                <select
                  className={control}
                  value={form.resultStatus}
                  onChange={(event) => set({ resultStatus: event.target.value as AdmissionForm["resultStatus"] })}
                  disabled={!canManage}
                >
                  <option value="Complete">Complete</option>
                  <option value="Awaiting 12th result">Awaiting result</option>
                </select>
              </Field>
              <Field title="Supporting document filenames">
                <input
                  className={`${control} file:mr-2 file:rounded-md file:border-0 file:bg-brand-soft file:px-2 file:py-1 file:text-xs file:font-semibold file:text-brand`}
                  type="file"
                  multiple
                  onChange={(event) => set({ documents: Array.from(event.target.files ?? []).map((file) => file.name) })}
                  disabled={!canManage}
                />
              </Field>
            </div>
            <p className="mt-2 text-xs text-ink/50">
              {form.documents.length
                ? `Selected: ${form.documents.join(", ")}. This workspace demo stores filenames only.`
                : "This workspace demo stores document filenames only, not file contents."}
            </p>
          </div>

          {form.resultStatus === "Awaiting 12th result" && (
            <p className="rounded-xl bg-brand-soft px-3.5 py-3 text-xs leading-5 text-ink/75">
              Keep this application provisional until the final result and eligibility are verified.
            </p>
          )}

          {notice && (
            <p role="status" className="rounded-xl bg-brand-soft px-3.5 py-3 text-sm text-brand">
              {notice}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-ink/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-xs leading-5 text-ink/55">
              Applicant registration remains separate from student, teacher, and administrator accounts.
            </p>
            <button
              type="submit"
              disabled={!canManage || !valid}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {manual ? "Save applicant" : "Submit application"}
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-ink/10 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <ClipboardCheck className="size-[18px]" />
              </span>
              <div>
                <h2 className="font-semibold text-ink">Admission workflow</h2>
                <p className="mt-1 text-xs leading-5 text-ink/55">
                  Follow each application from registration through enrollment.
                </p>
              </div>
            </div>
            <ol className="mt-5 space-y-4">
              {workflowSteps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">
                    {index + 1}
                  </span>
                  <span className="pt-0.5 text-xs leading-5 text-ink/70">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-brand-soft/60 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-brand">
              <CheckCircle2 className="size-4" />
              <h2 className="text-sm font-semibold">Fee and eligibility checks</h2>
            </div>
            <p className="mt-2 text-xs leading-5 text-ink/65">
              Fee-based applications create a Finance voucher. No-fee applications skip payment
              verification. Applicants awaiting HSSC results remain provisional.
            </p>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-4 text-xs leading-5 text-ink/55">
            <p className="font-semibold text-ink">Workspace scope</p>
            <p className="mt-1">
              Applicant registration is separate from the public online application and portal
              login flows.
            </p>
          </section>
        </aside>
      </section>

      <section className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-ink/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-semibold text-ink">Admission applications</h2>
            <p className="mt-1 text-xs text-ink/55">
              {shown.length} of {applications.length} records
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(220px,1fr)_180px]">
            <input
              className={control}
              placeholder="Search applicants"
              aria-label="Search applicants"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className={control}
              aria-label="Filter applications by status"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-ink/[0.025] text-[10px] font-bold uppercase tracking-[0.08em] text-ink/50">
              <tr>
                {["Applicant", "Programme", "Session", "Application type", "Result", "Fee", "Status", "Actions"].map((heading) => (
                  <th key={heading} className="px-3 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {shown.map((application) => (
                <tr key={application.id} className="align-top transition-colors hover:bg-ink/[0.02]">
                  <td className="px-3 py-3.5">
                    <p className="font-semibold text-ink">{application.applicantName}</p>
                    <p className="mt-1 text-xs text-ink/55">{application.email}</p>
                  </td>
                  <td className="px-3 py-3.5">
                    <p className="font-medium text-ink">{application.programCode}</p>
                    <p className="mt-1 text-xs text-ink/55">{application.shift}</p>
                  </td>
                  <td className="px-3 py-3.5 text-ink/70">{application.sessionId}</td>
                  <td className="px-3 py-3.5 text-ink/70">
                    {application.applicationType}
                    {application.manualEntry && <span className="mt-1 block text-xs text-ink/50">Staff-assisted</span>}
                  </td>
                  <td className="px-3 py-3.5 text-ink/70">{application.resultStatus}</td>
                  <td className="px-3 py-3.5 text-ink/70">{application.feeStatus}</td>
                  <td className="px-3 py-3.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyle(application.applicationStatus)}`}>
                      {application.applicationStatus}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="min-w-40 space-y-2">
                      <select
                        className={`${control} h-9 text-xs`}
                        aria-label={`Update status for ${application.applicantName}`}
                        disabled={!canManage}
                        value={application.applicationStatus}
                        onChange={(event) => updateApplicationStatus(application, event.target.value as AdmissionApplication["applicationStatus"])}
                      >
                        {statusOptions.map((status) => (
                          <option
                            key={status}
                            value={status}
                            disabled={
                              status === "Enrolled" &&
                              (application.resultStatus === "Awaiting 12th result" ||
                                (application.applicationType === "Fee-based" && application.feeStatus !== "Paid"))
                            }
                          >
                            {status}
                          </option>
                        ))}
                      </select>
                      {application.applicationType === "Fee-based" && application.feeStatus !== "Paid" && (
                        <Link to="/admin/finance/payments" className="block text-xs font-semibold text-brand hover:underline">
                          Review payment in Finance
                        </Link>
                      )}
                      {application.resultStatus === "Awaiting 12th result" && (
                        <button
                          type="button"
                          disabled={!canManage}
                          onClick={() => dispatch(updateApplication({ ...application, resultStatus: "Complete" }))}
                          className="block text-left text-xs font-semibold text-ink/60 hover:text-brand disabled:opacity-40"
                        >
                          Verify final result
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <p className="font-medium text-ink">No applications found</p>
                    <p className="mt-1 text-xs text-ink/55">Try a different search or status filter.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Metric({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: number;
  icon: typeof Users;
}) {
  return (
    <article className="rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-ink/60">{title}</p>
        <span className="grid size-9 place-items-center rounded-lg bg-brand-soft text-brand">
          <Icon className="size-[17px]" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums text-ink">{value}</p>
    </article>
  );
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className={label}>{title}</span>
      {children}
    </label>
  );
}
