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

it("shows an editor the content tools they manage, not plans or people", () => {
  show({
    permissions: ["resource:edit", "quality:manage", "collection:manage", "pathway:manage"],
    mfaEnabled: true,
  });
  for (const name of ["Quality labels", "Collections", "Pathways", "Link health"]) {
    expect(screen.getByRole("link", { name })).toBeVisible();
  }
  for (const name of ["Plans", "Entitlements", "Waitlist", "Beta", "Analytics", "Reports"]) {
    expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
  }
});

it("shows an admin waitlist, beta and analytics but not plan management", () => {
  show({
    permissions: [
      "category:manage",
      "resource:edit",
      "resource:review",
      "resource:publish",
      "report:manage",
      "quality:manage",
      "collection:manage",
      "pathway:manage",
      "waitlist:manage",
      "beta:manage",
      "analytics:view",
    ],
    mfaEnabled: true,
  });
  for (const name of [
    "Categories",
    "Quality labels",
    "Collections",
    "Pathways",
    "Waitlist",
    "Beta",
    "Analytics",
    "Link health",
    "Reports",
  ]) {
    expect(screen.getByRole("link", { name })).toBeVisible();
  }
  for (const name of ["Plans", "Entitlements"]) {
    expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
  }
});

it("shows a super admin the plans and entitlements editors too", () => {
  show({
    permissions: [
      "category:manage",
      "resource:edit",
      "resource:review",
      "resource:publish",
      "report:manage",
      "quality:manage",
      "collection:manage",
      "pathway:manage",
      "waitlist:manage",
      "beta:manage",
      "analytics:view",
      "user:manage",
      "plan:manage",
    ],
    mfaEnabled: true,
  });
  expect(screen.getByRole("link", { name: "Plans" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Entitlements" })).toBeVisible();
});

it("shows Users and roles only to someone who can manage users", () => {
  show({ permissions: ["resource:edit"], mfaEnabled: true });
  expect(screen.queryByRole("link", { name: "Users and roles" })).not.toBeInTheDocument();
});

it("shows Users and roles to a super admin", () => {
  show({ permissions: ["user:manage", "plan:manage"], mfaEnabled: true });
  expect(screen.getByRole("link", { name: "Users and roles" })).toBeVisible();
});
