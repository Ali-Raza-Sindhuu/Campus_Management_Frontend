import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminProfilePage } from "./AdminProfilePage";

const mocks = vi.hoisted(() => ({
  getCurrentAdmin: vi.fn(),
  updateCurrentAdminProfile: vi.fn(),
  uploadCurrentAdminAvatar: vi.fn(),
  getCurrentAdminAvatar: vi.fn(),
  changeCurrentPassword: vi.fn(),
  notificationSuccess: vi.fn(),
  notificationError: vi.fn(),
  notificationWarning: vi.fn(),
}));

vi.mock("@/services/authService", () => ({
  getCurrentAdmin: mocks.getCurrentAdmin,
  updateCurrentAdminProfile: mocks.updateCurrentAdminProfile,
  uploadCurrentAdminAvatar: mocks.uploadCurrentAdminAvatar,
  getCurrentAdminAvatar: mocks.getCurrentAdminAvatar,
  changeCurrentPassword: mocks.changeCurrentPassword,
}));

vi.mock("@/shared/ui/notifications", () => ({
  notifications: {
    success: mocks.notificationSuccess,
    error: mocks.notificationError,
    info: vi.fn(),
    warning: mocks.notificationWarning,
  },
}));

const account = {
  user: {
    id: 17,
    name: "Avery Administrator",
    email: "avery@example.test",
    phone: "+15550102020",
    role: "SUPER_ADMIN",
    avatarUrl: null,
    version: 3,
    createdAt: "2021-06-15T10:00:00.000Z",
  },
  profile: { avatarUrl: null },
  linkedRecords: {
    administrationAccount: { id: 8, staffNumber: "STF-008", username: "avery.admin", accountStatus: "ACTIVE" },
    employee: null,
  },
};

function renderProfile() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminProfilePage />
    </QueryClientProvider>,
  );
}

describe("AdminProfilePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentAdmin.mockResolvedValue(account);
    mocks.updateCurrentAdminProfile.mockResolvedValue(account);
    mocks.getCurrentAdminAvatar.mockResolvedValue(new Blob(["image"], { type: "image/png" }));
  });

  afterEach(cleanup);

  it("shows editable username and email account details", async () => {
    renderProfile();

    await screen.findByRole("heading", { name: "Avery Administrator" });

    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Avery Administrator");
    expect((screen.getByLabelText("Username") as HTMLInputElement).value).toBe("avery.admin");
    expect((screen.getByLabelText("Username") as HTMLInputElement).readOnly).toBe(false);
    expect((screen.getByLabelText("Phone") as HTMLInputElement).value).toBe("+15550102020");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("avery@example.test");
    expect((screen.getByLabelText("Email") as HTMLInputElement).readOnly).toBe(false);
    expect(screen.getByText("@avery.admin")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText(/Member since/)).toBeTruthy();
  });

  it("saves editable profile details through the existing profile API", async () => {
    renderProfile();
    await screen.findByRole("heading", { name: "Avery Administrator" });

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Avery Admin" } });
    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "avery.ops" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "avery.ops@example.test" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "+15550109999" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(mocks.updateCurrentAdminProfile).toHaveBeenCalledTimes(1);
      expect(mocks.updateCurrentAdminProfile.mock.calls[0]?.[0]).toEqual({
        version: 3,
        name: "Avery Admin",
        username: "avery.ops",
        email: "avery.ops@example.test",
        phone: "+15550109999",
      });
    });
  });

  it("uploads a selected photo from the avatar control and applies it immediately", async () => {
    mocks.uploadCurrentAdminAvatar.mockResolvedValue({
      ...account.user,
      avatarUrl: "https://example.test/profile.png",
      version: 4,
    });
    renderProfile();
    await screen.findByRole("heading", { name: "Avery Administrator" });

    fireEvent.click(screen.getByRole("button", { name: "Upload profile photo" }));
    const file = new File(["image"], "profile.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Upload profile image"), { target: { files: [file] } });

    await waitFor(() => {
      expect(mocks.uploadCurrentAdminAvatar.mock.calls[0]?.[0]).toBe(file);
      expect(mocks.uploadCurrentAdminAvatar.mock.calls[0]?.[1]).toBe(3);
    });
    expect(await screen.findByAltText("Avery Administrator's profile photo")).toBeTruthy();
  });

  it("shows an oversized photo validation as a warning notification", async () => {
    renderProfile();
    await screen.findByRole("heading", { name: "Avery Administrator" });

    const file = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "profile.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Upload profile image"), { target: { files: [file] } });

    expect(mocks.notificationWarning).toHaveBeenCalledWith(
      "Profile photo is too large",
      "Profile photos must be 2 MB or smaller.",
    );
    expect(mocks.uploadCurrentAdminAvatar).not.toHaveBeenCalled();
  });

  it("shows password controls and updates the strength meter in the security tab", async () => {
    renderProfile();
    await screen.findByRole("heading", { name: "Avery Administrator" });
    fireEvent.click(screen.getByRole("tab", { name: "Security" }));

    const newPassword = screen.getByLabelText("New password") as HTMLInputElement;
    expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("1");
    fireEvent.change(newPassword, { target: { value: "Unbreakable9!" } });

    expect(screen.getByText("Strong")).toBeTruthy();

    for (const [label, toggleName] of [
      ["Current password", "Show current password"],
      ["New password", "Show new password"],
      ["Confirm new password", "Show confirm new password"],
    ]) {
      const field = screen.getByLabelText(label) as HTMLInputElement;
      expect(field.type).toBe("password");
      fireEvent.click(screen.getByRole("button", { name: toggleName }));
      expect(field.type).toBe("text");
    }
  });

  it("keeps both tab panels in place and hides the inactive panel", async () => {
    const { container } = renderProfile();
    await screen.findByRole("heading", { name: "Avery Administrator" });

    const profilePanel = container.querySelector("#profile-details-panel");
    const securityPanel = container.querySelector("#security-panel");
    expect(profilePanel).not.toBeNull();
    expect(securityPanel).not.toBeNull();
    expect(profilePanel?.getAttribute("aria-hidden")).toBe("false");
    expect(securityPanel?.getAttribute("aria-hidden")).toBe("true");
    expect(securityPanel?.classList.contains("invisible")).toBe(true);

    fireEvent.click(screen.getByRole("tab", { name: "Security" }));

    expect(profilePanel?.getAttribute("aria-hidden")).toBe("true");
    expect(securityPanel?.getAttribute("aria-hidden")).toBe("false");
    expect(profilePanel?.classList.contains("invisible")).toBe(true);
    expect(container.querySelector("#profile-details-panel")).toBe(profilePanel);
  });

  it("shows a global success alert after the password change succeeds", async () => {
    mocks.changeCurrentPassword.mockResolvedValue(undefined);
    renderProfile();
    await screen.findByRole("heading", { name: "Avery Administrator" });
    fireEvent.click(screen.getByRole("tab", { name: "Security" }));

    fireEvent.change(screen.getByLabelText("Current password"), { target: { value: "Current1!" } });
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "NewPassword1!" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "NewPassword1!" } });
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));

    await waitFor(() => {
      expect(mocks.changeCurrentPassword).toHaveBeenCalledWith("admin", {
        currentPassword: "Current1!",
        newPassword: "NewPassword1!",
      });
      expect(mocks.notificationSuccess).toHaveBeenCalledWith(
        "Password changed successfully",
        "You remain signed in on this device; other sessions have been revoked.",
      );
    });
  });
});
