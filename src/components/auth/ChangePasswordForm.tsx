import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { changeCurrentPassword } from "@/services/authService";
import { getApiErrorMessage } from "@/services/apiErrors";

type PortalRole = "admin" | "teacher" | "student";
type PasswordForm = { currentPassword: string; newPassword: string; confirmPassword: string };
const emptyForm: PasswordForm = { currentPassword: "", newPassword: "", confirmPassword: "" };
const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string()
    .min(6, "Password must be at least 6 characters.")
    .regex(/[A-Z]/, "Include at least one uppercase letter.")
    .regex(/[^A-Za-z0-9\s]/, "Include at least one special character."),
  confirmPassword: z.string().min(1, "Confirm your new password."),
}).refine((value) => value.newPassword === value.confirmPassword, {
  path: ["confirmPassword"],
  message: "The new password and confirmation do not match.",
});
const fieldClass = "mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";

export function ChangePasswordForm({ role, onPasswordChanged }: { role: PortalRole; onPasswordChanged?: () => void }) {
  const [values, setValues] = useState<PasswordForm>(emptyForm);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) => changeCurrentPassword(role, input),
    onSuccess: () => {
      setValues(emptyForm);
      setError("");
      setNotice("Password changed. You remain signed in on this device; other sessions have been revoked.");
      onPasswordChanged?.();
    },
    onError: (reason) => {
      setNotice("");
      setError(getApiErrorMessage(reason, "Unable to change your password."));
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your password details.");
      return;
    }
    mutation.mutate({ currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="font-semibold text-slate-900">Change password</h2>
      <p className="mt-1 text-sm text-slate-600">Use at least 6 characters, one uppercase letter, and one special character.</p>
      <form onSubmit={submit} className="mt-4 max-w-xl space-y-3">
        <label className="block text-sm font-medium">Current password
          <input className={fieldClass} type="password" autoComplete="current-password" value={values.currentPassword} onChange={(event) => setValues({ ...values, currentPassword: event.target.value })} required />
        </label>
        <label className="block text-sm font-medium">New password
          <input className={fieldClass} type="password" autoComplete="new-password" value={values.newPassword} onChange={(event) => setValues({ ...values, newPassword: event.target.value })} required />
        </label>
        <label className="block text-sm font-medium">Confirm new password
          <input className={fieldClass} type="password" autoComplete="new-password" value={values.confirmPassword} onChange={(event) => setValues({ ...values, confirmPassword: event.target.value })} required />
        </label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
        <button type="submit" disabled={mutation.isPending} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{mutation.isPending ? "Updating…" : "Change password"}</button>
      </form>
    </section>
  );
}
