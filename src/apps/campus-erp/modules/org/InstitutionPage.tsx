import { useEffect, useState } from "react";
import { Check, Landmark } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Field, Pick } from "../step1/common";
import { Notice, NoticeState, StatusToggle } from "./OrgShared";
import { Institution, updateInstitution } from "@/apps/campus-erp/store/institutionSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";
import { getApiErrorMessage } from "@/services/apiErrors";
import { getInstitutionProfile, saveInstitutionProfile, type InstitutionProfileInput } from "@/services/academicStructureService";

const blankInstitution = (): Institution => ({
  name: "",
  shortName: "",
  code: "",
  type: "University",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  country: "",
  status: "Active",
});

export default function InstitutionPage() {
  const value = useAppSelector((s) => s.institution), [form, setForm] = useState<Institution>(value), [notice, setNotice] = useState<NoticeState>(null);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  const [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getInstitutionProfile()
      .then((profile) => {
        if (!active) return;
        if (!profile) {
          const empty = blankInstitution();
          setForm(empty);
          dispatch(updateInstitution(empty));
          return;
        }
        const institution: Institution = {
          name: profile.name,
          shortName: profile.shortName ?? "",
          code: profile.code,
          type: profile.institutionType === "UNIVERSITY" ? "University" : profile.institutionType === "COLLEGE" ? "College" : "Institute",
          email: profile.email,
          phone: profile.phone ?? "",
          website: profile.website ?? "",
          address: profile.address ?? "",
          city: profile.city ?? "",
          country: profile.country ?? "",
          status: profile.status === "ACTIVE" ? "Active" : "Inactive",
        };
        setForm(institution);
        dispatch(updateInstitution(institution));
      })
      .catch((requestError: unknown) => { if (active) setError(getApiErrorMessage(requestError, "Unable to load the institution profile.")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dispatch, retry]);
  const email = form.email.trim();
  const website = form.website.trim();
  const err = !form.name.trim() || !form.code.trim() || !email ? "Institution name, code and email are required."
    : !/^\S+@\S+\.\S+$/.test(email) ? "Enter a valid email address."
    : website && !/^https?:\/\//i.test(website) ? "Website must start with http:// or https://." : "";
  const save = async () => {
    if (ro || err) return;
    const updated = { ...form, name: form.name.trim(), shortName: form.shortName.trim(), code: form.code.trim().toUpperCase(), email, website };
    const body: InstitutionProfileInput = {
      name: updated.name,
      shortName: updated.shortName || null,
      code: updated.code,
      institutionType: updated.type === "University" ? "UNIVERSITY" : updated.type === "College" ? "COLLEGE" : "INSTITUTE",
      email: updated.email,
      phone: updated.phone || null,
      website: updated.website || null,
      address: updated.address || null,
      city: updated.city || null,
      country: updated.country || null,
      status: updated.status === "Active" ? "ACTIVE" : "INACTIVE",
    };
    setSaving(true);
    setError("");
    try {
      const saved = await saveInstitutionProfile(body);
      const next: Institution = { ...updated, status: saved.status === "ACTIVE" ? "Active" : "Inactive" };
      dispatch(updateInstitution(next));
      window.dispatchEvent(new CustomEvent("northbridge-institution-profile-updated"));
      document.title = `${next.name} | University Admin`;
      setNotice({ kind: "ok", text: "Institution profile saved to the backend." });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to save the institution profile."));
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <p role="status" className="rounded-2xl bg-white p-5 text-sm text-slate-600">Loading institution profile…</p>;
  if (error) return <section role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
    <p className="font-semibold">Unable to load the institution profile</p>
    <p className="mt-1">{error}</p>
    <button className="mt-3 rounded-lg bg-rose-700 px-3 py-2 font-semibold text-white" onClick={() => setRetry((value) => value + 1)}>Retry</button>
  </section>;
  return <div className="space-y-6"><div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4"><div className="flex size-10 items-center justify-center rounded-2xl bg-brand text-white"><Landmark className="size-5" /></div><div><h3 className="font-semibold">Institution Profile</h3><p className="text-xs text-ink/60">University profile from the backend</p></div></div><div className="space-y-4 p-5"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field l="Institution Name *"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field l="Short Name"><Input value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} /></Field><Field l="Institution Code *"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field l="Institution Type"><Pick v={form.type} set={(type) => setForm({ ...form, type })} opts={["University", "College", "Institute"]} /></Field><Field l="Email *"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field><Field l="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field><Field l="Website"><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></Field><Field l="City"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field><Field l="Country"><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field><Field l="Status"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field><div className="sm:col-span-2 lg:col-span-3"><Field l="Address"><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field></div></div>{err && <p className="text-sm text-amber-700">{err}</p>}{error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}<div className="flex items-center gap-2"><Button disabled={ro || !!err || saving} onClick={save}>{saving ? "Saving…" : <><Check className="mr-1 size-4" />Save Institution</>}</Button><p className="ml-auto text-xs text-ink/50">Changes save to the academic backend.</p></div></div></div><Notice notice={notice} /></div>;
}
