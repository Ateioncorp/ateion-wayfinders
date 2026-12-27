import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { useCurrentUser } from "@/lib/session";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import {
  useAdminChange,
  useQualityLabels,
  useResourceList,
  useResourceStep,
} from "../hooks";
import { ResourceList } from "./ResourceList";

vi.mock("../hooks");
vi.mock("@/lib/session");
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const rows = [
  {
    id: "r1",
    title: "First resource",
    format: "article",
    sourceName: "Open Learn",
    tier: "free",
    rightsStatus: "cleared",
    workflowStatus: "published",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
  {
    id: "r2",
    title: "Second resource",
    format: "video",
    sourceName: null,
    tier: "premium",
    rightsStatus: "unchecked",
    workflowStatus: "draft",
    updatedAt: "2026-12-02T00:00:00.000Z",
  },
];

const signIn = (permissions: string[]) =>
  vi.mocked(useCurrentUser).mockReturnValue({
    user: { id: "u1", permissions },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useCurrentUser>);

beforeEach(() => {
  signIn(["resource:edit"]);
  vi.mocked(useResourceList).mockReturnValue({
    data: { items: rows, totalRecords: 2, page: 1, pageSize: 20, totalPages: 1 },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof useResourceList>);
  vi.mocked(useQualityLabels).mockReturnValue({
    data: [
      {
        id: "q1",
        name: "Exam-ready",
        slug: "exam-ready",
        description: null,
        isActive: true,
        createdAt: "2026-12-01T00:00:00.000Z",
        _count: { resources: 1 },
      },
    ],
    isPending: false,
  } as unknown as ReturnType<typeof useQualityLabels>);
  const change = {
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    error: null,
    isSuccess: false,
  };
  vi.mocked(useAdminChange).mockReturnValue(change as never);
  vi.mocked(useResourceStep).mockReturnValue(change as never);
});

it("lets an editor select resources and open the bulk edit panel", async () => {
  renderWithProviders(<ResourceList />);
  expect(screen.getByText("2 found")).toBeVisible();
  const first = screen.getByRole("checkbox", { name: "Select First resource" });
  await userEvent.click(first);
  expect(screen.getByRole("heading", { name: "Edit 1 resource" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Apply to 1 selected" })).toBeDisabled();
  expect(screen.getByRole("checkbox", { name: "Exam-ready" })).toBeVisible();

  await userEvent.click(screen.getByRole("button", { name: "Select all on this page" }));
  expect(screen.getByRole("heading", { name: "Edit 2 resources" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Apply to 2 selected" })).toBeDisabled();

  await userEvent.click(screen.getByRole("checkbox", { name: "Exam-ready" }));
  expect(screen.getByRole("button", { name: "Apply to 2 selected" })).toBeEnabled();
});

it("hides selection checkboxes from staff who cannot edit resources", () => {
  signIn(["resource:review"]);
  renderWithProviders(<ResourceList />);
  expect(screen.getByText("2 found")).toBeVisible();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Select all on this page" }),
  ).not.toBeInTheDocument();
});
