import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  AtSign,
  Camera,
  CircleUserRound,
  Mail,
  Phone,
  Save,
  UserRound,
} from "lucide-react";
import { getApiErrorMessage } from "@/services/apiErrors";
import { ApiError } from "@/services/apiClient";
import {
  getCurrentAdmin,
  getCurrentAdminAvatar,
  updateCurrentAdminProfile,
  uploadCurrentAdminAvatar,
} from "@/services/authService";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { notifications } from "@/shared/ui/notifications";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least two characters.").max(150),
  username: z.string().trim().min(3, "Username must contain at least three characters.").max(64)
    .regex(/^[A-Za-z0-9._-]+$/, "Use only letters, numbers, dots, underscores, and hyphens for your username."),
  email: z.string().trim().email("Enter a valid email address.").max(190).transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(30).refine((value) => !value || value.length >= 5, "Phone number must contain at least five characters."),
});
type ProfileForm = z.infer<typeof profileSchema>;
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

const fieldClass =
  "h-11 w-full rounded-xl border border-[#E7E2D8] bg-white pl-11 pr-3 text-sm text-[#1C1A24] outline-none transition placeholder:text-[#A5A1A7] focus:border-[#8A1538] focus:ring-4 focus:ring-[#8A1538]/10";
const labelClass = "mb-2 block !text-[13px] font-semibold !text-[#45414B]";

export function AdminProfilePage() {
  const queryClient = useQueryClient();
  const account = useQuery({ queryKey: ["current-admin"], queryFn: getCurrentAdmin, retry: false });
  const [values, setValues] = useState<ProfileForm>({ name: "", username: "", email: "", phone: "" });
  const [tab, setTab] = useState<"profile" | "security">("profile");
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const user = account.data?.user;
    if (user) {
      const username = account.data?.linkedRecords.administrationAccount?.username
        || account.data?.linkedRecords.administrationAccount?.staffNumber
        || user.email?.split("@")[0]
        || `user-${user.id}`;
      setValues({ name: user.name, username, email: user.email ?? "", phone: user.phone ?? "" });
    }
  }, [account.data]);

  useEffect(() => {
    setAvatarLoadFailed(false);
    setAvatarSrc(null);
    const storedAvatar = account.data?.user.avatarUrl;
    if (!storedAvatar) return;

    let active = true;
    let objectUrl: string | null = null;
    const loadAvatar = storedAvatar.startsWith("private-avatar:")
      ? getCurrentAdminAvatar().then((blob) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(blob);
          setAvatarSrc(objectUrl);
        })
      : Promise.resolve().then(() => {
          if (active) setAvatarSrc(storedAvatar);
        });

    void loadAvatar.catch((reason: unknown) => {
      if (!active) return;
      setAvatarLoadFailed(true);
      notifications.error("Could not load profile photo", getApiErrorMessage(reason, "Unable to load your profile photo."));
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [account.data?.user.avatarUrl]);

  const update = useMutation({
    mutationFn: updateCurrentAdminProfile,
    onSuccess: async (data, input) => {
      setValues({ name: data.user.name, username: input.username ?? "", email: data.user.email ?? input.email ?? "", phone: data.user.phone ?? "" });
      notifications.success("Profile updated", "Your profile details were saved successfully.");
      await queryClient.invalidateQueries({ queryKey: ["current-admin"] });
    },
    onError: (reason) => {
      const message = reason instanceof ApiError && reason.status === 409
        ? "Your profile changed elsewhere. Reload the page before saving again."
        : getApiErrorMessage(reason, "Unable to update your profile.");
      notifications.error("Unable to update profile", message);
      if (reason instanceof ApiError && reason.status === 409) void queryClient.invalidateQueries({ queryKey: ["current-admin"] });
    },
  });

  const avatarUpload = useMutation({
    mutationFn: ({ file, version }: { file: File; version: number }) => uploadCurrentAdminAvatar(file, version),
    onSuccess: (user) => {
      queryClient.setQueryData<typeof account.data>(["current-admin"], (current) => current ? { ...current, user } : current);
      setAvatarLoadFailed(false);
      notifications.success("Profile photo updated", "Your profile photo was uploaded successfully.");
    },
    onError: (reason) => {
      notifications.error("Unable to upload profile photo", getApiErrorMessage(reason, "Unable to upload your profile photo."));
    },
  });

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!AVATAR_TYPES.includes(file.type)) {
      notifications.warning("Unsupported profile photo", "Choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      notifications.warning("Profile photo is too large", "Profile photos must be 2 MB or smaller.");
      return;
    }

    const user = account.data?.user;
    if (!user) return;
    avatarUpload.mutate({ file, version: user.version });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = profileSchema.safeParse(values);
    if (!parsed.success) {
      notifications.warning("Check your profile details", parsed.error.issues[0]?.message ?? "Check your profile details.");
      return;
    }
    const user = account.data?.user;
    if (!user) return;
    update.mutate({
      version: user.version,
      name: parsed.data.name,
      username: parsed.data.username,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
    });
  }

  if (account.isPending) {
    return <p role="status" className="rounded-xl border border-[#E7E2D8] bg-white p-6 text-sm text-[#716D78]">Loading account details…</p>;
  }
  if (account.isError || !account.data) {
    return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{getApiErrorMessage(account.error, "Unable to load your account.")}</div>;
  }

  const { user, linkedRecords } = account.data;
  const initials = user.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const username = values.username || linkedRecords.administrationAccount?.username || linkedRecords.administrationAccount?.staffNumber || user.email?.split("@")[0] || `user-${user.id}`;
  const rawStatus = linkedRecords.administrationAccount?.accountStatus ?? linkedRecords.employee?.status ?? "ACTIVE";
  const isActive = ["ACTIVE", "ENABLED", "CURRENT"].includes(rawStatus.toUpperCase());
  const statusLabel = formatLabel(rawStatus);
  const roleLabel = formatLabel(user.role ?? "Administrator");
  const memberSince = formatMemberSince(user.createdAt);

  return (
    <div className="-m-3 min-h-full bg-page px-4 py-6 sm:-m-6 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-[24px] border border-[#E7E2D8] bg-white shadow-[0_16px_48px_-30px_rgba(28,26,36,.38)]">
        <header className="relative h-[164px] overflow-hidden bg-gradient-to-r from-[#2A1626] via-[#5C1430] to-[#8A1538] px-7 py-6 sm:px-10">
          <div aria-hidden="true" className="absolute -right-10 -top-32 size-72 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -right-2 -top-24 size-56 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -bottom-40 left-[43%] size-72 rounded-full border border-white/10" />
          <div className="relative flex h-full items-start">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/65">NorthBridge University</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight !text-white sm:text-3xl">Account profile</h1>
              <p className="mt-1 text-sm text-white/75">Manage your personal information and security.</p>
            </div>
          </div>
        </header>

        <div className="relative px-5 pb-5 sm:px-10">
          <div className="absolute -top-[52px] left-5 size-[104px] sm:left-10">
            <div className="grid size-full place-items-center overflow-hidden rounded-full border-[5px] border-white bg-page text-2xl font-bold tracking-wide text-[#5C1430] shadow-md">
              {avatarSrc && !avatarLoadFailed ? (
                <img
                  src={avatarSrc}
                  alt={`${user.name}'s profile photo`}
                  className="size-full object-cover"
                  onError={() => setAvatarLoadFailed(true)}
                />
              ) : (
                initials || <CircleUserRound className="size-10" aria-hidden="true" />
              )}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label="Upload profile image"
              className="sr-only"
              onChange={chooseAvatar}
            />
            <button
              type="button"
              aria-label="Upload profile photo"
              title="Upload profile photo"
              disabled={avatarUpload.isPending || update.isPending}
              onClick={() => avatarInputRef.current?.click()}
              className="absolute bottom-1 right-0 grid size-8 place-items-center rounded-full border-2 border-white bg-[#5C1430] text-white shadow-md transition hover:bg-[#481026] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538] disabled:cursor-wait disabled:opacity-70"
            >
              {avatarUpload.isPending ? (
                <span className="size-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
              ) : (
                <Camera className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="min-h-[82px] pl-[118px] pt-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 className="text-xl font-bold tracking-tight text-[#1C1A24]">{user.name}</h2>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${isActive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                <span className={`size-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-amber-500"}`} />
                {statusLabel}
              </span>
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#716D78] sm:text-sm">
              <span className="font-medium text-[#5C1430]">@{username}</span>
              <span aria-hidden="true">·</span>
              <span>{roleLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Member since {memberSince}</span>
            </p>
          </div>
        </div>

        <div className="border-b border-[#E7E2D8] px-5 sm:px-10">
          <div role="tablist" aria-label="Profile settings" className="flex gap-2">
            <button
              id="profile-details-tab"
              type="button"
              role="tab"
              aria-selected={tab === "profile"}
              aria-controls="profile-details-panel"
              onClick={() => setTab("profile")}
              className={`mb-3 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === "profile" ? "bg-[#5C1430] text-white shadow-sm" : "text-[#716D78] hover:bg-page hover:text-[#1C1A24]"}`}
            >
              Profile details
            </button>
            <button
              id="security-tab"
              type="button"
              role="tab"
              aria-selected={tab === "security"}
              aria-controls="security-panel"
              onClick={() => setTab("security")}
              className={`mb-3 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === "security" ? "bg-[#5C1430] text-white shadow-sm" : "text-[#716D78] hover:bg-page hover:text-[#1C1A24]"}`}
            >
              Security
            </button>
          </div>
        </div>

        <div className="grid">
          <section
            id="profile-details-panel"
            role="tabpanel"
            aria-labelledby="profile-details-tab"
            aria-hidden={tab !== "profile"}
            className={`col-start-1 row-start-1 px-5 py-7 transition-opacity duration-200 ease-out sm:px-10 sm:py-9 ${tab === "profile" ? "visible opacity-100" : "invisible pointer-events-none opacity-0"}`}
          >
            <form noValidate onSubmit={submit} className="space-y-7">
              <ProfileSection title="Personal information" description="Your name and account identifier.">
                <ProfileField label="Name" htmlFor="admin-profile-name" icon={UserRound}>
                  <input
                    id="admin-profile-name"
                    className={fieldClass}
                    value={values.name}
                    onChange={(event) => setValues({ ...values, name: event.target.value })}
                    maxLength={150}
                    required
                  />
                </ProfileField>
                <ProfileField label="Username" htmlFor="admin-profile-username" icon={AtSign}>
                  <input
                    id="admin-profile-username"
                    className={fieldClass}
                    value={values.username}
                    onChange={(event) => setValues({ ...values, username: event.target.value })}
                    maxLength={64}
                    autoComplete="username"
                    required
                  />
                </ProfileField>
              </ProfileSection>

              <ProfileSection title="Contact information" description="Your registered contact details." divided>
                <ProfileField label="Phone" htmlFor="admin-profile-phone" icon={Phone}>
                  <input
                    id="admin-profile-phone"
                    className={fieldClass}
                    value={values.phone}
                    onChange={(event) => setValues({ ...values, phone: event.target.value })}
                    maxLength={30}
                    autoComplete="tel"
                  />
                </ProfileField>
                <ProfileField label="Email" htmlFor="admin-profile-email" icon={Mail}>
                  <input
                    id="admin-profile-email"
                    className={fieldClass}
                    type="email"
                    value={values.email}
                    onChange={(event) => setValues({ ...values, email: event.target.value })}
                    maxLength={190}
                    autoComplete="email"
                    required
                  />
                </ProfileField>
              </ProfileSection>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E2D8] pt-5">
                <p className="flex items-center gap-2 text-xs text-[#716D78]">
                  <AtSign className="size-3.5" aria-hidden="true" />
                  Username is used to sign in; email is for contact and account recovery.
                </p>
                <button
                  type="submit"
                  disabled={update.isPending || avatarUpload.isPending}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#5C1430] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#481026] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A1538] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {update.isPending ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
                  {update.isPending ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </section>
          <section
            id="security-panel"
            role="tabpanel"
            aria-labelledby="security-tab"
            aria-hidden={tab !== "security"}
            className={`col-start-1 row-start-1 px-5 py-7 transition-opacity duration-200 ease-out sm:px-10 sm:py-9 ${tab === "security" ? "visible opacity-100" : "invisible pointer-events-none opacity-0"}`}
          >
            <ChangePasswordForm role="admin" variant="profile" />
          </section>
        </div>

      </div>
    </div>
  );
}

function ProfileSection({
  title,
  description,
  divided = false,
  children,
}: {
  title: string;
  description: string;
  divided?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={divided ? "border-t border-[#E7E2D8] pt-6" : ""}>
      <div className="mb-5">
        <h3 className="text-base font-semibold text-[#1C1A24]">{title}</h3>
        <p className="mt-1 text-xs text-[#817D85]">{description}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

function ProfileField({
  label,
  htmlFor,
  icon: Icon,
  children,
}: {
  label: string;
  htmlFor: string;
  icon: typeof UserRound;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>{label}</label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8D8991]" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split(/[_\s-]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatMemberSince(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, { month: "short", year: "numeric" });
}
