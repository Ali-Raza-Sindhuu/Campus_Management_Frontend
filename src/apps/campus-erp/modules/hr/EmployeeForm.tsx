import { ReactNode, useState } from "react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/apps/campus-erp/components/ui/dialog";
import { Employee, FACULTY_DESIGNATIONS, EMP_TYPES, LOAD, OFFICES, OFFICIAL_DOMAIN, PAY_SCALES, STAFF_DESIGNATIONS, STATUSES, full, kindOf, nextEmpId, upsertPerson } from "@/apps/campus-erp/store/hrSlice";
import { useAppDispatch, useAppSelector } from "@/apps/campus-erp/store";
import { Field, Pick } from "../step1/common";

const PROVINCES = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Azad Jammu & Kashmir", "Gilgit-Baltistan"];
const fmtCnic = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 13); return [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join("-"); };
const fmtMob = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 11); return d.length > 4 ? d.slice(0, 4) + "-" + d.slice(4) : d; };
const addMonths = (iso: string, m: number) => { const d = new Date(iso); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };
const suggest = (n: string) => { const p = n.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/i, "").trim().toLowerCase().split(/\s+/); return p.length > 1 ? `${p[0]}.${p[p.length - 1]}@${OFFICIAL_DOMAIN}` : ""; };
const age = (iso: string) => (Date.now() - new Date(iso).getTime()) / 3.15576e10;
const Sec = ({ t, children }: { t: string; children: ReactNode }) => (<div className="col-span-2 mt-2 border-t border-ink/5 pt-3"><h4 className="mb-2 text-sm font-semibold">{t}</h4><div className="grid grid-cols-2 gap-3">{children}</div></div>);

export default function EmployeeForm({ init, isNew, onClose }: { init: Employee; isNew: boolean; onClose: () => void }) {
  const people = useAppSelector((s) => s.hr.people).map(full), depts = useAppSelector((s) => s.org.depts).filter((d) => d.status === "Active").map((d) => d.name);
  const dispatch = useAppDispatch();
  const [f, setF] = useState<Employee>(init), [same, setSame] = useState(init.address === init.permAddress), [autoMail, setAutoMail] = useState(isNew), [autoProb, setAutoProb] = useState(isNew);
  const faculty = f.kind === "Faculty", today = new Date().toISOString().slice(0, 10);
  const empId = isNew ? nextEmpId(people, (f.joiningDate || today).slice(0, 4)) : f.empId;
  const up = (p: Partial<Employee>) => setF((x) => {
    const n = { ...x, ...p };
    if (autoMail && "name" in p) n.email = suggest(n.name);
    if (autoProb && ("joiningDate" in p || "employmentType" in p)) n.probationEnd = n.employmentType.startsWith("Permanent") && n.joiningDate ? addMonths(n.joiningDate, 6) : "";
    if (same && "address" in p) n.permAddress = n.address;
    return n;
  });
  const setCategory = (c: string) => { const k = c === "Academic Faculty" ? "Faculty" : "Staff"; const d = k === "Faculty" ? FACULTY_DESIGNATIONS[3] : STAFF_DESIGNATIONS[0];
    up({ kind: k, designation: d, maxLoad: LOAD[d] ?? 0, dept: k === "Faculty" ? depts[0] ?? "" : OFFICES[0], payScale: k === "Faculty" ? "TTS" : "MTS" }); };
  const others = people.filter((p) => p.id !== f.id), reports = others.filter((p) => p.status !== "Terminated");
  const err = f.name.trim().length < 3 || !f.fatherName.trim() ? "Full name and father's / husband's name are required."
    : f.cnic.length !== 15 ? "Enter the 13-digit CNIC." : others.some((p) => p.cnic === f.cnic) ? "This CNIC already belongs to another employee."
    : !f.cnicExpiry || f.cnicExpiry <= today ? "CNIC expiry date must be in the future." : !f.dob || age(f.dob) < 21 || age(f.dob) > 70 ? "Age must be between 21 and 70 years."
    : !/^03\d\d-\d{7}$/.test(f.mobile) ? "Mobile must look like 03XX-XXXXXXX."
    : !f.email.endsWith("@" + OFFICIAL_DOMAIN) || f.email.length < OFFICIAL_DOMAIN.length + 4 ? `Official email must end with @${OFFICIAL_DOMAIN}.`
    : others.some((p) => p.email.toLowerCase() === f.email.toLowerCase()) ? "This official email is already in use."
    : f.personalEmail && !/^\S+@\S+\.\S+$/.test(f.personalEmail) ? "Enter a valid personal email or leave it empty."
    : !f.address.trim() || !f.permAddress.trim() ? "Current and permanent addresses are required."
    : !f.emergencyName.trim() || !/^03\d\d-\d{7}$/.test(f.emergencyMobile) ? "Emergency contact needs a name and a valid mobile."
    : !f.dept || !f.joiningDate ? "Department and joining date are required."
    : f.employmentType !== "Permanent / Regular" && (!f.contractEnd || f.contractEnd <= f.joiningDate) ? "Contract and visiting staff need an end date after the joining date."
    : f.probationEnd && f.probationEnd < f.joiningDate ? "Probation end cannot be before the joining date."
    : f.reportsTo === f.id ? "An employee cannot report to themselves."
    : !f.institution.trim() || !(f.passYear >= 1980 && f.passYear <= new Date().getFullYear() && (!f.dob || f.passYear >= +f.dob.slice(0, 4) + 18)) ? "Add the awarding institution and a realistic passing year."
    : faculty && !f.specialization.trim() ? "Specialization is required for faculty." : "";
  const save = () => { dispatch(upsertPerson({ ...f, id: isNew ? empId : f.id, empId, name: f.name.trim(), kind: kindOf(f.designation), maxLoad: faculty ? f.maxLoad : 0 })); onClose(); };
  const T = (k: keyof Employee, props: Record<string, unknown> = {}) => <Input value={String(f[k] ?? "")} onChange={(e) => up({ [k]: e.target.value } as Partial<Employee>)} {...props} />;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader><DialogTitle>{isNew ? "Hire / onboard employee" : "Edit employee"} · {empId}</DialogTitle></DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Sec t="1. Identity">
            <Field l="Full name">{T("name")}</Field><Field l="Father's / husband's name">{T("fatherName")}</Field>
            <Field l="CNIC"><Input placeholder="XXXXX-XXXXXXX-X" value={f.cnic} onChange={(e) => up({ cnic: fmtCnic(e.target.value) })} /></Field>
            <Field l="CNIC expiry date">{T("cnicExpiry", { type: "date" })}</Field>
            <Field l="Date of birth">{T("dob", { type: "date" })}</Field>
            <Field l="Gender"><Pick v={f.gender} set={(v) => up({ gender: v })} opts={["Male", "Female", "Other"]} /></Field>
            <Field l="Marital status"><Pick v={f.marital} set={(v) => up({ marital: v })} opts={["Single", "Married", "Widowed", "Divorced"]} /></Field>
            <Field l="Blood group"><Pick v={f.blood} set={(v) => up({ blood: v })} opts={["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]} /></Field>
            <Field l="Domicile province"><Pick v={f.domicile} set={(v) => up({ domicile: v })} opts={PROVINCES} /></Field>
          </Sec>
          <Sec t="2. Contact">
            <Field l="Mobile"><Input placeholder="03XX-XXXXXXX" value={f.mobile} onChange={(e) => up({ mobile: fmtMob(e.target.value) })} /></Field>
            <Field l="Official email"><Input value={f.email} onChange={(e) => { setAutoMail(false); up({ email: e.target.value.trim() }); }} /></Field>
            <Field l="Personal email (optional)">{T("personalEmail")}</Field><span />
            <Field l="Current address">{T("address")}</Field>
            <Field l="Permanent address"><Input disabled={same} value={f.permAddress} onChange={(e) => up({ permAddress: e.target.value })} />
              <label className="mt-1 flex items-center gap-2 text-xs"><input type="checkbox" checked={same} onChange={(e) => { setSame(e.target.checked); if (e.target.checked) up({ permAddress: f.address }); }} />Same as current address</label></Field>
            <Field l="Emergency contact name">{T("emergencyName")}</Field>
            <Field l="Relation"><Pick v={f.emergencyRelation} set={(v) => up({ emergencyRelation: v })} opts={["Father", "Mother", "Spouse", "Brother", "Sister", "Son / Daughter", "Other"]} /></Field>
            <Field l="Emergency mobile"><Input placeholder="03XX-XXXXXXX" value={f.emergencyMobile} onChange={(e) => up({ emergencyMobile: fmtMob(e.target.value) })} /></Field>
          </Sec>
          <Sec t="3. Employment">
            <Field l="Employee category"><Pick v={faculty ? "Academic Faculty" : "Administrative / Support Staff"} set={setCategory} opts={["Academic Faculty", "Administrative / Support Staff"]} /></Field>
            <Field l={faculty ? "Academic department" : "Department / office"}><Pick v={f.dept} set={(v) => up({ dept: v })} opts={faculty ? depts : [...OFFICES, ...depts]} /></Field>
            <Field l="Designation"><Pick v={f.designation} set={(v) => up({ designation: v, kind: kindOf(v), maxLoad: LOAD[v] ?? 0 })} opts={faculty ? FACULTY_DESIGNATIONS : STAFF_DESIGNATIONS} /></Field>
            <Field l="Employment type"><Pick v={f.employmentType} set={(v) => up({ employmentType: v, contractEnd: v === "Permanent / Regular" ? "" : f.contractEnd, payScale: v === "Permanent / Regular" ? (faculty ? "TTS" : "MTS") : "Fixed Pay" })} opts={EMP_TYPES} /></Field>
            <Field l="Joining date">{T("joiningDate", { type: "date" })}</Field>
            {f.employmentType === "Permanent / Regular" ? <Field l="Probation ends (default 6 months)"><Input type="date" value={f.probationEnd} onChange={(e) => { setAutoProb(false); up({ probationEnd: e.target.value }); }} /></Field>
              : <Field l="Contract / visiting end date">{T("contractEnd", { type: "date" })}</Field>}
            <Field l="Reports to"><Pick v={reports.find((p) => p.id === f.reportsTo) ? `${reports.find((p) => p.id === f.reportsTo)!.name} · ${reports.find((p) => p.id === f.reportsTo)!.designation}` : "None"}
              set={(v) => up({ reportsTo: reports.find((p) => `${p.name} · ${p.designation}` === v)?.id ?? "" })} opts={["None", ...reports.map((p) => `${p.name} · ${p.designation}`)]} /></Field>
            <Field l="Pay scale"><Pick v={f.payScale} set={(v) => up({ payScale: v })} opts={PAY_SCALES} /></Field>
            {faculty && <Field l="Maximum teaching load (Cr. Hrs)"><Input type="number" min={0} value={f.maxLoad} onChange={(e) => up({ maxLoad: +e.target.value })} /></Field>}
            <Field l="Status"><Pick v={f.status} set={(v) => up({ status: v })} opts={STATUSES} /></Field>
          </Sec>
          <Sec t="4. Qualification">
            <Field l="Highest qualification"><Pick v={f.qualification} set={(v) => up({ qualification: v })} opts={["PhD", "MS/MPhil", "BS/Masters"]} /></Field>
            <Field l={faculty ? "Specialization" : "Specialization (optional)"}>{T("specialization")}</Field>
            <Field l="Awarding institution">{T("institution")}</Field>
            <Field l="Passing year"><Input type="number" value={f.passYear} onChange={(e) => up({ passYear: +e.target.value })} /></Field>
            <Field l="HEC degree attestation"><Pick v={f.hec} set={(v) => up({ hec: v })} opts={["Attested", "Pending", "Not required"]} /></Field>
          </Sec>
          {faculty && (<Sec t="5. Academic profile (faculty)">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.supervisor} onChange={(e) => up({ supervisor: e.target.checked })} />HEC-approved PhD supervisor</label>
            <Field l="HEC-recognized publications"><Input type="number" min={0} value={f.publications} onChange={(e) => up({ publications: +e.target.value })} /></Field>
            <div className="col-span-2"><Field l="Research areas">{T("researchAreas")}</Field></div>
          </Sec>)}
          {err && <p className="col-span-2 rounded-2xl bg-amber-50 px-4 py-2 text-sm text-amber-700">{err}</p>}
          <Button className="col-span-2" disabled={!!err} onClick={save}>{isNew ? "Hire and add to directory" : "Save changes"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
