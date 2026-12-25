import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/apiClient";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { useCuratedCollection, useCuratedCollections } from "../hooks";
import { CollectionsPage } from "./CollectionsPage";
import { CuratedCollectionView } from "./CuratedCollectionView";
import type { CuratedCollectionDetail, CuratedCollectionSummary } from "../api";

vi.mock("../hooks");
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/collections",
}));

const asSummary = (overrides: Partial<CuratedCollectionSummary> = {}): CuratedCollectionSummary => ({
  id: "c1",
  slug: "study-smarter",
  title: "Study smarter",
  description: "Ways to revise that stick.",
  featuredRank: 1,
  updatedAt: "2026-12-01T00:00:00.000Z",
  resourceCount: 3,
  ...overrides,
});

const asDetail = (overrides: Partial<CuratedCollectionDetail> = {}): CuratedCollectionDetail => ({
  slug: "study-smarter",
  title: "Study smarter",
  description: "Ways to revise that stick.",
  updatedAt: "2026-12-01T00:00:00.000Z",
  items: [
    {
      id: "r1",
      slug: "spaced-repetition",
      title: "Spaced repetition",
      summary: "Why spacing works.",
      format: "article",
      difficulty: "beginner",
      durationMinutes: 10,
      sourceName: "Open Learn",
      tier: "free",
      creators: [],
      tags: [],
      qualityLabels: [],
    } as unknown as CuratedCollectionDetail["items"][number],
  ],
  ...overrides,
});

it("lists public collections with resource counts and links", () => {
  vi.mocked(useCuratedCollections).mockReturnValue({
    data: [asSummary()],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCuratedCollections>);
  renderWithProviders(<CollectionsPage />);
  expect(screen.getByRole("heading", { name: "Curated collections" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Study smarter" })).toHaveAttribute(
    "href",
    "/collections/study-smarter",
  );
  expect(screen.getByText("3 resources")).toBeVisible();
});

it("offers the library when no collections are public yet", () => {
  vi.mocked(useCuratedCollections).mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCuratedCollections>);
  renderWithProviders(<CollectionsPage />);
  expect(screen.getByText("No public collections yet")).toBeVisible();
  expect(screen.getByRole("link", { name: "Explore the library" })).toHaveAttribute(
    "href",
    "/explore",
  );
});

it("shows a collection's live resources", () => {
  vi.mocked(useCuratedCollection).mockReturnValue({
    data: asDetail(),
    isPending: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCuratedCollection>);
  renderWithProviders(<CuratedCollectionView slug="study-smarter" />);
  expect(screen.getByRole("heading", { name: "Study smarter" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Spaced repetition" })).toHaveAttribute(
    "href",
    "/resources/spaced-repetition",
  );
});

it("explains a missing collection and offers all collections", () => {
  vi.mocked(useCuratedCollection).mockReturnValue({
    data: undefined,
    isPending: false,
    error: new ApiRequestError("Not found", 404),
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCuratedCollection>);
  renderWithProviders(<CuratedCollectionView slug="gone" />);
  expect(screen.getByText("We could not find that collection")).toBeVisible();
  expect(screen.getByRole("link", { name: "All collections" })).toHaveAttribute(
    "href",
    "/collections",
  );
});
