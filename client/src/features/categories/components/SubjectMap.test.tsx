import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/apiClient";
import { renderWithProviders } from "../../../../test/renderWithProviders";
import { fetchCategories } from "../api";
import { SubjectMap } from "./SubjectMap";

vi.mock("../api");
const fetchMock = vi.mocked(fetchCategories);
const subject = (id: string, name: string, slug: string) => ({
  id, name, slug, description: null, isLive: true, children: [],
}); // prettier-ignore

beforeEach(() => fetchMock.mockReset());

it("shows the question of the chosen subject", async () => {
  fetchMock.mockResolvedValue([
    subject("1", "Music", "music-and-performing-arts"),
    subject("2", "Law", "law-governance-and-public-policy"),
    subject("3", "Added later", "added-later"),
  ]);
  renderWithProviders(<SubjectMap />);

  expect(await screen.findByText(/minor chord/)).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Law" }));
  expect(screen.getByText(/become a law/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Law" })).toHaveAttribute("aria-pressed", "true");

  await userEvent.click(screen.getByRole("button", { name: "Added later" }));
  expect(screen.getByText("Where would you like to begin?")).toBeVisible();
});

it("offers to load again after an error", async () => {
  fetchMock.mockRejectedValueOnce(new ApiRequestError("down", 500)).mockResolvedValue([]);
  renderWithProviders(<SubjectMap />);
  await userEvent.click(await screen.findByRole("button", { name: "Load them again" }));
  expect(await screen.findByText("Subjects will appear here soon")).toBeVisible();
});
