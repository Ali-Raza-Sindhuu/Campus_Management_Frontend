import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ApiError } from "@/services/apiClient";
import { getApiErrorMessage } from "@/services/apiErrors";
import {
  createProgrammeGradingAssignment,
  endProgrammeGradingAssignment,
  getAdmissionSessionsForAssignment,
  getGradingSystemsForAssignment,
  getGradingVersionsForAssignment,
  getProgrammeGradingAssignments,
} from "@/services/gradingAssignmentService";

const assignmentFormSchema = z.object({
  gradingSystemVersionId: z.string().regex(/^[1-9]\d*$/, "Select a published grading version.").transform(Number),
  admissionSessionId: z.union([
    z.literal(""),
    z.string().regex(/^[1-9]\d*$/, "Select a valid intake.").transform(Number),
  ]),
});
const reasonSchema = z.string().trim().max(2000, "Reason must be 2,000 characters or fewer.");
const fieldClass = "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";
const buttonClass = "rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50";

export function ProgrammeGradingAssignmentsPanel({ programId, programmeName }: { programId: number; programmeName: string }) {
  const queryClient = useQueryClient();
  const [systemId, setSystemId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [admissionSessionId, setAdmissionSessionId] = useState("");
  const [endingId, setEndingId] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const assignments = useQuery({
    queryKey: ["programme-grading-assignments", programId],
    queryFn: () => getProgrammeGradingAssignments(programId),
    retry: false,
  });
  const systems = useQuery({ queryKey: ["grading-systems"], queryFn: getGradingSystemsForAssignment, retry: false });
  const sessions = useQuery({ queryKey: ["admin-admission-sessions"], queryFn: getAdmissionSessionsForAssignment, retry: false });
  const versions = useQuery({
    queryKey: ["grading-assignment-versions", systemId],
    queryFn: () => getGradingVersionsForAssignment(Number(systemId)),
    enabled: Boolean(systemId),
    retry: false,
  });
  const publishedVersions = (versions.data ?? []).filter((version) => version.status === "PUBLISHED");

  const assign = useMutation({
    mutationFn: (input: { gradingSystemVersionId: number; admissionSessionId?: number }) =>
      createProgrammeGradingAssignment(programId, input),
    onSuccess: async () => {
      setError("");
      setNotice("Grading system assigned.");
      setVersionId("");
      await queryClient.invalidateQueries({ queryKey: ["programme-grading-assignments", programId] });
    },
    onError: (reason) => {
      setNotice("");
      setError(reason instanceof ApiError && reason.status === 409
        ? reason.apiMessage
        : getApiErrorMessage(reason, "Unable to assign this grading system."));
      if (reason instanceof ApiError && reason.status === 409) void assignments.refetch();
    },
  });

  const end = useMutation({
    mutationFn: ({ id, version, reason: endReason }: { id: number; version: number; reason: string }) =>
      endProgrammeGradingAssignment(id, { version, reason: endReason || undefined }),
    onSuccess: async () => {
      setError("");
      setNotice("Grading assignment ended.");
      setEndingId(null);
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["programme-grading-assignments", programId] });
    },
    onError: (reason) => {
      setNotice("");
      setError(reason instanceof ApiError && reason.status === 409
        ? reason.apiMessage
        : getApiErrorMessage(reason, "Unable to end this grading assignment."));
      if (reason instanceof ApiError && reason.status === 409) void assignments.refetch();
    },
  });

  function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const parsed = assignmentFormSchema.safeParse({ gradingSystemVersionId: versionId, admissionSessionId });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Choose a published grading version.");
      return;
    }
    const body = parsed.data.admissionSessionId === ""
      ? { gradingSystemVersionId: parsed.data.gradingSystemVersionId }
      : { gradingSystemVersionId: parsed.data.gradingSystemVersionId, admissionSessionId: parsed.data.admissionSessionId };
    assign.mutate(body);
  }

  function submitEnd(event: FormEvent<HTMLFormElement>, assignmentId: number, version: number) {
    event.preventDefault();
    const parsed = reasonSchema.safeParse(reason);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the end reason.");
      return;
    }
    if (!window.confirm("End this grading assignment? This action will free its programme/intake scope.")) return;
    setError("");
    setNotice("");
    end.mutate({ id: assignmentId, version, reason: parsed.data });
  }

  const requestError = assignments.isError
    ? getApiErrorMessage(assignments.error, "Unable to load grading assignments.")
    : systems.isError
      ? getApiErrorMessage(systems.error, "Unable to load grading systems.")
      : sessions.isError
        ? getApiErrorMessage(sessions.error, "Unable to load admission sessions.")
        : versions.isError
          ? getApiErrorMessage(versions.error, "Unable to load grading versions.")
          : "";

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <header>
        <h3 className="font-semibold text-slate-900">Assigned grading system</h3>
        <p className="text-sm text-slate-600">Assignments for {programmeName}; only published grading versions can be selected.</p>
      </header>

      {(assignments.isPending || systems.isPending || sessions.isPending) && <p role="status" className="text-sm text-slate-500">Loading grading assignments and options…</p>}
      {requestError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{requestError}</p>}
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

      <form onSubmit={submitAssignment} className="grid gap-3 rounded-xl border border-slate-200 p-4 md:grid-cols-4">
        <label className="text-sm font-medium">Grading system
          <select className={`${fieldClass} mt-1`} value={systemId} onChange={(event) => { setSystemId(event.target.value); setVersionId(""); }}>
            <option value="">Select a system</option>
            {(systems.data ?? []).map((system) => <option key={system.id} value={system.id}>{system.code} · {system.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Published version
          <select className={`${fieldClass} mt-1`} value={versionId} onChange={(event) => setVersionId(event.target.value)} disabled={!systemId || versions.isPending}>
            <option value="">Select a published version</option>
            {publishedVersions.map((version) => <option key={version.id} value={version.id}>v{version.versionNumber} · {version.effectiveFrom}</option>)}
          </select>
          {systemId && !versions.isPending && !versions.isError && publishedVersions.length === 0 && <span className="mt-1 block text-xs text-slate-500">No published versions are available.</span>}
        </label>
        <label className="text-sm font-medium">Assignment scope
          <select className={`${fieldClass} mt-1`} value={admissionSessionId} onChange={(event) => setAdmissionSessionId(event.target.value)}>
            <option value="">Programme-wide</option>
            {(sessions.data ?? []).map((session) => <option key={session.id} value={session.id}>{session.name} · {session.academicYear}</option>)}
          </select>
        </label>
        <div className="flex items-end"><button className={`${buttonClass} w-full`} disabled={assign.isPending || !publishedVersions.some((version) => String(version.id) === versionId)}>{assign.isPending ? "Assigning…" : "Assign grading system"}</button></div>
      </form>

      {assignments.isPending ? null : assignments.data?.length ? (
        <div className="space-y-3">
          {assignments.data.map((assignment) => (
            <article key={assignment.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{assignment.gradingSystemVersion.gradingSystem.code} · {assignment.gradingSystemVersion.gradingSystem.name} v{assignment.gradingSystemVersion.versionNumber}</p>
                  <p className="mt-1 text-xs text-slate-600">{assignment.admissionSession?.name ?? "Programme-wide"} · {assignment.endedAt ? `Ended ${new Date(assignment.endedAt).toLocaleDateString()}` : "Active"}</p>
                </div>
                {!assignment.endedAt && <button type="button" className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-700" onClick={() => { setEndingId(endingId === assignment.id ? null : assignment.id); setReason(""); setError(""); }}>End assignment</button>}
              </div>
              {endingId === assignment.id && (
                <form onSubmit={(event) => submitEnd(event, assignment.id, assignment.version)} className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
                  <label className="block text-sm font-medium">Reason (optional)
                    <textarea className="mt-1 min-h-20 w-full rounded-lg border border-slate-300 p-2 text-sm" maxLength={2000} value={reason} onChange={(event) => setReason(event.target.value)} />
                  </label>
                  <div className="flex justify-end gap-2"><button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={() => setEndingId(null)}>Keep assignment</button><button className="rounded-lg bg-rose-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={end.isPending}>{end.isPending ? "Ending…" : "Confirm end"}</button></div>
                </form>
              )}
              {assignment.history.length > 0 && <details className="mt-3"><summary className="cursor-pointer text-sm font-medium">Assignment history ({assignment.history.length})</summary><ol className="mt-2 space-y-2 border-l border-slate-200 pl-4 text-xs text-slate-600">{assignment.history.map((entry) => <li key={entry.id}><span className="font-semibold">{entry.action}</span> · v{entry.fromVersion ?? "—"} → v{entry.toVersion} · {new Date(entry.createdAt).toLocaleString()}{entry.reason && <p className="mt-1">{entry.reason}</p>}</li>)}</ol></details>}
            </article>
          ))}
        </div>
      ) : !assignments.isError && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">No grading assignments exist for this programme.</p>}
    </section>
  );
}
