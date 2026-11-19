import { useEffect, useState } from "react";
import { Check, Landmark } from "lucide-react";
import { Button } from "@/apps/campus-erp/components/ui/button";
import { Input } from "@/apps/campus-erp/components/ui/input";
import { Textarea } from "@/apps/campus-erp/components/ui/textarea";
import { Field, Pick } from "../step1/common";
import { Notice, NoticeState, StatusToggle } from "./OrgShared";
import { Institution, updateInstitution } from "@/apps/campus-erp/store/institutionSlice";
import { useAppDispatch, useAppSelector, useReadOnly } from "@/apps/campus-erp/store";

export default function InstitutionPage() {
  const value = useAppSelector((s) => s.institution), [form, setForm] = useState<Institution>(value), [notice, setNotice] = useState<NoticeState>(null);
  const dispatch = useAppDispatch(), ro = useReadOnly();
  useEffect(() => setForm(value), [value]);
  const email = form.email.trim();
  const website = form.website.trim();
  const err = !form.name.trim() || !form.code.trim() || !email ? "Institution name, code and email are required."
    : !/^\S+@\S+\.\S+$/.test(email) ? "Enter a valid email address."
    : website && !/^https?:\/\//i.test(website) ? "Website must start with http:// or https://." : "";
  const save = () => {
    if (ro || err) return;
    const updated = { ...form, name: form.name.trim(), shortName: form.shortName.trim(), code: form.code.trim().toUpperCase(), email, website };
    dispatch(updateInstitution(updated));
    window.dispatchEvent(new CustomEvent("northbridge-institution-profile-updated"));
    document.title = `${updated.name} | University Admin`;
    setNotice({ kind: "ok", text: "Institution profile saved." });
  };
  return <div className="space-y-6"><div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/5"><div className="flex items-center gap-3 border-b border-ink/5 bg-gradient-to-br from-brand-soft to-white px-5 py-4"><div className="flex size-10 items-center justify-center rounded-2xl bg-brand text-white"><Landmark className="size-5" /></div><div><h3 className="font-semibold">Institution Profile</h3><p className="text-xs text-ink/60">Demo configuration for the university</p></div></div><div className="space-y-4 p-5"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field l="Institution Name *"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field l="Short Name"><Input value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} /></Field><Field l="Institution Code *"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field l="Institution Type"><Pick v={form.type} set={(type) => setForm({ ...form, type })} opts={["University", "College", "Institute"]} /></Field><Field l="Email *"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field><Field l="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field><Field l="Website"><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></Field><Field l="City"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field><Field l="Country"><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></Field><Field l="Status"><StatusToggle value={form.status} onChange={(status) => setForm({ ...form, status })} /></Field><div className="sm:col-span-2 lg:col-span-3"><Field l="Address"><Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field></div></div>{err && <p className="text-sm text-amber-700">{err}</p>}<div className="flex items-center gap-2"><Button disabled={ro || !!err} onClick={save}><Check className="mr-1 size-4" />Save Institution</Button><p className="ml-auto text-xs text-ink/50">Demo data is stored in this browser.</p></div></div></div><Notice notice={notice} /></div>;
}
