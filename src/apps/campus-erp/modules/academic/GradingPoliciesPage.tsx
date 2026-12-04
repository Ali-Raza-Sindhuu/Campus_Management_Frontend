import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ApiError, apiDataClient } from "@/services/apiClient";
import { endpoints } from "@/services/endpoints";
import { getApiErrorMessage } from "@/services/apiErrors";
import { GradingSchemeDefaults } from "@/modules/academic/assessment/GradingSchemeDefaults";

type Envelope<T> = { success: boolean; message: string; data: T };
type GradeScale = { id: number; grade: string; minimumPercentage: number | null; maximumPercentage: number | null; gradePoints: number | null; isPassing: boolean; displayOrder: number };
type GradingVersion = { id: number; gradingSystemId: number; versionNumber: number; status: string; effectiveFrom: string; calculationPrecision: number; gradeScales?: GradeScale[]; history?: Array<{ action: string; fromStatus?: string; toStatus?: string; createdAt?: string }> };
type GradingSystem = { id: number; code: string; name: string; calculationMethod: string; versions?: GradingVersion[] };
type PolicyVersion = { id: number; policyId: number; versionNumber: number; status: string; effectiveFrom: string; configuration: Record<string, unknown>; history?: Array<{ action: string; fromStatus?: string; toStatus?: string; createdAt?: string }> };
type Policy = { id: number; code: string; name: string; category: string; scope: string; versions?: PolicyVersion[] };

const systemSchema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(2), calculationMethod: z.enum(["GPA", "PERCENTAGE", "LETTER_GRADE", "PASS_FAIL"]) });
const gradingVersionSchema = z.object({ versionNumber: z.coerce.number().int().positive(), effectiveFrom: z.string().date() });
const scaleSchema = z.object({ grade: z.string().trim().min(1), minimumPercentage: z.coerce.number().min(0).max(100), maximumPercentage: z.coerce.number().min(0).max(100), gradePoints: z.coerce.number().min(0).max(100), isPassing: z.boolean() }).refine((value) => value.minimumPercentage <= value.maximumPercentage, "Minimum percentage cannot exceed maximum percentage.");
const policySchema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(2), category: z.enum(["ATTENDANCE", "COURSE_REGISTRATION", "COURSE_REPEAT", "ACADEMIC_PROBATION", "PROMOTION", "GRADUATION", "CREDIT_TRANSFER", "CREDIT_LIMIT", "OTHER"]), scope: z.string().trim().min(1) });
const policyVersionSchema = z.object({ versionNumber: z.coerce.number().int().positive(), effectiveFrom: z.string().date(), configuration: z.string().trim().min(2) });
const fieldClass = "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";
const buttonClass = "rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";

async function fetchData<T>(path: string) {
  const response = await apiDataClient.get<Envelope<T>>(path);
  return response.data.data;
}
async function postData<T>(path: string, body: unknown) {
  const response = await apiDataClient.post<Envelope<T>>(path, body);
  return response.data.data;
}
async function patchData<T>(path: string, body: unknown) {
  const response = await apiDataClient.patch<Envelope<T>>(path, body);
  return response.data.data;
}
async function deleteData(path: string) {
  await apiDataClient.delete(path);
}

function scaleRangeErrors(scales: GradeScale[]): string[] {
  if (!scales.length) return ["Add grade ranges covering 0% through 100% before submitting."];
  if (scales.some((scale) => scale.minimumPercentage == null || scale.maximumPercentage == null)) return ["Every grade must define both percentage boundaries."];
  const ordered = [...scales].sort((a, b) => Number(a.minimumPercentage) - Number(b.minimumPercentage));
  const errors: string[] = [];
  if (ordered[0].minimumPercentage !== 0) errors.push("Grade ranges must begin at 0%.");
  if (ordered[ordered.length - 1].maximumPercentage !== 100) errors.push("Grade ranges must end at 100%.");
  for (let index = 1; index < ordered.length; index += 1) {
    const previousMax = Number(ordered[index - 1].maximumPercentage);
    const currentMin = Number(ordered[index].minimumPercentage);
    if (currentMin <= previousMax) errors.push("Grade percentage ranges cannot overlap.");
    else if (Math.abs(currentMin - previousMax - 0.01) > 1e-8) errors.push("Grade percentage ranges cannot leave gaps.");
  }
  return [...new Set(errors)];
}

export default function GradingPoliciesPage() {
  const client = useQueryClient();
  const [tab, setTab] = useState<"grading" | "policies">("grading");
  const [systemId, setSystemId] = useState<number | "">("");
  const [gradingVersionId, setGradingVersionId] = useState<number | "">("");
  const [policyId, setPolicyId] = useState<number | "">("");
  const [policyVersionId, setPolicyVersionId] = useState<number | "">("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [systemForm, setSystemForm] = useState({ code: "", name: "", calculationMethod: "GPA" as const });
  const [versionForm, setVersionForm] = useState({ versionNumber: 1, effectiveFrom: "" });
  const [scaleForm, setScaleForm] = useState({ grade: "", minimumPercentage: 0, maximumPercentage: 0, gradePoints: 0, isPassing: true });
  const [scaleDraft, setScaleDraft] = useState<GradeScale[]>([]);
  const [policyForm, setPolicyForm] = useState({ code: "", name: "", category: "OTHER" as const, scope: "PROGRAMME" });
  const [policyVersionForm, setPolicyVersionForm] = useState({ versionNumber: 1, effectiveFrom: "", configuration: "{}" });
  const [repeatPolicyForm, setRepeatPolicyForm] = useState({ rule: "REPLACE" as "REPLACE" | "AVERAGE" | "COUNT_ALL", repeatEligible: true, maximumAttempts: 3 });

  const systems = useQuery({ queryKey: ["grading-systems"], queryFn: () => fetchData<GradingSystem[]>(endpoints.admin.gradingSystems) });
  const versions = useQuery({ queryKey: ["grading-versions", systemId], queryFn: () => fetchData<GradingVersion[]>(endpoints.admin.gradingSystemVersions(Number(systemId))), enabled: systemId !== "" });
  const selectedGradingVersion = useQuery({ queryKey: ["grading-version", gradingVersionId], queryFn: () => fetchData<GradingVersion>(endpoints.admin.gradingVersion(Number(gradingVersionId))), enabled: gradingVersionId !== "" });
  const policies = useQuery({ queryKey: ["academic-policies"], queryFn: () => fetchData<Policy[]>(endpoints.admin.policies) });
  const policyVersions = useQuery({ queryKey: ["policy-versions", policyId], queryFn: () => fetchData<PolicyVersion[]>(endpoints.admin.policyVersions(Number(policyId))), enabled: policyId !== "" });
  const selectedPolicyVersion = useQuery({ queryKey: ["policy-version", policyVersionId], queryFn: () => fetchData<PolicyVersion>(endpoints.admin.policyVersion(Number(policyVersionId))), enabled: policyVersionId !== "" });

  async function run(action: () => Promise<unknown>, message: string, keys: (string | number)[][]): Promise<boolean> {
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      keys.forEach((queryKey) => void client.invalidateQueries({ queryKey }));
      return true;
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 409
        ? "This record was changed by someone else. Reload and try again."
        : getApiErrorMessage(reason, "The request could not be completed."));
      return false;
    }
  }

  async function createSystem() {
    const parsed = systemSchema.safeParse(systemForm);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Invalid grading system.");
    await run(() => postData(endpoints.admin.gradingSystems, parsed.data), "Grading system created.", [["grading-systems"]]);
    setSystemForm({ ...systemForm, code: "", name: "" });
  }
  async function createGradingVersion() {
    const parsed = gradingVersionSchema.safeParse(versionForm);
    if (!parsed.success || systemId === "") return setError(parsed.success ? "Select a grading system." : parsed.error.issues[0]?.message ?? "Invalid grading version.");
    await run(() => postData(endpoints.admin.gradingSystemVersions(Number(systemId)), parsed.data), "Draft grading version created.", [["grading-versions", systemId]]);
    setVersionForm((value) => ({ ...value, versionNumber: value.versionNumber + 1 }));
  }
  async function addScale() {
    const parsed = scaleSchema.safeParse(scaleForm);
    if (!parsed.success || gradingVersionId === "") return setError(parsed.success ? "Select a grading version." : parsed.error.issues[0]?.message ?? "Invalid grade.");
    const current = selectedGradingVersion.data?.gradeScales ?? [];
    const candidate: GradeScale = { ...parsed.data, id: -(scaleDraft.length + 1), displayOrder: current.length + scaleDraft.length + 1 };
    if ([...current, ...scaleDraft].some((item) => item.grade === candidate.grade)) return setError("Grade labels must be unique within a version.");
    setScaleDraft((items) => [...items, candidate]);
    setError("");
    setScaleForm({ grade: "", minimumPercentage: 0, maximumPercentage: 0, gradePoints: 0, isPassing: true });
  }
  async function saveScaleDraft() {
    if (gradingVersionId === "") return;
    const current = selectedGradingVersion.data?.gradeScales ?? [];
    const errors = scaleRangeErrors([...current, ...scaleDraft]);
    if (errors.length) return setError(errors.join(" "));
    const saved = await run(async () => {
      for (const [index, scale] of scaleDraft.entries()) await postData(endpoints.admin.gradingScales(Number(gradingVersionId)), {
        grade: scale.grade,
        minimumPercentage: scale.minimumPercentage,
        maximumPercentage: scale.maximumPercentage,
        gradePoints: scale.gradePoints,
        isPassing: scale.isPassing,
        displayOrder: current.length + index + 1,
      });
    }, "Grade scale saved.", [["grading-version", gradingVersionId]]);
    if (saved) setScaleDraft([]);
  }
  async function deleteScale(scale: GradeScale) {
    if (!window.confirm(`Remove grade ${scale.grade}?`)) return;
    await run(() => deleteData(endpoints.admin.gradeScale(scale.id)), "Grade removed.", [["grading-version", gradingVersionId]]);
  }
  async function gradingWorkflow(action: "submit" | "approve" | "publish" | "archive") {
    if (gradingVersionId === "") return;
    const scales = selectedGradingVersion.data?.gradeScales ?? [];
    if (action === "submit" || action === "publish") {
      const errors = scaleRangeErrors(scales);
      if (errors.length) return setError(errors.join(" "));
    }
    const path = action === "submit" ? endpoints.admin.gradingSubmit(Number(gradingVersionId))
      : action === "approve" ? endpoints.admin.gradingApprove(Number(gradingVersionId))
        : action === "publish" ? endpoints.admin.gradingPublish(Number(gradingVersionId))
          : endpoints.admin.gradingArchive(Number(gradingVersionId));
    await run(() => postData(path, {}), `Grading version ${action}ed.`, [["grading-version", gradingVersionId], ["grading-versions", systemId]]);
  }

  async function createPolicy() {
    const parsed = policySchema.safeParse(policyForm);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Invalid policy.");
    await run(() => postData(endpoints.admin.policies, parsed.data), "Academic policy created.", [["academic-policies"]]);
    setPolicyForm({ ...policyForm, code: "", name: "" });
  }
  async function createPolicyVersion() {
    const parsed = policyVersionSchema.safeParse(policyVersionForm);
    if (!parsed.success || policyId === "") return setError(parsed.success ? "Select a policy." : parsed.error.issues[0]?.message ?? "Invalid policy version.");
    let configuration: Record<string, unknown>;
    try {
      const selectedPolicy = policies.data?.find((policy) => policy.id === policyId);
      const configurationText = selectedPolicy?.category === "COURSE_REPEAT"
        ? JSON.stringify(repeatPolicyForm)
        : parsed.data.configuration;
      const parsedJson: unknown = JSON.parse(configurationText);
      const configSchema = z.record(z.string(), z.unknown());
      const validatedConfig = configSchema.safeParse(parsedJson);
      if (!validatedConfig.success) throw new Error("Configuration must be a JSON object.");
      configuration = validatedConfig.data;
    } catch {
      return setError("Enter configuration as a valid JSON object.");
    }
    await run(() => postData(endpoints.admin.policyVersions(Number(policyId)), { versionNumber: parsed.data.versionNumber, effectiveFrom: parsed.data.effectiveFrom, configuration }), "Draft policy version created.", [["policy-versions", policyId]]);
    setPolicyVersionForm((value) => ({ ...value, versionNumber: value.versionNumber + 1 }));
  }
  async function policyWorkflow(action: "submit" | "approve" | "publish" | "archive") {
    if (policyVersionId === "") return;
    const path = action === "submit" ? endpoints.admin.policySubmit(Number(policyVersionId))
      : action === "approve" ? endpoints.admin.policyApprove(Number(policyVersionId))
        : action === "publish" ? endpoints.admin.policyPublish(Number(policyVersionId))
          : endpoints.admin.policyArchive(Number(policyVersionId));
    await run(() => postData(path, {}), `Policy version ${action}ed.`, [["policy-version", policyVersionId], ["policy-versions", policyId]]);
  }

  const gradingReadOnly = !["DRAFT", "REJECTED"].includes(selectedGradingVersion.data?.status ?? "");
  const policyStatus = selectedPolicyVersion.data?.status ?? "";
  const scaleValidationErrors = selectedGradingVersion.data
    ? scaleRangeErrors([...(selectedGradingVersion.data.gradeScales ?? []), ...scaleDraft])
    : [];

  return <div className="space-y-5">
    <header><h2 className="text-xl font-bold">Grading Systems &amp; Academic Policies</h2><p className="mt-1 text-sm text-slate-500">Versioned grading scales and policies are read from relational academic endpoints.</p></header>
    <nav className="flex gap-2"><button className={`${buttonClass} ${tab !== "grading" ? "bg-slate-500" : ""}`} onClick={() => setTab("grading")}>Grading systems</button><button className={`${buttonClass} ${tab !== "policies" ? "bg-slate-500" : ""}`} onClick={() => setTab("policies")}>Academic policies</button></nav>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    {tab === "grading" ? <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <section className="rounded-xl border bg-white p-4">
        <GradingSchemeDefaults />
      </section>
      <section className="rounded-xl border bg-white p-4">
        <h3 className="font-semibold">Grading systems</h3>
        <div className="mt-3 space-y-2"><input className={fieldClass} placeholder="System code" value={systemForm.code} onChange={(event) => setSystemForm({ ...systemForm, code: event.target.value })} /><input className={fieldClass} placeholder="System name" value={systemForm.name} onChange={(event) => setSystemForm({ ...systemForm, name: event.target.value })} /><select className={fieldClass} value={systemForm.calculationMethod} onChange={(event) => setSystemForm({ ...systemForm, calculationMethod: event.target.value as typeof systemForm.calculationMethod })}><option>GPA</option><option>PERCENTAGE</option><option>LETTER_GRADE</option><option>PASS_FAIL</option></select><button className={`${buttonClass} w-full`} onClick={() => void createSystem()}>Create grading system</button></div>
        {systems.isPending ? <p className="mt-4 text-sm text-slate-500">Loading grading systems…</p> : systems.isError ? <p role="alert" className="mt-3 text-sm text-rose-700">{getApiErrorMessage(systems.error, "Unable to load grading systems.")}</p> : systems.data?.length ? systems.data.map((system) => <button key={system.id} onClick={() => { setSystemId(system.id); setGradingVersionId(""); }} className={`mt-2 block w-full rounded-lg border p-3 text-left text-sm ${systemId === system.id ? "border-blue-500 bg-blue-50" : ""}`}><strong>{system.code}</strong> · {system.name}</button>) : <p className="mt-3 text-sm text-slate-500">No grading systems available.</p>}
      </section>
      <section className="space-y-4 rounded-xl border bg-white p-4">
        <h3 className="font-semibold">Grading versions</h3>
        {systemId === "" ? <p className="text-sm text-slate-500">Select a grading system to manage versions.</p> : <>
          <div className="grid gap-2 sm:grid-cols-3"><input className={fieldClass} type="number" min="1" value={versionForm.versionNumber} onChange={(event) => setVersionForm({ ...versionForm, versionNumber: Number(event.target.value) })} /><input className={fieldClass} type="date" value={versionForm.effectiveFrom} onChange={(event) => setVersionForm({ ...versionForm, effectiveFrom: event.target.value })} /><button className={buttonClass} onClick={() => void createGradingVersion()}>Create draft</button></div>
          {versions.data?.map((version) => <button key={version.id} onClick={() => setGradingVersionId(version.id)} className={`block w-full rounded-lg border p-3 text-left text-sm ${gradingVersionId === version.id ? "border-blue-500 bg-blue-50" : ""}`}>v{version.versionNumber} · {version.status} · {version.effectiveFrom}</button>)}
          {versions.data?.length === 0 && <p className="text-sm text-slate-500">No grading versions.</p>}
        </>}
        {gradingVersionId !== "" && selectedGradingVersion.data && <>
          {gradingReadOnly && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This grading version is read-only.</p>}
          <div className="flex flex-wrap gap-2">
            {selectedGradingVersion.data.status === "DRAFT" && <button className={buttonClass} onClick={() => void gradingWorkflow("submit")}>Submit for review</button>}
            {selectedGradingVersion.data.status === "PENDING_REVIEW" && <button className={buttonClass} onClick={() => void gradingWorkflow("approve")}>Approve</button>}
            {selectedGradingVersion.data.status === "APPROVED" && <button className={buttonClass} onClick={() => void gradingWorkflow("publish")}>Publish</button>}
            {["PUBLISHED", "SUPERSEDED"].includes(selectedGradingVersion.data.status) && <button className={buttonClass} onClick={() => void gradingWorkflow("archive")}>Archive</button>}
          </div>
          <p className="text-xs text-slate-500">Scale validation requires ranges to cover 0–100% without overlap or gaps. Adjacent ranges use 0.01 percentage-point precision.</p>
          {scaleRangeErrors(selectedGradingVersion.data.gradeScales ?? []).length > 0 && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{scaleRangeErrors(selectedGradingVersion.data.gradeScales ?? []).join(" ")}</p>}
          {!gradingReadOnly && <div className="grid gap-2 sm:grid-cols-5"><input className={fieldClass} placeholder="Grade" value={scaleForm.grade} onChange={(event) => setScaleForm({ ...scaleForm, grade: event.target.value })} /><input className={fieldClass} type="number" min="0" max="100" step="0.01" value={scaleForm.minimumPercentage} onChange={(event) => setScaleForm({ ...scaleForm, minimumPercentage: Number(event.target.value) })} aria-label="Minimum percentage" /><input className={fieldClass} type="number" min="0" max="100" step="0.01" value={scaleForm.maximumPercentage} onChange={(event) => setScaleForm({ ...scaleForm, maximumPercentage: Number(event.target.value) })} aria-label="Maximum percentage" /><input className={fieldClass} type="number" min="0" step="0.01" value={scaleForm.gradePoints} onChange={(event) => setScaleForm({ ...scaleForm, gradePoints: Number(event.target.value) })} aria-label="Grade points" /><button className={buttonClass} onClick={() => void addScale()}>Add grade</button></div>}
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="p-2">Grade</th><th className="p-2">Min %</th><th className="p-2">Max %</th><th className="p-2">Points</th><th className="p-2">Passing</th><th /></tr></thead><tbody>{(selectedGradingVersion.data.gradeScales ?? []).map((scale) => <tr key={scale.id} className="border-b"><td className="p-2">{scale.grade}</td><td className="p-2">{scale.minimumPercentage}</td><td className="p-2">{scale.maximumPercentage}</td><td className="p-2">{scale.gradePoints}</td><td className="p-2">{scale.isPassing ? "Yes" : "No"}</td><td className="p-2">{!gradingReadOnly && <button className="text-rose-700" onClick={() => void deleteScale(scale)}>Remove</button>}</td></tr>)}</tbody></table></div>
          {scaleDraft.length > 0 && <div className="space-y-2 rounded-lg border border-blue-100 bg-blue-50 p-3"><p className="text-sm font-semibold">Unsaved grade ranges</p>{scaleDraft.map((scale) => <p key={scale.id} className="text-xs">{scale.grade}: {scale.minimumPercentage}%–{scale.maximumPercentage}% ({scale.gradePoints} points)</p>)}{scaleValidationErrors.length > 0 && <p role="alert" className="text-sm text-rose-700">{scaleValidationErrors.join(" ")}</p>}<button className={buttonClass} disabled={scaleValidationErrors.length > 0} onClick={() => void saveScaleDraft()}>Save validated grade scale</button></div>}
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Programme grading assignments are managed separately from this editor.</p>
          {selectedGradingVersion.data.history?.length ? <details><summary className="cursor-pointer text-sm font-semibold">Version history</summary><ul className="mt-2 space-y-1 text-xs">{selectedGradingVersion.data.history.map((item, index) => <li key={`${item.action}-${index}`}>{item.action}: {item.fromStatus ?? "—"} → {item.toStatus ?? "—"}</li>)}</ul></details> : null}
        </>}
      </section>
    </div> : <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <section className="space-y-4 rounded-xl border bg-white p-4">
        <h3 className="font-semibold">Academic policies</h3>
        <div className="grid gap-2 sm:grid-cols-2"><input className={fieldClass} placeholder="Policy code" value={policyForm.code} onChange={(event) => setPolicyForm({ ...policyForm, code: event.target.value })} /><input className={fieldClass} placeholder="Policy name" value={policyForm.name} onChange={(event) => setPolicyForm({ ...policyForm, name: event.target.value })} /><select className={fieldClass} value={policyForm.category} onChange={(event) => setPolicyForm({ ...policyForm, category: event.target.value as typeof policyForm.category })}>{["ATTENDANCE", "COURSE_REGISTRATION", "COURSE_REPEAT", "ACADEMIC_PROBATION", "PROMOTION", "GRADUATION", "CREDIT_TRANSFER", "CREDIT_LIMIT", "OTHER"].map((item) => <option key={item}>{item}</option>)}</select><input className={fieldClass} value={policyForm.scope} onChange={(event) => setPolicyForm({ ...policyForm, scope: event.target.value })} aria-label="Policy scope" /><button className={`${buttonClass} sm:col-span-2`} onClick={() => void createPolicy()}>Create policy</button></div>
        {policies.isPending ? <p className="text-sm text-slate-500">Loading academic policies…</p> : policies.isError ? <p role="alert" className="text-sm text-rose-700">{getApiErrorMessage(policies.error, "Unable to load academic policies.")}</p> : policies.data?.length ? policies.data.map((policy) => <button key={policy.id} onClick={() => { setPolicyId(policy.id); setPolicyVersionId(""); }} className={`block w-full rounded-lg border p-3 text-left text-sm ${policyId === policy.id ? "border-blue-500 bg-blue-50" : ""}`}><strong>{policy.code}</strong> · {policy.name} <span className="block text-xs text-slate-500">{policy.category} · {policy.scope}</span></button>) : <p className="text-sm text-slate-500">No policies available.</p>}
      </section>
      <section className="space-y-4 rounded-xl border bg-white p-4">
        <h3 className="font-semibold">Policy versions &amp; history</h3>
        {policyId === "" ? <p className="text-sm text-slate-500">Select a policy to view its versions.</p> : <>
          <div className="grid gap-2 sm:grid-cols-3"><input className={fieldClass} type="number" min="1" value={policyVersionForm.versionNumber} onChange={(event) => setPolicyVersionForm({ ...policyVersionForm, versionNumber: Number(event.target.value) })} aria-label="Policy version number" /><input className={fieldClass} type="date" value={policyVersionForm.effectiveFrom} onChange={(event) => setPolicyVersionForm({ ...policyVersionForm, effectiveFrom: event.target.value })} aria-label="Policy effective from" /><button className={buttonClass} onClick={() => void createPolicyVersion()}>Create draft</button><textarea className={`${fieldClass} min-h-24 sm:col-span-3`} value={policyVersionForm.configuration} onChange={(event) => setPolicyVersionForm({ ...policyVersionForm, configuration: event.target.value })} aria-label="Policy configuration JSON" /></div>
          {policies.data?.find((policy) => policy.id === policyId)?.category === "COURSE_REPEAT" && <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2"><h4 className="font-semibold sm:col-span-2">Repeat &amp; improvement rule</h4><label className="text-sm">Repeated course calculation<select aria-label="Repeat calculation rule" className={fieldClass} value={repeatPolicyForm.rule} onChange={(event) => setRepeatPolicyForm({ ...repeatPolicyForm, rule: event.target.value as typeof repeatPolicyForm.rule })}><option value="REPLACE">Replace previous attempt</option><option value="AVERAGE">Average attempts</option><option value="COUNT_ALL">Count all attempts</option></select></label><label className="text-sm">Maximum attempts<input aria-label="Maximum repeat attempts" className={fieldClass} type="number" min="1" max="20" value={repeatPolicyForm.maximumAttempts} onChange={(event) => setRepeatPolicyForm({ ...repeatPolicyForm, maximumAttempts: Number(event.target.value) })} /></label><p className="text-xs text-slate-500 sm:col-span-2">These settings are saved as the new version configuration.</p></div>}
          {policyVersions.data?.map((version) => <button key={version.id} onClick={() => setPolicyVersionId(version.id)} className={`block w-full rounded-lg border p-3 text-left text-sm ${policyVersionId === version.id ? "border-blue-500 bg-blue-50" : ""}`}>v{version.versionNumber} · {version.status} · {version.effectiveFrom}</button>)}
          {policyVersions.data?.length === 0 && <p className="text-sm text-slate-500">No policy versions.</p>}
        </>}
        {policyVersionId !== "" && selectedPolicyVersion.data && <>
          <div className="flex flex-wrap gap-2">
            {policyStatus === "DRAFT" && <button className={buttonClass} onClick={() => void policyWorkflow("submit")}>Submit for review</button>}
            {policyStatus === "PENDING_REVIEW" && <button className={buttonClass} onClick={() => void policyWorkflow("approve")}>Approve</button>}
            {policyStatus === "APPROVED" && <button className={buttonClass} onClick={() => void policyWorkflow("publish")}>Publish</button>}
            {["PUBLISHED", "SUPERSEDED"].includes(policyStatus) && <button className={buttonClass} onClick={() => void policyWorkflow("archive")}>Archive</button>}
          </div>
          <pre className="overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{JSON.stringify(selectedPolicyVersion.data.configuration, null, 2)}</pre>
          {selectedPolicyVersion.data.history?.length ? <ul className="space-y-1 text-xs">{selectedPolicyVersion.data.history.map((item, index) => <li key={`${item.action}-${index}`}>{item.action}: {item.fromStatus ?? "—"} → {item.toStatus ?? "—"}</li>)}</ul> : <p className="text-xs text-slate-500">No version history records.</p>}
        </>}
      </section>
    </div>}
  </div>;
}
