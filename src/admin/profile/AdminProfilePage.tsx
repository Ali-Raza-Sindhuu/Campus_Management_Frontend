import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { getApiErrorMessage } from "@/services/apiErrors";
import { ApiError } from "@/services/apiClient";
import { getCurrentAdmin, updateCurrentAdminProfile } from "@/services/authService";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least two characters.").max(150),
  phone: z.string().trim().max(30).refine((value) => !value || value.length >= 5, "Phone number must contain at least five characters."),
  avatarUrl: z.string().trim().max(500, "Avatar URL must be 500 characters or fewer."),
});
type ProfileForm = z.infer<typeof profileSchema>;
const fieldClass = "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";

export function AdminProfilePage() {
  const queryClient = useQueryClient();
  const account = useQuery({ queryKey: ["current-admin"], queryFn: getCurrentAdmin, retry: false });
  const [values, setValues] = useState<ProfileForm>({ name: "", phone: "", avatarUrl: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const user = account.data?.user;
    if (user) setValues({ name: user.name, phone: user.phone ?? "", avatarUrl: user.avatarUrl ?? "" });
  }, [account.data]);

  const update = useMutation({
    mutationFn: updateCurrentAdminProfile,
    onSuccess: async (data) => {
      setValues({ name: data.user.name, phone: data.user.phone ?? "", avatarUrl: data.user.avatarUrl ?? "" });
      setNotice("Profile updated.");
      setError("");
      await queryClient.invalidateQueries({ queryKey: ["current-admin"] });
    },
    onError: (reason) => {
      setError(reason instanceof ApiError && reason.status === 409
        ? "changed by someone else, reload"
        : getApiErrorMessage(reason, "Unable to update your profile."));
      if (reason instanceof ApiError && reason.status === 409) void queryClient.invalidateQueries({ queryKey: ["current-admin"] });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your profile details.");
      setNotice("");
      return;
    }
    const user = account.data?.user;
    if (!user) return;
    setError("");
    setNotice("");
    update.mutate({
      version: user.version,
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      avatarUrl: parsed.data.avatarUrl || null,
    });
  }

  if (account.isPending) return <p role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading account details…</p>;
  if (account.isError || !account.data) return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(account.error, "Unable to load your account.")}</div>;

  const { user, linkedRecords } = account.data;
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Account settings</p>
        <h1 className="mt-1 text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Update your contact details and avatar. Email and role are managed by the university.</p>
      </header>

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Profile details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Name
            <input className={`${fieldClass} mt-1`} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} maxLength={150} required />
          </label>
          <label className="text-sm font-medium">Phone
            <input className={`${fieldClass} mt-1`} value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} maxLength={30} />
          </label>
          <label className="text-sm font-medium">Avatar URL
            <input className={`${fieldClass} mt-1`} value={values.avatarUrl} onChange={(event) => setValues({ ...values, avatarUrl: event.target.value })} maxLength={500} />
          </label>
          <label className="text-sm font-medium">Email
            <input className={`${fieldClass} mt-1 bg-slate-50`} value={user.email ?? ""} readOnly aria-readonly="true" />
          </label>
          <label className="text-sm font-medium">Role
            <input className={`${fieldClass} mt-1 bg-slate-50`} value={user.role ?? ""} readOnly aria-readonly="true" />
          </label>
        </div>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
        <button type="submit" disabled={update.isPending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{update.isPending ? "Saving…" : "Save profile"}</button>
        <p className="text-xs text-slate-500">Administration record: {linkedRecords.administrationAccount?.staffNumber ?? "Not linked"} · Employee record: {linkedRecords.employee?.employeeNumber ?? "Not linked"}</p>
      </form>

      <ChangePasswordForm role="admin" />
    </div>
  );
}
