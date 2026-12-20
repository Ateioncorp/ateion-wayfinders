import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/apiClient";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { fetchAccess } from "../api";
import type { ResourceDetail } from "../types";
import { AccessButton } from "./AccessButton";

vi.mock("../api");
vi.mock("@/lib/session");

const resource = {
  slug: "light",
  tier: "free",
  accessType: "paywalled",
  sourceName: "Light House",
  externalUrl: "https://example.test/light",
} as ResourceDetail;
const premium = { ...resource, tier: "premium", externalUrl: null } as ResourceDetail;

const signedIn = (isSignedIn: boolean) =>
  vi.mocked(useCurrentUser).mockReturnValue({
    user: isSignedIn ? { id: "1" } : undefined,
  } as ReturnType<typeof useCurrentUser>);
beforeEach(() => signedIn(false));

it("says where the link goes and that it costs money there", () => {
  renderWithProviders(<AccessButton resource={resource} />);
  const link = screen.getByRole("link", { name: /Open at Light House/ });
  expect(link).toHaveAttribute("href", resource.externalUrl);
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(screen.getByText(/They charge for it/)).toBeVisible();
});

it("locks Premium for guests without asking for the link", () => {
  renderWithProviders(<AccessButton resource={premium} />);
  expect(screen.getByText("Part of Premium")).toBeVisible();
  expect(fetchAccess).not.toHaveBeenCalled();
});

it("keeps the lock when the server refuses, and opens when it agrees", async () => {
  signedIn(true);
  vi.mocked(fetchAccess).mockRejectedValue(new ApiRequestError("This is part of Premium", 403));
  const { unmount } = renderWithProviders(<AccessButton resource={premium} />);
  await vi.waitFor(() => expect(fetchAccess).toHaveBeenCalled());
  expect(screen.getByText("Part of Premium")).toBeVisible();
  unmount();

  vi.mocked(fetchAccess).mockResolvedValue({ externalUrl: "https://example.test/p" });
  renderWithProviders(<AccessButton resource={premium} />);
  expect(await screen.findByRole("link", { name: /Open at/ })).toBeVisible();
});
