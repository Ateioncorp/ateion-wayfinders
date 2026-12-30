import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import * as api from "../api";
import { Comments } from "./Comments";

vi.mock("next/navigation", () => ({ usePathname: () => "/resources/rivers" }));
vi.mock("../api");
const session = vi.hoisted(() => ({ user: undefined as unknown }));
vi.mock("@/lib/session", () => ({ useCurrentUser: () => ({ user: session.user }) }));

const page = (items: unknown[]) => ({
  items,
  page: 1,
  pageSize: 10,
  totalRecords: items.length,
  totalPages: 1,
  totalComments: items.length,
});
const comment = (over: object = {}) => ({
  id: "c1",
  body: "Great video",
  createdAt: new Date().toISOString(),
  authorName: "Asha",
  isMine: false,
  replies: [],
  ...over,
});
const learner = { id: "u1", permissions: [] };

beforeEach(() => {
  vi.resetAllMocks();
  session.user = undefined;
});

it("shows comments to a guest, who is asked to log in instead of getting a form", async () => {
  vi.mocked(api.fetchComments).mockResolvedValue(page([comment()]) as never);
  renderWithProviders(<Comments slug="rivers" />);
  expect(await screen.findByText("Great video")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button", { name: "Report" })).toBeNull();
});

it("says so when there are no comments", async () => {
  vi.mocked(api.fetchComments).mockResolvedValue(page([]) as never);
  renderWithProviders(<Comments slug="rivers" />);
  expect(await screen.findByText(/No comments yet/)).toBeInTheDocument();
});

it("offers Delete on a person's own comment and Report on someone else's", async () => {
  session.user = learner;
  vi.mocked(api.fetchComments).mockResolvedValue(
    page([comment({ id: "a", isMine: true }), comment({ id: "b", body: "Other" })]) as never,
  );
  renderWithProviders(<Comments slug="rivers" />);
  await screen.findByText("Other");
  expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1);
  expect(screen.getAllByRole("button", { name: "Report" })).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Hide" })).toBeNull();
});

it("shows Hide only to staff who can manage reports", async () => {
  session.user = { id: "u9", permissions: ["report:manage"] };
  vi.mocked(api.fetchComments).mockResolvedValue(page([comment()]) as never);
  renderWithProviders(<Comments slug="rivers" />);
  expect(await screen.findByRole("button", { name: "Hide" })).toBeInTheDocument();
});

it("posts a trimmed comment and keeps the button off while empty", async () => {
  session.user = learner;
  vi.mocked(api.fetchComments).mockResolvedValue(page([]) as never);
  vi.mocked(api.postComment).mockResolvedValue(comment() as never);
  renderWithProviders(<Comments slug="rivers" />);
  const send = await screen.findByRole("button", { name: "Comment" });
  expect(send).toBeDisabled();
  await userEvent.type(screen.getByRole("textbox"), "  Thanks!  ");
  await userEvent.click(send);
  expect(api.postComment).toHaveBeenCalledWith("rivers", "Thanks!", undefined);
});
