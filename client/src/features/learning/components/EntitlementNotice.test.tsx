import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useMyEntitlements } from "@/features/resources/hooks/useLibrary";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { EntitlementNotice } from "./EntitlementNotice";

vi.mock("@/features/resources/hooks/useLibrary");

it("shows active Premium plans and the latest end date", () => {
  vi.mocked(useMyEntitlements).mockReturnValue({
    data: {
      premium: true,
      entitlements: [
        {
          source: "admin_grant",
          startsAt: "2026-12-01T00:00:00.000Z",
          endsAt: "2027-01-31T00:00:00.000Z",
          plan: { code: "premium-monthly", name: "Premium monthly" },
        },
        {
          source: "beta_cohort",
          startsAt: "2026-12-01T00:00:00.000Z",
          endsAt: null,
          plan: { code: "premium-monthly", name: "Premium monthly" },
        },
      ],
    },
    isPending: false,
  } as unknown as ReturnType<typeof useMyEntitlements>);
  renderWithProviders(<EntitlementNotice />);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Premium is active on your account: Premium monthly, until 31 January 2027",
  );
});

it("renders nothing when there is no active entitlement", () => {
  vi.mocked(useMyEntitlements).mockReturnValue({
    data: { premium: false, entitlements: [] },
    isPending: false,
  } as unknown as ReturnType<typeof useMyEntitlements>);
  const { container } = renderWithProviders(<EntitlementNotice />);
  expect(container).toBeEmptyDOMElement();
});

it("renders nothing while entitlements are still loading", () => {
  vi.mocked(useMyEntitlements).mockReturnValue({
    data: undefined,
    isPending: true,
  } as unknown as ReturnType<typeof useMyEntitlements>);
  const { container } = renderWithProviders(<EntitlementNotice />);
  expect(container).toBeEmptyDOMElement();
});
