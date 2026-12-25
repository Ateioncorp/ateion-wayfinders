import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import {
  useMyPathways,
  usePathwayProgress,
  usePathways,
  usePublicPathway,
  useStartPathway,
} from "../hooks";
import type { PathwayProgress, PathwaySummary } from "../api";
import { PathwayDetail } from "./PathwayDetail";
import { PathwaysPage } from "./PathwaysPage";

vi.mock("../hooks");
vi.mock("@/lib/session");
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/pathways",
}));

const pathway = {
  id: "p1",
  slug: "learn-statistics",
  title: "Learn statistics",
  description: "From averages to inference.",
  difficulty: "beginner",
  updatedAt: "2026-12-01T00:00:00.000Z",
  category: { id: "c1", name: "Mathematics", slug: "mathematics" },
  stageCount: 2,
  resourceCount: 5,
} as PathwaySummary;

const progress = {
  pathway: {
    id: "p1",
    slug: "learn-statistics",
    title: "Learn statistics",
    description: "From averages to inference.",
    difficulty: "beginner",
    category: { id: "c1", name: "Mathematics", slug: "mathematics" },
  },
  enrolledAt: "2026-12-01T00:00:00.000Z",
  completedAt: null,
  progress: {
    totalItems: 2,
    completedItems: 1,
    requiredItems: 2,
    completedRequired: 1,
    percent: 50,
    complete: false,
  },
  stages: [
    {
      id: "s1",
      position: 0,
      title: "Start with averages",
      description: "Mean, median and mode.",
      items: [
        {
          resource: {
            id: "r1",
            slug: "averages",
            title: "Averages explained",
            format: "article",
            difficulty: "beginner",
            creators: [],
            tags: [],
            qualityLabels: [],
          },
          isOptional: false,
          status: "completed",
          completed: true,
        },
        {
          resource: {
            id: "r2",
            slug: "spread",
            title: "Spread and range",
            format: "article",
            difficulty: "beginner",
            creators: [],
            tags: [],
            qualityLabels: [],
          },
          isOptional: false,
          status: "in_progress",
          completed: false,
        },
      ],
    },
  ],
} as unknown as PathwayProgress;

const query = <T,>(data: T) =>
  ({
    data,
    isPending: false,
    error: null,
    refetch: vi.fn(),
  }) as never;

const pendingQuery = () =>
  ({
    data: undefined,
    isPending: true,
    error: null,
    refetch: vi.fn(),
  }) as never;

const idleStart = () =>
  ({
    isPending: false,
    error: null,
    mutate: vi.fn(),
  }) as never;

const detail = (slug: string) => <PathwayDetail slug={slug} />;

beforeEach(() => {
  vi.mocked(usePathways).mockReturnValue(query([pathway]));
  vi.mocked(useMyPathways).mockReturnValue(query([]));
  vi.mocked(usePublicPathway).mockReturnValue(query(progress));
  vi.mocked(usePathwayProgress).mockReturnValue(pendingQuery());
  vi.mocked(useStartPathway).mockReturnValue(idleStart());
  vi.mocked(useCurrentUser).mockReturnValue({
    user: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCurrentUser>);
});

it("lists published pathways with stage and resource counts", () => {
  renderWithProviders(<PathwaysPage />);
  expect(screen.getByRole("heading", { name: "Learning pathways" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Learn statistics" })).toHaveAttribute(
    "href",
    "/pathways/learn-statistics",
  );
  expect(screen.getByText(/2 stages · 5 resources/)).toBeVisible();
});

it("shows personal pathways for a signed-in learner", () => {
  vi.mocked(useMyPathways).mockReturnValue(
    query([
      {
        startedAt: "2026-12-01T00:00:00.000Z",
        completedAt: null,
        slug: "learn-statistics",
        title: "Learn statistics",
        description: null,
        difficulty: "beginner",
        category: null,
      },
    ]),
  );
  renderWithProviders(<PathwaysPage />);
  expect(screen.getByRole("heading", { name: "Your pathways" })).toBeVisible();
  expect(screen.getByText(/Started/)).toBeVisible();
});

it("asks a guest to log in and shows the public pathway", () => {
  renderWithProviders(detail("learn-statistics"));
  expect(screen.getByRole("heading", { name: "Learn statistics" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Log in to start" })).toHaveAttribute(
    "href",
    "/login?next=/pathways/learn-statistics",
  );
  expect(screen.getByRole("heading", { name: /Start with averages/ })).toBeVisible();
  expect(screen.getByRole("link", { name: "Averages explained" })).toHaveAttribute(
    "href",
    "/resources/averages",
  );
  expect(screen.getAllByText("Open resource")).toHaveLength(2);
});

it("shows progress to an enrolled learner without offering to start again", () => {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: {
      id: "u1",
      email: "learner@example.test",
      displayName: "Learner",
      emailVerified: true,
      mfaEnabled: false,
      roles: ["learner"],
      permissions: [],
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCurrentUser>);
  vi.mocked(usePathwayProgress).mockReturnValue(query(progress));
  renderWithProviders(detail("learn-statistics"));
  expect(screen.queryByRole("button", { name: "Start this pathway" })).not.toBeInTheDocument();
  expect(screen.getByText("1 of 2 required resources completed")).toBeVisible();
  expect(screen.getByText("50%")).toBeVisible();
  expect(screen.getByText("Completed")).toBeVisible();
  expect(screen.getByText("In progress")).toBeVisible();
  expect(screen.queryByText("Open resource")).not.toBeInTheDocument();
});
