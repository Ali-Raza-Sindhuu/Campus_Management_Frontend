import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { changeCurrentPassword } from "@/services/authService";
import { getApiErrorMessage } from "@/services/apiErrors";
import { notifications } from "@/shared/ui/notifications";

type PortalRole = "admin" | "teacher" | "student";
type PasswordForm = { currentPassword: string; newPassword: string; confirmPassword: string };
type PasswordStrength = "Weak" | "Medium" | "Strong";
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

export function ChangePasswordForm({
  role,
  onPasswordChanged,
  variant = "default",
}: {
  role: PortalRole;
  onPasswordChanged?: () => void;
  variant?: "default" | "profile";
}) {
  const [values, setValues] = useState<PasswordForm>(emptyForm);
  const mutation = useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) => changeCurrentPassword(role, input),
    onSuccess: () => {
      setValues(emptyForm);
      notifications.success(
        "Password changed successfully",
        "You remain signed in on this device; other sessions have been revoked.",
      );
      onPasswordChanged?.();
    },
    onError: (reason) => {
      notifications.error("Password change failed", getApiErrorMessage(reason, "Unable to change your password."));
    },
  });
  const isProfile = variant === "profile";
  const strength = passwordStrength(values.newPassword);
  const strengthClasses = {
    Weak: "bg-rose-500",
    Medium: "bg-amber-500",
    Strong: "bg-emerald-600",
  } satisfies Record<PasswordStrength, string>;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = passwordSchema.safeParse(values);
    if (!parsed.success) {
      notifications.warning("Check your password details", parsed.error.issues[0]?.message ?? "Check your password details.");
      return;
    }
    mutation.mutate({ currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword });
  }

  return (
    <section className={isProfile ? "rounded-2xl bg-white p-5 sm:p-7" : "rounded-2xl border border-slate-200 bg-white p-5"}>
      <div className={isProfile ? "grid gap-7 lg:grid-cols-[minmax(190px,.75fr)_minmax(0,1.25fr)] lg:gap-10" : ""}>
        <div>
          <h2 className={isProfile ? "text-lg font-semibold text-[#1C1A24]" : "font-semibold text-slate-900"}>Change password</h2>
          <p className={isProfile ? "mt-2 max-w-xs text-sm leading-6 text-[#716D78]" : "mt-1 text-sm text-slate-600"}>
            Use at least 6 characters, one uppercase letter, and one special character.
          </p>
        </div>
        <form noValidate onSubmit={submit} className={isProfile ? "space-y-4" : "mt-4 max-w-xl space-y-3"}>
          <PasswordField
            id="current-password"
            label="Current password"
            autoComplete="current-password"
            isProfile={isProfile}
            value={values.currentPassword}
            onChange={(currentPassword) => setValues({ ...values, currentPassword })}
          />
          <PasswordField
            id="new-password"
            label="New password"
            autoComplete="new-password"
            isProfile={isProfile}
            value={values.newPassword}
            onChange={(newPassword) => setValues({ ...values, newPassword })}
          />
          {isProfile ? (
            <div aria-label={`Password strength: ${strength}`} role="meter" aria-valuemin={1} aria-valuemax={3} aria-valuenow={strengthValue(strength)}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#716D78]">Password strength</span>
                <span className="font-semibold text-[#1C1A24]">{strength}</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
                {(["Weak", "Medium", "Strong"] as const).map((level, index) => (
                  <span
                    key={level}
                    className={`h-1.5 rounded-full ${strengthValue(strength) >= index + 1 ? strengthClasses[strength] : "bg-[#E7E2D8]"}`}
                  />
                ))}
              </div>
            </div>
          ) : null}
          <PasswordField
            id="confirm-new-password"
            label="Confirm new password"
            autoComplete="new-password"
            isProfile={isProfile}
            value={values.confirmPassword}
            onChange={(confirmPassword) => setValues({ ...values, confirmPassword })}
          />
          <button
            type="submit"
            disabled={mutation.isPending}
            className={isProfile
              ? "rounded-lg bg-[#5C1430] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#481026] disabled:opacity-50"
              : "rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"}
          >
            {mutation.isPending ? "Updating…" : "Change password"}
          </button>
        </form>
      </div>
    </section>
  );
}

function PasswordField({
  id,
  label,
  autoComplete,
  isProfile,
  value,
  onChange,
}: {
  id: string;
  label: string;
  autoComplete: string;
  isProfile: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className={isProfile ? "block !text-sm font-medium !text-[#1C1A24]" : "block text-sm font-medium"}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={`${isProfile ? `${fieldClass} border-[#E7E2D8]` : fieldClass} pr-10`}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8D8991] transition hover:text-[#5C1430] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538]"
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function passwordStrength(password: string): PasswordStrength {
  const score = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9\s]/.test(password),
  ].filter(Boolean).length;
  if (score >= 4) return "Strong";
  if (score >= 2) return "Medium";
  return "Weak";
}

function strengthValue(strength: PasswordStrength) {
  return strength === "Strong" ? 3 : strength === "Medium" ? 2 : 1;
}
