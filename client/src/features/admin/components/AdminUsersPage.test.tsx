import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import * as api from "../api";
import { AdminUsersPage } from "./AdminUsersPage";

vi.mock("@/lib/session");
vi.mock("../api");

const person = (over: object) => ({
  email: "p@example.com",
  status: "active",
  mfaEnabled: true,
  lastLoginAt: null,
  createdAt: "2026-01-02T00:00:00.000Z",
  ...over,
});
const page = (items: object[]) => ({
  items,
  page: 1,
  pageSize: 20,
  totalRecords: items.length,
  totalPages: 1,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useCurrentUser).mockReturnValue({ user: { id: "me" } } as ReturnType<typeof useCurrentUser>);
  vi.mocked(api.fetchAdminUsers).mockResolvedValue(
    page([
      person({ id: "me", displayName: "Me Super", roles: ["learner", "super_admin"] }),
      person({ id: "u2", displayName: "Eli Editor", roles: ["learner", "editor"] }),
      person({ id: "u3", displayName: "Sam Suspended", status: "suspended", roles: ["learner"] }),
    ]) as never,
  );
});

it("offers no role or account changes on your own row", async () => {
  renderWithProviders(<AdminUsersPage />);
  await screen.findByText("Me Super");
  expect(screen.getByText(/cannot change your own roles/i)).toBeVisible();
  expect(screen.queryByRole("button", { name: /Remove Super admin from Me Super/ })).toBeNull();
  expect(screen.getAllByRole("button", { name: "Suspend account" })).toHaveLength(1);
});

it("removes a role after confirming", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.mocked(api.revokeUserRole).mockResolvedValue(null);
  renderWithProviders(<AdminUsersPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Remove Editor from Eli Editor" }));
  expect(api.revokeUserRole).toHaveBeenCalledWith("u2", "editor");
});

it("does nothing when the confirmation is declined", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(false);
  renderWithProviders(<AdminUsersPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Remove Editor from Eli Editor" }));
  expect(api.revokeUserRole).not.toHaveBeenCalled();
});

it("reactivates a suspended account and gives no role to it", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.mocked(api.reactivateUser).mockResolvedValue(null);
  renderWithProviders(<AdminUsersPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Reactivate account" }));
  expect(api.reactivateUser).toHaveBeenCalledWith("u3");
  expect(screen.getAllByLabelText("Give a role")).toHaveLength(1);
});

it("shows the server's refusal", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.mocked(api.suspendUser).mockRejectedValue(new Error("We could not find that account"));
  renderWithProviders(<AdminUsersPage />);
  const [suspend] = await screen.findAllByRole("button", { name: "Suspend account" });
  await userEvent.click(suspend!);
  expect(await screen.findByText("We could not find that account")).toBeVisible();
});
