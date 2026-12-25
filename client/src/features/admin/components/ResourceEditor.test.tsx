import { screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import {
  useAdminChange,
  useAdminResource,
  useCategoryTree,
  useLicences,
  useQualityLabels,
  useResourceLinks,
  useResourceList,
  useResourceStep,
} from "../hooks";
import type { AdminResource } from "../types";
import { ResourceEditor } from "./ResourceEditor";

vi.mock("../hooks");
vi.mock("@/lib/session");

const draft = {
  id: "r1",
  slug: "draft-one",
  title: "Draft one",
  summary: "A useful summary.",
  format: "article",
  difficulty: "beginner",
  language: "en",
  sourceName: "Open Learn",
  externalUrl: "https://example.test/draft",
  accessType: "open",
  tier: "free",
  licenceId: null,
  primaryCategoryId: null,
  otherCategoryIds: [],
  creators: [],
  tags: [],
  prerequisites: [],
  durationMinutes: null,
  rightsStatus: "unchecked",
  rightsNotes: null,
  workflowStatus: "draft",
  isHandpicked: false,
  qualityLabels: [],
} as AdminResource;

const mutation = () => ({
  mutate: vi.fn(),
  isPending: false,
  isError: false,
  error: null,
  isSuccess: false,
});

beforeEach(() => {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: {
      id: "e1",
      permissions: ["resource:edit", "resource:review", "resource:publish", "quality:manage"],
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCurrentUser>);
  vi.mocked(useAdminResource).mockReturnValue({
    data: draft,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAdminResource>);
  vi.mocked(useResourceStep).mockReturnValue(mutation() as never);
  vi.mocked(useAdminChange).mockReturnValue(mutation() as never);
  vi.mocked(useQualityLabels).mockReturnValue({
    data: [
      {
        id: "q1",
        name: "Exam-ready",
        slug: "exam-ready",
        description: null,
        isActive: true,
        createdAt: "2026-12-01T00:00:00.000Z",
        _count: { resources: 0 },
      },
    ],
    isPending: false,
    isError: false,
  } as unknown as ReturnType<typeof useQualityLabels>);
  vi.mocked(useResourceLinks).mockReturnValue({
    data: [],
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useResourceLinks>);
  vi.mocked(useCategoryTree).mockReturnValue({
    data: [],
    isPending: false,
  } as unknown as ReturnType<typeof useCategoryTree>);
  vi.mocked(useLicences).mockReturnValue({
    data: [],
    isPending: false,
  } as unknown as ReturnType<typeof useLicences>);
  vi.mocked(useResourceList).mockReturnValue({
    data: { items: [], totalRecords: 0, page: 1, pageSize: 30, totalPages: 0 },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useResourceList>);
});

it("shows workflow, quality label and resource link tools on a draft", () => {
  renderWithProviders(<ResourceEditor id="r1" />);
  expect(screen.getByRole("heading", { name: "Draft one" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Workflow" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Send to review" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Quality labels" })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: "Exam-ready" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Linked resources" })).toBeVisible();
  expect(screen.getByText("No links yet.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Save quality labels" })).toBeVisible();
});

it("offers workflow steps for a live resource to a publisher", () => {
  vi.mocked(useAdminResource).mockReturnValue({
    data: { ...draft, workflowStatus: "published", rightsStatus: "cleared" },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useAdminResource>);
  renderWithProviders(<ResourceEditor id="r1" />);
  expect(screen.queryByRole("button", { name: "Send to review" })).not.toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Archive" }).length).toBeGreaterThan(0);
});

it("does not offer review-only steps to a publisher without review permission", () => {
  vi.mocked(useCurrentUser).mockReturnValue({
    user: { id: "p1", permissions: ["resource:edit", "resource:publish"] },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCurrentUser>);
  renderWithProviders(<ResourceEditor id="r1" />);
  expect(screen.getByRole("button", { name: "Send to review" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Rights check" })).not.toBeInTheDocument();
});
