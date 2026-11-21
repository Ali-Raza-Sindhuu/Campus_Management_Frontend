import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { getCurrentAdmin } from "@/services/authService";
import { localDataClient } from "@/services/localDataClient";
import { endpoints } from "@/services/endpoints";
import { getApiErrorMessage } from "@/services/apiErrors";
import { isDemoMode } from "@/lib/dataMode";

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-0";

export function AdminProfilePage() {
  const account = useQuery({ queryKey: ["current-admin"], queryFn: getCurrentAdmin, retry: false });
  const user = account.data?.user;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name ?? "");
    setEmail(user.email ?? "");
    setPhone(user.phone ?? "");
  }, [user]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!name.trim() || !email.trim()) {
      setError("Name and email are required.");
      return;
    }
    if (isDemoMode) {
      setError("Profile updates are not connected to a writable authentication API in demo mode.");
      return;
    }

    setBusy(true);
    try {
      await localDataClient.patch(endpoints.auth.adminProfile, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      setMessage("Profile update saved.");
      await account.refetch();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Unable to update your profile."));
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Complete all password fields.");
      return;
    }
    if (newPassword.length < 12) {
      setPasswordError("Use at least 12 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("Choose a password different from your current password.");
      return;
    }
    if (isDemoMode) {
      setPasswordError("Password changes require the real authentication backend. Demo mode cannot securely change or store passwords.");
      return;
    }

    setPasswordBusy(true);
    try {
      await localDataClient.post(endpoints.auth.adminChangePassword, {
        currentPassword,
        newPassword,
        passwordConfirmation: confirmPassword,
      });
      setPasswordMessage("Password change request completed.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (requestError) {
      setPasswordError(
        getApiErrorMessage(
          requestError,
          "Password change failed. Verify that the backend password-change endpoint is available.",
        ),
      );
    } finally {
      setPasswordBusy(false);
    }
  }

  const initials = (user?.name ?? "Admin")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const passwordFields = [
    { label: "Current password", value: currentPassword, set: setCurrentPassword },
    { label: "New password", value: newPassword, set: setNewPassword },
    { label: "Confirm new password", value: confirmPassword, set: setConfirmPassword },
  ];

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Account settings</p>
        <h1 className="mt-1 text-slate-900">My Profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your administrator details and account security.
        </p>
      </header>

      {account.isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading account details…
        </div>
      ) : account.error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {getApiErrorMessage(account.error, "Unable to load your account.")}
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="h-20 bg-gradient-to-r from-primary-hover via-primary to-primary-hover" />
            <div className="flex flex-col gap-3 px-5 pb-5 sm:flex-row sm:items-end">
              <div className="-mt-10 grid size-20 shrink-0 place-items-center rounded-2xl border-4 border-white bg-primary-soft text-xl font-bold text-primary">
                {initials}
              </div>
              <div className="min-w-0 pb-1">
                <h2 className="truncate text-slate-900">{user?.name ?? "Administrator"}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {user?.role ?? "Administrator"} · Account ID {user?.id ?? "—"}
                </p>
              </div>
              <span className="mb-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary">
                <ShieldCheck size={14} />
                Authenticated account
              </span>
            </div>
          </section>

          <div className="grid items-start gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <UserRound className="text-primary" size={19} />
                <h2>Personal information</h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Contact details associated with your administrator account.
              </p>
              <form className="mt-5 space-y-4" onSubmit={saveProfile}>
                <label className="block text-sm font-medium text-slate-700">
                  Full name
                  <input
                    className={inputClass}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    required
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Email address
                  <input
                    className={inputClass}
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Phone number
                  <input
                    className={inputClass}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    autoComplete="tel"
                  />
                </label>
                {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
                {message && <p role="status" className="text-sm text-primary">{message}</p>}
                <button
                  disabled={busy}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
                >
                  <Save size={16} />
                  {busy ? "Saving…" : "Save profile"}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <KeyRound className="text-primary" size={19} />
                <h2>Change password</h2>
              </div>
              <p className="mt-1 text-sm leading-5 text-slate-500">
                Confirm your current password before choosing a new one.
              </p>
              <form className="mt-5 space-y-4" onSubmit={updatePassword}>
                {passwordFields.map((field) => (
                  <label key={field.label} className="block text-sm font-medium text-slate-700">
                    {field.label}
                    <span className="relative mt-1.5 block">
                      <input
                        className={`${inputClass} pr-11`}
                        type={showPasswords ? "text" : "password"}
                        autoComplete="off"
                        value={field.value}
                        onChange={(event) => field.set(event.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords((visible) => !visible)}
                        aria-label={showPasswords ? "Hide entered passwords" : "Show entered passwords"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                      >
                        {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </span>
                  </label>
                ))}
                <p className="text-xs text-slate-500">
                  Use at least 12 characters and never reuse your password.
                </p>
                {passwordError && <p role="alert" className="text-sm text-rose-700">{passwordError}</p>}
                {passwordMessage && <p role="status" className="text-sm text-primary">{passwordMessage}</p>}
                <button
                  disabled={passwordBusy}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
                >
                  <KeyRound size={16} />
                  {passwordBusy ? "Updating…" : "Update password"}
                </button>
              </form>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
