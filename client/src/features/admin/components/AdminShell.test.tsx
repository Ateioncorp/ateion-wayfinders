import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { AdminShell } from "./AdminShell";

vi.mock("@/lib/session");
vi.mock("next/navigation", () => ({ usePathname: () => "/admin/resources" }));

const show = (user: object | undefined) => {
  vi.mocked(useCurrentUser).mockReturnValue({ user } as ReturnType<typeof useCurrentUser>);
  renderWithProviders(<AdminShell>secret tools</AdminShell>);
};

it.each([
  ["a guest", undefined, "Log in to continue"],
  ["a learner", { permissions: [], mfaEnabled: true }, "This page is for the Wayfinders team"],
  [
    "staff without two-step verification",
    { permissions: ["resource:edit"], mfaEnabled: false },
    "Turn on two-step verification first",
  ],
])("stops %s", (_who, user, message) => {
  show(user);
  expect(screen.getByText(message)).toBeVisible();
  expect(screen.queryByText("secret tools")).not.toBeInTheDocument();
});

it("shows an editor only the sections they can use", () => {
  show({ permissions: ["resource:edit"], mfaEnabled: true });
  expect(screen.getByText("secret tools")).toBeVisible();
  expect(screen.getByRole("link", { name: "Import a CSV" })).toBeVisible();
  expect(screen.queryByRole("link", { name: "Reports" })).not.toBeInTheDocument();
});
